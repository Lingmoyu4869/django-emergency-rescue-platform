# ============================================================
# 知识库语料构建 + 稀疏向量索引（RAG 检索侧）
# ------------------------------------------------------------
# 单源仍然是前端数据文件：
#   static/rescue/js/folderContents.js  (folderConfig: guides / 主题图鉴)
#   static/rescue/js/rescueCards.js     (RESCUE_CARDS: 交互引导卡)
# 本模块用纯 Python 字面量解析器读取它们，转换为统一语料并切块，
# 再用 TF-IDF 字符 n-gram 建立可离线运行的检索索引，供 rescue/rag.py 使用。
#
# 刷新知识库后执行：
#   python manage.py build_rag_index
# ============================================================
import html as html_lib
import json
import math
import pickle
import re
from collections import Counter
from datetime import datetime
from pathlib import Path

from .js_literal import extract_declaration

BASE_DIR = Path(__file__).resolve().parent.parent
JS_DIR = BASE_DIR / 'static' / 'rescue' / 'js'
DATA_DIR = Path(__file__).resolve().parent / 'data'
CORPUS_JSON = DATA_DIR / 'knowledge_corpus.json'
INDEX_PKL = DATA_DIR / 'kb_index.pkl'

CHUNK_MAX_CHARS = 430
CHUNK_OVERLAP = 60

# 口语化提问 -> 知识库术语的查询扩展（轻量同义词/别名，无需额外模型）
QUERY_EXPANSIONS = [
    ('心肺复苏', 'CPR AED 胸外按压 人工呼吸'),
    ('cpr', '心肺复苏 AED 胸外按压'),
    ('aed', 'AED 除颤 心肺复苏'),
    ('海姆立克', '海姆立克 气道梗阻 噎住 卡喉'),
    ('噎住', '噎住 气道梗阻 海姆立克 卡喉'),
    ('卡喉', '卡喉 气道梗阻 海姆立克'),
    ('狗咬', '狗咬 动物咬伤 抓伤 狂犬病'),
    ('猫抓', '猫抓 动物咬伤 抓伤 狂犬病'),
    ('猫咬', '猫咬 动物咬伤 狂犬病'),
    ('鼠咬', '鼠咬 动物咬伤 狂犬病'),
    ('流鼻血', '流鼻血 鼻出血 止血'),
    ('鼻出血', '鼻出血 流鼻血'),
    ('癫痫', '癫痫 抽搐 发作'),
    ('抽风', '癫痫 抽搐 发作'),
    ('过敏', '过敏反应 过敏性休克 肾上腺素'),
    ('误服', '误服 中毒 催吐 清洁剂'),
    ('中毒', '中毒 误服 呕吐'),
    ('胸痛', '胸痛 心梗 心绞痛 120'),
    ('心梗', '心梗 胸痛 心绞痛 120'),
    ('失温', '失温 冻伤 保暖 复温'),
    ('冻伤', '冻伤 失温 复温'),
    ('低血糖', '低血糖 糖尿病 补糖'),
    ('烫伤', '烧烫伤 冷水冲洗'),
    ('烧伤', '烧烫伤 冷水冲洗'),
    ('触电', '触电 断电 总闸 绝缘'),
    ('漏电', '触电 漏电 断电'),
    ('中风', '脑卒中 中风 FAST'),
    ('脑卒中', '脑卒中 中风 FAST'),
    ('破水', '孕妇 破水 临产'),
    ('煤气', '燃气 一氧化碳 煤气 中毒'),
    ('一氧化碳', '一氧化碳 燃气 中毒'),
    ('蛇咬', '蛇咬伤 蛇 急救'),
    ('溺水', '溺水 落水 控水'),
    ('中暑', '中暑 高温 降温'),
    ('大出血', '出血 止血 包扎'),
    ('骨折', '骨折 固定 夹板'),
    ('地震', '地震 避险 余震'),
    ('火灾', '火灾 逃生 烟雾 119'),
    ('灭火器', '灭火器 提拔握压'),
    ('孕妇', '孕妇 孕期 侧卧 120'),
]


def expand_query(question):
    """根据口语别名补充检索关键词，提升口语提问的召回率。"""
    q = question or ''
    low = q.lower()
    extras = []
    for kw, expansion in QUERY_EXPANSIONS:
        if kw in low:
            extras.append(expansion)
    if not extras:
        return q
    return q + ' ' + ' '.join(extras)


def _read(name):
    return (JS_DIR / name).read_text(encoding='utf-8')


