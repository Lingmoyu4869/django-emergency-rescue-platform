# ============================================================
# 知识库 RAG：检索（TF-IDF 稀疏向量）+ 生成（OpenAI 兼容接口）+ 离线降级
# ------------------------------------------------------------
# 环境变量：
#   LLM_API_KEY   大模型 API Key（不配置则走 retrieval_only 降级模式）
#   LLM_BASE_URL  兼容 OpenAI 的 base_url，默认 https://api.deepseek.com/v1
#   LLM_MODEL     模型名，默认 deepseek-chat
#   RAG_MIN_SCORE 检索最低相似度阈值，默认 0.10
# ============================================================
import os
import time
from pathlib import Path
from threading import Lock

import requests

from . import kb_corpus

_CACHE = {'mtime': None, 'payload': None}
_LOCK = Lock()

DEFAULT_BASE_URL = 'https://api.deepseek.com/v1'
DEFAULT_MODEL = 'deepseek-chat'
MIN_SCORE = float(os.environ.get('RAG_MIN_SCORE', '0.09'))
TOP_K = 4

SYSTEM_PROMPT = (
    "你是家庭应急知识库助手，只能依据用户提供的【知识库资料片段】回答急救知识问题。\n"
    "必须遵守：\n"
    "1. 只使用资料片段中的信息，不要编造、不要补充资料中没有的药物剂量或操作；\n"
    "2. 每条关键结论后用 [1][2] 这样的编号标注来源；\n"
    "3. 如果资料不足以回答，直接说“现有知识库资料不足以回答这个问题”，并建议换个说法或查看相关急救手册；\n"
    "4. 不做医学诊断，不给处方药剂量，不替代医生和急救人员；\n"
    "5. 涉及生命危险时，先提醒立即拨打 120/119 并听从接线员指导；\n"
    "6. 用简洁中文分点回答，控制在 250 字以内。"
)


def _load_index():
    path: Path = kb_corpus.INDEX_PKL
    with _LOCK:
        if not path.exists():
            payload = kb_corpus.build_index()
            _CACHE['mtime'] = path.stat().st_mtime
            _CACHE['payload'] = payload
            return payload
        mtime = path.stat().st_mtime
        if _CACHE['payload'] is None or _CACHE['mtime'] != mtime:
            import pickle
            with open(path, 'rb') as f:
                _CACHE['payload'] = pickle.load(f)
            _CACHE['mtime'] = mtime
        return _CACHE['payload']


def index_stats():
    payload = _load_index()
    return payload.get('stats', {})


def retrieve(question, top_k=TOP_K, min_score=None):
    """返回与问题最相关的知识块（带来源信息与相似度分数）。"""
    question = (question or '').strip()
    if not question:
        return [], 0.0
    payload = _load_index()
    threshold = MIN_SCORE if min_score is None else float(min_score)
    scored = kb_corpus.search_index(payload, question, top_k=top_k, min_score=threshold)
    hits = []
    for chunk, score in scored:
        hit = dict(chunk)
        hit['score'] = round(float(score), 4)
        hits.append(hit)
    best = hits[0]['score'] if hits else 0.0
    return hits, round(best, 4)


def _aggregate_sources(hits):
    """把命中块按来源聚合，前端用于展示引用来源并跳转预览。"""
    out, seen = [], {}
    for h in hits:
        sid = h['source_id']
        if sid in seen:
            if h['score'] > seen[sid]['score']:
                seen[sid]['score'] = h['score']
            continue
        src = {
            'id': h.get('ref_id'),
            'kind': h.get('kind'),
            'icon': h.get('icon') or '📄',
            'title': h.get('title') or '',
            'link': h.get('link') or '',
            'source_id': sid,
            'score': h['score'],
        }
        seen[sid] = src
        out.append(src)
    out.sort(key=lambda x: -x['score'])
    return out


