# ============================================================
# 轻量 JS 字面量解析器（无 Node 依赖）
# ------------------------------------------------------------
# 项目的知识库内容目前维护在前端 JS 数据文件里（folderContents.js /
# rescueCards.js / knowledge.js）。RAG 需要把这些内容导出为后端可检索语料。
# 这里只解析这些文件用到的“纯数据字面量”子集：
#   对象、数组、单/双引号字符串、模板字符串、数字、布尔、null、注释、尾逗号
# 不执行任何 JS 代码，避免安全风险和 Node 环境依赖。
# ============================================================
import re


class JSLiteralError(ValueError):
    pass


class JSLiteralParser:
    def __init__(self, text):
        self.s = text
        self.n = len(text)
        self.i = 0

    def parse(self):
        self._ws()
        val = self._value()
        self._ws()
        return val

    def _ws(self):
        while self.i < self.n:
            c = self.s[self.i]
            if c in ' \t\r\n\ufeff':
                self.i += 1
            elif self.s.startswith('//', self.i):
                j = self.s.find('\n', self.i)
                self.i = self.n if j == -1 else j + 1
            elif self.s.startswith('/*', self.i):
                j = self.s.find('*/', self.i + 2)
                if j == -1:
                    raise JSLiteralError('未闭合的块注释')
                self.i = j + 2
            else:
                break

    def _value(self):
        self._ws()
        if self.i >= self.n:
            raise JSLiteralError('意外结束')
        c = self.s[self.i]
        if c == '{':
            return self._object()
        if c == '[':
            return self._array()
        if c in "'\"`":
            return self._string(c)
        if c == '-' or c.isdigit():
            return self._number()
        m = re.match(r'[A-Za-z_$][A-Za-z0-9_$]*', self.s[self.i:])
        if m:
            word = m.group(0)
            if word == 'true':
                self.i += len(word)
                return True
            if word == 'false':
                self.i += len(word)
                return False
            if word == 'null':
                self.i += len(word)
                return None
            # 数据文件不应出现变量/函数调用；遇到则跳过? 直接报错更安全
            raise JSLiteralError(f'不支持的标识符 {word} at {self.i}')
        raise JSLiteralError(f'非法字符 {c!r} at {self.i}')

    def _object(self):
        self.i += 1  # {
        out = {}
        while True:
            self._ws()
            if self.i < self.n and self.s[self.i] == '}':
                self.i += 1
                return out
            if self.i >= self.n:
                raise JSLiteralError('未闭合的对象')
            # key
            c = self.s[self.i]
            if c in "'\"`":
                key = self._string(c)
            elif c.isdigit() or c == '-':
                key = str(self._number())
            else:
                m = re.match(r'[A-Za-z_$][A-Za-z0-9_$]*', self.s[self.i:])
                if not m:
                    raise JSLiteralError(f'非法对象键 at {self.i}')
                key = m.group(0)
                self.i += len(key)
            self._ws()
            if self.i >= self.n or self.s[self.i] != ':':
                raise JSLiteralError(f'缺少冒号 at {self.i}')
            self.i += 1
            out[key] = self._value()
            self._ws()
            if self.i < self.n and self.s[self.i] == ',':
                self.i += 1
                continue
            if self.i < self.n and self.s[self.i] == '}':
                self.i += 1
                return out
            raise JSLiteralError(f'对象缺少逗号或右括号 at {self.i}')

    def _array(self):
        self.i += 1  # [
        out = []
        while True:
            self._ws()
            if self.i < self.n and self.s[self.i] == ']':
                self.i += 1
                return out
            if self.i >= self.n:
                raise JSLiteralError('未闭合的数组')
            out.append(self._value())
            self._ws()
            if self.i < self.n and self.s[self.i] == ',':
                self.i += 1
                continue
            if self.i < self.n and self.s[self.i] == ']':
                self.i += 1
                return out
            raise JSLiteralError(f'数组缺少逗号或右括号 at {self.i}')

    def _string(self, quote):
        self.i += 1
        buf = []
        while self.i < self.n:
            c = self.s[self.i]
            if c == '\\':
                self.i += 1
                if self.i >= self.n:
                    break
                e = self.s[self.i]
                if e == 'n':
                    buf.append('\n')
                    self.i += 1
                elif e == 'r':
                    buf.append('\r')
                    self.i += 1
                elif e == 't':
                    buf.append('\t')
                    self.i += 1
                elif e == 'b':
                    buf.append('\b')
                    self.i += 1
                elif e == 'f':
                    buf.append('\f')
                    self.i += 1
                elif e == 'v':
                    buf.append('\v')
                    self.i += 1
                elif e == '0':
                    buf.append('\0')
                    self.i += 1
                elif e == 'x' and self.i + 3 <= self.n:
                    buf.append(chr(int(self.s[self.i + 1:self.i + 3], 16)))
                    self.i += 3
                elif e == 'u':
                    if self.i + 1 < self.n and self.s[self.i + 1] == '{':
                        j = self.s.find('}', self.i + 2)
                        if j != -1:
                            buf.append(chr(int(self.s[self.i + 2:j], 16)))
                            self.i = j + 1
                        else:
                            buf.append('u')
                            self.i += 1
                    elif self.i + 5 <= self.n:
                        buf.append(chr(int(self.s[self.i + 1:self.i + 5], 16)))
                        self.i += 5
                    else:
                        buf.append('u')
                        self.i += 1
                elif e == '\n':
                    self.i += 1
                elif e == '\r':
                    self.i += 1
                    if self.i < self.n and self.s[self.i] == '\n':
                        self.i += 1
                else:
                    buf.append(e)
                    self.i += 1
                continue
            if c == quote:
                self.i += 1
                return ''.join(buf)
            buf.append(c)
            self.i += 1
        raise JSLiteralError('未闭合的字符串')

    def _number(self):
        m = re.match(r'-?(?:0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)', self.s[self.i:])
        if not m:
            raise JSLiteralError(f'非法数字 at {self.i}')
        token = m.group(0)
        self.i += len(token)
        if token.lower().startswith(('0x', '-0x')):
            return int(token, 16)
        if '.' in token or 'e' in token.lower():
            return float(token)
        return int(token)


def extract_declaration(text, name):
    """从 JS 源码中提取 `const NAME = <字面量>` 并返回 Python 数据。"""
    m = re.search(r'(?:const|let|var)\s+' + re.escape(name) + r'\s*=', text)
    if not m:
        raise JSLiteralError(f'未找到声明 {name}')
    p = JSLiteralParser(text[m.end():])
    return p.parse()
