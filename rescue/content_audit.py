# ============================================================
# 内容一致性核对（纯 Python，无 Node 依赖）
# ------------------------------------------------------------
# 运行：python manage.py check_content
#
# 单源映射（新增内容时的归位规则，详见各 JS 文件头注释）：
#   内容单源  folderContents.js → folderConfig.guides      急救手册
#             folderContents.js → folderConfig.<主题key>   主题图鉴
#             rescueCards.js    → RESCUE_CARDS             交互引导卡
#   目录索引  official_catalog.js → UNITS / PACKS / CATS    官方内容库单元与场景包
#             knowledge.js      → KB_PACKS                 知识库「官方场景包」卡片
#   引用绑定  rescueCards.js    → folderKey + folderId     卡片内资料按钮
#
# 本函数只做核对、不改动任何文件，输出分三级：
#   errors   —— 断链 / 缺绑定 / 重复 id / 引用不存在，必须修
#   warnings —— 疑似「已收录但 UNITS 还在编制中」/ 场景包文案不同步，需人工确认
#   info     —— 已收录但尚未登记进 UNITS 的内容（即「新内容」）及其归位建议
# ============================================================
import re
from pathlib import Path

from .js_literal import extract_declaration

BASE_DIR = Path(__file__).resolve().parent.parent
JS_DIR = BASE_DIR / 'static' / 'rescue' / 'js'

# 名称相似度时忽略的通用词（逐字符剔除）
_STOPWORDS = set('急救处理步骤手册指南自救方法详解分级与和的及（）()·/ ')
# UNITS.uid -> 单源 id 的已知别名（不同命名但确为同一内容）
_UID_ALIASES = {
    'snake': ('snakebite',),
    'sunstroke': ('heatstroke',),
    'co': ('gas_poison',),
    'quake': ('earthquake',),
    'electric': ('electric',),
    'burn': ('burn',),
    'stroke': ('stroke_fast', 'stroke'),
    'heimlich': ('heimlich', 'choking'),
    'bleed': ('bleeding',),
    'fracture': ('fracture',),
    'coma': ('coma',),
    'drowning': ('drowning',),
}

_HREF_RE = re.compile(r'^/\?(guide|folder|card)=([^&]+)$')


def _read(name):
    return (JS_DIR / name).read_text(encoding='utf-8')


def _bigrams(s):
    s = ''.join(w for w in str(s or '') if w not in _STOPWORDS)
    return {s[i:i + 2] for i in range(len(s) - 1)}


def _similar(a, b):
    ga, gb = _bigrams(a), _bigrams(b)
    if not ga or not gb:
        return 0.0
    return len(ga & gb) / len(ga | gb)