def html_to_text(raw):
    """HTML 转可读纯文本，保留标题/段落换行与图片 alt 信息。"""
    if not raw:
        return ''
    s = str(raw)
    s = re.sub(r'<script\b[^>]*>.*?</script>', ' ', s, flags=re.S | re.I)
    s = re.sub(r'<style\b[^>]*>.*?</style>', ' ', s, flags=re.S | re.I)
    s = re.sub(r'<img\b[^>]*alt=["\']([^"\']*)["\'][^>]*>', r' [图：\1] ', s, flags=re.I)
    s = re.sub(r'<br\s*/?>', '\n', s, flags=re.I)
    s = re.sub(r'</(p|div|li|h[1-6]|tr|section|article|table|ul|ol)>', '\n', s, flags=re.I)
    s = re.sub(r'<[^>]+>', ' ', s)
    s = html_lib.unescape(s)
    s = s.replace('\xa0', ' ').replace('\u3000', ' ')
    lines = [re.sub(r'[ \t]+', ' ', ln).strip() for ln in s.splitlines()]
    text = '\n'.join(ln for ln in lines if ln)
    text = re.sub(r'\n{3,}', '\n\n', text)
    return text.strip()


def _collect_card_text(obj, out, seen, depth=0):
    """递归提取引导卡中的文字内容（标题/步骤/说明/禁做/停止信号等）。"""
    if depth > 8 or obj is None:
        return
    if isinstance(obj, str):
        t = html_to_text(obj) if '<' in obj else obj.strip()
        t = re.sub(r'\s+', ' ', t).strip()
        if t and t not in seen:
            seen.add(t)
            out.append(t)
    elif isinstance(obj, dict):
        for k, v in obj.items():
            if k in ('id', 'group', 'icon', 'key', 'folderKey', 'folderId', 'type'):
                continue
            _collect_card_text(v, out, seen, depth + 1)
    elif isinstance(obj, (list, tuple)):
        for v in obj:
            _collect_card_text(v, out, seen, depth + 1)


def chunk_text(text, max_chars=CHUNK_MAX_CHARS, overlap=CHUNK_OVERLAP):
    """按句子/段落切块；长句再做带重叠的硬切分。"""
    text = re.sub(r'\n{3,}', '\n\n', (text or '').strip())
    if not text:
        return []
    if len(text) <= max_chars:
        return [text]

    units = []
    for para in text.splitlines():
        para = para.strip()
        if not para:
            continue
        parts = re.split(r'(?<=[。！？；!?;])', para)
        for p in parts:
            p = p.strip()
            if p:
                units.append(p)

    chunks, cur = [], ''
    for u in units:
        if len(u) > max_chars:
            if cur:
                chunks.append(cur)
                cur = ''
            start = 0
            while start < len(u):
                chunks.append(u[start:start + max_chars])
                start += max_chars - overlap
            continue
        cand = (cur + '\n' + u) if cur else u
        if len(cand) <= max_chars:
            cur = cand
        else:
            if cur:
                chunks.append(cur)
            cur = u
    if cur:
        chunks.append(cur)
    return [c.strip() for c in chunks if c.strip()]


def build_corpus():
    """读取前端单源数据，生成统一语料条目和切块。"""
    folder_cfg = extract_declaration(_read('folderContents.js'), 'folderConfig')
    rescue_cards = extract_declaration(_read('rescueCards.js'), 'RESCUE_CARDS')

    items = []

    # 1. 急救手册（guides）
    for g in folder_cfg.get('guides', []) or []:
        if not isinstance(g, dict):
            continue
        gid = str(g.get('id') or '').strip()
        if not gid:
            continue
        title = g.get('label') or gid
        items.append({
            'source_id': f'guide:{gid}',
            'kind': 'guide',
            'ref_id': gid,
            'icon': g.get('icon') or '📖',
            'title': title,
            'link': f'/?guide={gid}',
            'text': html_to_text(g.get('content') or ''),
        })

    # 2. 主题图鉴（forest/fire/earthquake/drown/electric/car ...）
    for key, folders in folder_cfg.items():
        if key == 'guides' or not isinstance(folders, list):
            continue
        for f in folders:
            if not isinstance(f, dict):
                continue
            fid = str(f.get('id') or '').strip()
            if not fid:
                continue
            title = f.get('label') or fid
            items.append({
                'source_id': f'folder:{key}:{fid}',
                'kind': 'folder',
                'ref_id': fid,
                'icon': f.get('icon') or '🖼️',
                'title': title,
                'link': f'/?folder={fid}',
                'text': html_to_text(f.get('content') or ''),
            })

    # 3. 引导卡（RESCUE_CARDS）
    for cid, card in rescue_cards.items():
        if not isinstance(card, dict):
            continue
        parts = []
        _collect_card_text(card, parts, set())
        title = card.get('title') or cid
        items.append({
            'source_id': f'card:{cid}',
            'kind': 'card',
            'ref_id': str(cid),
            'icon': card.get('icon') or '🎯',
            'title': title,
            'link': f'/?card={cid}',
            'text': '\n'.join(parts),
        })

    # 切块
    chunks = []
    for it in items:
        text = it.get('text') or ''
        if not text:
            continue
        pieces = chunk_text(text)
        for idx, piece in enumerate(pieces):
            chunks.append({
                'chunk_id': f"{it['source_id']}#{idx}",
                'source_id': it['source_id'],
                'kind': it['kind'],
                'ref_id': it['ref_id'],
                'icon': it['icon'],
                'title': it['title'],
                'link': it['link'],
                'text': piece,
            })

    stats = {
        'items': len(items),
        'chunks': len(chunks),
        'guides': sum(1 for x in items if x['kind'] == 'guide'),
        'folders': sum(1 for x in items if x['kind'] == 'folder'),
        'cards': sum(1 for x in items if x['kind'] == 'card'),
        'chars': sum(len(x.get('text') or '') for x in items),
        'built_at': datetime.now().isoformat(timespec='seconds'),
    }
    return {'items': items, 'chunks': chunks, 'stats': stats}