def _build_context(hits):
    lines = []
    for i, h in enumerate(hits, 1):
        snippet = (h.get('text') or '').strip()
        if len(snippet) > 700:
            snippet = snippet[:700] + '…'
        lines.append(f"[{i}] 来源：{h.get('title')}（{h.get('kind')}）\n{snippet}")
    return '\n\n'.join(lines)


def _call_llm(question, hits):
    api_key = (os.environ.get('LLM_API_KEY') or os.environ.get('OPENAI_API_KEY') or '').strip()
    if not api_key:
        return None
    base_url = (os.environ.get('LLM_BASE_URL') or DEFAULT_BASE_URL).rstrip('/')
    model = (os.environ.get('LLM_MODEL') or DEFAULT_MODEL).strip()
    timeout = float(os.environ.get('LLM_TIMEOUT', '25'))

    user_content = (
        '【知识库资料片段】\n' + _build_context(hits) +
        '\n\n【用户问题】\n' + question
    )
    payload = {
        'model': model,
        'messages': [
            {'role': 'system', 'content': SYSTEM_PROMPT},
            {'role': 'user', 'content': user_content},
        ],
        'temperature': 0.2,
        'max_tokens': 600,
    }
    resp = requests.post(
        f'{base_url}/chat/completions',
        headers={
            'Authorization': f'Bearer {api_key}',
            'Content-Type': 'application/json',
        },
        json=payload,
        timeout=timeout,
    )
    resp.raise_for_status()
    data = resp.json()
    msg = data.get('choices', [{}])[0].get('message', {})
    content = (msg.get('content') or '').strip()
    return content or None


def _fallback_answer(hits, offline=False):
    parts = []
    for i, h in enumerate(hits[:2], 1):
        snippet = (h.get('text') or '').strip().replace('\n', ' ')
        if len(snippet) > 220:
            snippet = snippet[:220] + '…'
        parts.append(f'[{i}] {snippet}')
    lead = (
        '📴 离线兜底模式：未调用外部大模型，以下为本机知识库检索到的相关资料原文摘要：\n'
        if offline else
        '当前未配置大模型或生成服务暂不可用，先为你展示知识库中检索到的相关资料原文摘要：\n'
    )
    return lead + '\n'.join(parts)


def answer_question(question, offline=False):
    """RAG 主入口：检索 →（可选）生成 → 统一返回答案与来源。

    offline=True 时主动跳过外部大模型，仅用本地检索兜底（用于断网演示）。
    """
    t0 = time.time()
    question = (question or '').strip()
    if not question:
        return {
            'answer': '请先输入你想问的急救知识问题。',
            'sources': [],
            'mode': 'invalid',
            'grounded': False,
            'latency_ms': 0,
            'best_score': 0.0,
        }

    hits, best = retrieve(question, top_k=TOP_K)
    if not hits:
        return {
            'answer': (
                '现有知识库资料不足以回答这个问题。可以换个更具体的说法（如“心肺复苏按压深度”）'
                '，或直接在下方搜索相关急救手册。\n'
                '⚠️ 如果正在发生危险，请立即拨打 120 / 119，并听从接线员指导。'
            ),
            'sources': [],
            'mode': 'no_context',
            'grounded': False,
            'latency_ms': int((time.time() - t0) * 1000),
            'best_score': best,
        }

    sources = _aggregate_sources(hits)
    answer = None
    mode = 'retrieval_only'
    if not offline:
        try:
            answer = _call_llm(question, hits)
            if answer:
                mode = 'llm'
        except Exception as e:  # noqa: BLE001 - 生成失败必须降级而不是让接口 500
            print(f'[RAG] LLM 调用失败，降级为检索结果：{e}')
            answer = None

    if not answer:
        answer = _fallback_answer(hits, offline=offline)
        mode = 'retrieval_only'

    return {
        'answer': answer,
        'sources': sources,
        'mode': mode,
        'offline': bool(offline),
        'grounded': True,
        'latency_ms': int((time.time() - t0) * 1000),
        'best_score': best,
    }