def audit():
    """核对全部内容单源与目录索引的一致性，返回结构化报告。"""
    folder_cfg = extract_declaration(_read('folderContents.js'), 'folderConfig')
    rescue_cards = extract_declaration(_read('rescueCards.js'), 'RESCUE_CARDS')
    units = extract_declaration(_read('official_catalog.js'), 'UNITS')
    packs = extract_declaration(_read('official_catalog.js'), 'PACKS')
    cats = extract_declaration(_read('official_catalog.js'), 'CATS')
    kb_packs = extract_declaration(_read('knowledge.js'), 'KB_PACKS')

    errors, warnings, info = [], [], []

    # ---------- 1. 建立单源内容索引 ----------
    # kind -> {id: title}
    source = {'guide': {}, 'folder': {}, 'card': {}}
    for g in folder_cfg.get('guides', []) or []:
        if isinstance(g, dict) and g.get('id'):
            source['guide'][str(g['id'])] = g.get('label') or str(g['id'])
    for key, folders in folder_cfg.items():
        if key == 'guides' or not isinstance(folders, list):
            continue
        for f in folders:
            if isinstance(f, dict) and f.get('id'):
                source['folder'][str(f['id'])] = f.get('label') or str(f['id'])
    for cid, card in rescue_cards.items():
        if isinstance(card, dict):
            source['card'][str(cid)] = card.get('title') or str(cid)

    # 重复 id 检查（guide / folder 全库 id 唯一）
    seen = {'guide': set(), 'folder': set()}
    for g in folder_cfg.get('guides', []) or []:
        if isinstance(g, dict) and g.get('id'):
            gid = str(g['id'])
            if gid in seen['guide']:
                errors.append(f'folderConfig.guides 重复 id：{gid}')
            seen['guide'].add(gid)
    for key, folders in folder_cfg.items():
        if key == 'guides' or not isinstance(folders, list):
            continue
        for f in folders:
            if isinstance(f, dict) and f.get('id'):
                fid = str(f['id'])
                if fid in seen['folder']:
                    errors.append(f'folderConfig 主题图鉴重复 id：{fid}')
                seen['folder'].add(fid)

    # ---------- 2. UNITS 检查 ----------
    unit_map = {}
    for u in units:
        uid = str(u.get('uid') or '')
        if not uid:
            errors.append('UNITS 存在缺少 uid 的条目')
            continue
        if uid in unit_map:
            errors.append(f'UNITS.uid 重复：{uid}')
        unit_map[uid] = u
        ref = u.get('ref')
        status = u.get('status')
        if status == 'ready':
            if not isinstance(ref, dict) or not ref.get('kind') or not ref.get('id'):
                errors.append(f'UNITS[{uid}] 状态 ready 但缺少 ref 绑定（应指向 guide/folder/card）')
            else:
                k, rid = str(ref['kind']), str(ref['id'])
                if k not in source:
                    errors.append(f'UNITS[{uid}] ref.kind 非法：{k}')
                elif rid not in source[k]:
                    errors.append(f'UNITS[{uid}] 断链：{k}:{rid} 在单源中不存在')
        elif status != 'pending':
            errors.append(f'UNITS[{uid}] 未知 status：{status}')

    # ---------- 3. PACKS / CATS 检查 ----------
    pack_ids = set()
    for p in packs:
        pid = str(p.get('id') or '')
        if pid in pack_ids:
            errors.append(f'PACKS.id 重复：{pid}')
        pack_ids.add(pid)
        for uid in (p.get('items') or []):
            if str(uid) not in unit_map:
                errors.append(f'PACKS[{pid}].items 引用了不存在的 UNITS.uid：{uid}')
    cat_ids = {str(c[0]) for c in cats if isinstance(c, (list, tuple)) and c}
    for u in units:
        for s in (u.get('scenes') or []):
            if str(s) not in cat_ids and str(s) != 'base':
                errors.append(f'UNITS[{u.get("uid")}] scenes 引用了不存在的分类：{s}')

    # ---------- 4. KB_PACKS 检查 ----------
    for p in kb_packs:
        pid = str(p.get('id') or '')
        for r in (p.get('refs') or []):
            href = str(r.get('href') or '')
            m = _HREF_RE.match(href)
            if not m:
                errors.append(f'KB_PACKS[{pid}] 非法 href：{href}')
                continue
            k, rid = m.group(1), m.group(2)
            if k not in source:
                errors.append(f'KB_PACKS[{pid}] 非法链接类型：{k}')
            elif rid not in source[k]:
                errors.append(f'KB_PACKS[{pid}] 断链：{k}:{rid} 在单源中不存在')
            else:
                # 该引用对应的 UNITS 单元是否仍是 pending
                for u in units:
                    ref = u.get('ref') or {}
                    if ref.get('kind') == k and str(ref.get('id')) == rid:
                        if u.get('status') == 'pending':
                            warnings.append(
                                f'KB_PACKS[{pid}] 已收录「{r.get("label") or rid}」，'
                                f'但 UNITS[{u.get("uid")}] 仍是 pending，建议改 ready'
                            )

    # ---------- 5. 卡片内 folderKey/folderId 引用检查 ----------
    def _walk_refs(obj, path=''):
        if isinstance(obj, dict):
            if 'folderKey' in obj and 'folderId' in obj:
                fk, fid = str(obj['folderKey']), str(obj['folderId'])
                pool = folder_cfg.get(fk)
                if not isinstance(pool, list) or not any(isinstance(x, dict) and str(x.get('id')) == fid for x in pool):
                    errors.append(f'RESCUE_CARDS{path} 断链：folderKey={fk}, folderId={fid} 不存在')
            for k, v in obj.items():
                _walk_refs(v, path + '.' + str(k))
        elif isinstance(obj, list):
            for idx, v in enumerate(obj):
                _walk_refs(v, path + f'[{idx}]')

    _walk_refs(rescue_cards)

    # ---------- 6. 新内容 / 疑似未绑定识别 ----------
    bound = set()
    for u in units:
        ref = u.get('ref') or {}
        if ref.get('kind') in source and ref.get('id'):
            bound.add((str(ref['kind']), str(ref['id'])))

    pending_units = [u for u in units if u.get('status') == 'pending']
    unbound_content = [
        (k, cid, title)
        for k, mapping in source.items()
        for cid, title in mapping.items()
        if (k, cid) not in bound
    ]

    # 疑似配对：pending 单元 ↔ 未登记内容（别名精确匹配或名称相似度）
    matched_content = set()
    for u in pending_units:
        uid = str(u.get('uid') or '')
        name = u.get('name') or ''
        candidates = []
        for k, cid, title in unbound_content:
            aliases = _UID_ALIASES.get(uid, ())
            score = 1.0 if (cid == uid or cid in aliases) else _similar(name, title)
            if score >= 0.30:
                candidates.append((score, k, cid, title))
        candidates.sort(reverse=True)
        if candidates:
            score, k, cid, title = candidates[0]
            matched_content.add((k, cid))
            warnings.append(
                f'疑似已有内容：UNITS[{uid}]「{name}」仍为 pending，'
                f'但单源已有 {k}:{cid}「{title}」→ 建议改 ready 并补 ref:{{kind:"{k}", id:"{cid}"}}'
            )

    for k, cid, title in unbound_content:
        if (k, cid) in matched_content:
            continue
        where = {
            'guide': 'folderContents.js → folderConfig.guides',
            'folder': 'folderContents.js → folderConfig.<主题key>',
            'card': 'rescueCards.js → RESCUE_CARDS',
        }[k]
        info.append(
            f'新内容/未登记：{k}:{cid}「{title}」(位于 {where})。'
            f'如需进入官方内容库，在 official_catalog.js 的 UNITS 新增条目并填 ref，'
            f'再挂到 PACKS.items 与 knowledge.js 的 KB_PACKS.refs'
        )

    # 场景包未登记任何 UNITS 内容的提示
    for p in kb_packs:
        pid = str(p.get('id') or '')
        if pid not in pack_ids:
            warnings.append(f'KB_PACKS[{pid}] 在 PACKS 中无对应场景包')

    return {
        'errors': errors,
        'warnings': warnings,
        'info': info,
        'stats': {
            'guides': len(source['guide']),
            'folders': len(source['folder']),
            'cards': len(source['card']),
            'units': len(unit_map),
            'ready_units': sum(1 for u in units if u.get('status') == 'ready'),
            'pending_units': len(pending_units),
            'packs': len(packs),
            'kb_packs': len(kb_packs),
            'bound_refs': len(bound),
        },
    }