def write_corpus_json(corpus=None):
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    corpus = corpus or build_corpus()
    CORPUS_JSON.write_text(
        json.dumps(corpus, ensure_ascii=False, indent=2),
        encoding='utf-8',
    )
    return CORPUS_JSON


def _clean_for_index(text):
    # 保留中英文与数字，去掉空白和标点；英文统一小写
    return re.sub(r'[^0-9a-zA-Z\u4e00-\u9fff]+', '', (text or '').lower())


def ngram_counts(cleaned):
    """字符 1~3-gram 词频（中文无需分词，英文/缩写同样可用）"""
    counts = Counter()
    n = len(cleaned)
    if not n:
        return counts
    for size in (1, 2, 3):
        for i in range(n - size + 1):
            counts[cleaned[i:i + size]] += 1
    return counts


def _gram_multiplier(gram):
    # 单字特征噪声较大，降低权重；双字/三字特征权重 1.0
    return 0.25 if len(gram) == 1 else 1.0


def _vectorize_counts(counts, idf):
    vec = {}
    for g, c in counts.items():
        w_idf = idf.get(g)
        if not w_idf:
            continue
        tf = 1.0 + math.log(c)
        vec[g] = tf * w_idf * _gram_multiplier(g)
    norm = math.sqrt(sum(v * v for v in vec.values()))
    if norm > 0:
        for g in vec:
            vec[g] /= norm
    return vec


def search_index(payload, question, top_k=4, min_score=0.0):
    """用自建 TF-IDF 稀疏向量检索，返回 [(chunk, score), ...]"""
    expanded = expand_query(question)
    cleaned = _clean_for_index(expanded)
    qvec = _vectorize_counts(ngram_counts(cleaned), payload.get('idf', {}))
    if not qvec:
        return []
    scored = []
    for idx, dvec in enumerate(payload.get('doc_vectors', [])):
        dot = 0.0
        # 遍历较短的向量，减少计算量
        if len(qvec) <= len(dvec):
            for g, w in qvec.items():
                dw = dvec.get(g)
                if dw:
                    dot += w * dw
        else:
            for g, w in dvec.items():
                qw = qvec.get(g)
                if qw:
                    dot += w * qw
        if dot > 0:
            scored.append((idx, dot))
    scored.sort(key=lambda x: -x[1])
    chunks = payload.get('chunks', [])
    out = []
    for idx, score in scored:
        if score < min_score:
            break
        out.append((chunks[idx], score))
        if len(out) >= top_k:
            break
    return out


def build_index(verbose=False):
    """构建 TF-IDF（字符 1~3-gram）稀疏向量索引并保存到 rescue/data/kb_index.pkl。"""
    corpus = build_corpus()
    write_corpus_json(corpus)
    chunks = corpus['chunks']
    if not chunks:
        raise RuntimeError('知识库语料为空，无法建立索引')

    docs = [f"{c['title']}\n{c['title']}\n{c['text']}" for c in chunks]
    doc_counts = [ngram_counts(_clean_for_index(d)) for d in docs]

    df = Counter()
    for counts in doc_counts:
        for g in counts:
            df[g] += 1
    N = len(docs)
    idf = {g: math.log((1 + N) / (1 + c)) + 1.0 for g, c in df.items()}
    doc_vectors = [_vectorize_counts(counts, idf) for counts in doc_counts]

    payload = {
        'built_at': corpus['stats']['built_at'],
        'stats': corpus['stats'],
        'idf': idf,
        'doc_vectors': doc_vectors,
        'chunks': chunks,
    }
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with open(INDEX_PKL, 'wb') as f:
        pickle.dump(payload, f)
    if verbose:
        print(f"[RAG] 语料条目 {corpus['stats']['items']} 个，切块 {len(chunks)} 个，词表 {len(idf)} 维")
        print(f'[RAG] 索引已保存：{INDEX_PKL}')
    return payload
