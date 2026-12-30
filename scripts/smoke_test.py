# ============================================================
# 后端接口冒烟测试（不依赖浏览器 / 数据库）
# 用法：python scripts/smoke_test.py
# ============================================================
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'EP.settings')

import django  # noqa: E402
django.setup()

from django.contrib.auth.models import AnonymousUser  # noqa: E402
from django.test import RequestFactory  # noqa: E402
from rescue import views  # noqa: E402


def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    rf = RequestFactory()
    ok = True

    # 1. /analyze/ 多模态融合接口（复用 media/upload.jpg）
    req = rf.post('/analyze/', {'tags': ['bleeding', 'night'], 'detail': '还在流血'})
    resp = views.analyze_final(req)
    data = json.loads(resp.content.decode('utf-8'))
    print('[1] /analyze/:', data.get('status'), 'risk=', data.get('risk'),
          'conf=', data.get('confidence'), 'evidence=', len(data.get('evidence') or []),
          'conflict=', data.get('conflict'))
    if data.get('status') != 'ok' or not data.get('evidence') or 'rationale' not in data:
        ok = False

    # 2. /api/kb/ask/ 正常回答（配 key 走 llm，未配走 retrieval_only；二者都要有来源）
    req = rf.post('/api/kb/ask/', data=json.dumps({'question': '流鼻血要仰头吗'}),
                  content_type='application/json')
    resp = views.kb_ask(req)
    data = json.loads(resp.content.decode('utf-8'))
    print('[2] /api/kb/ask/ 可回答问题:', data.get('status'), 'mode=', data.get('mode'),
          'sources=', [(s.get('kind'), s.get('id')) for s in data.get('sources') or []])
    if data.get('status') != 'ok' or data.get('mode') not in ('llm', 'retrieval_only') or not data.get('sources'):
        ok = False

    # 2b. offline=1 必须走本机检索兜底，不调外部大模型
    req = rf.post('/api/kb/ask/', data=json.dumps({'question': '流鼻血要仰头吗', 'offline': True}),
                  content_type='application/json')
    resp = views.kb_ask(req)
    data = json.loads(resp.content.decode('utf-8'))
    print('[2b] /api/kb/ask/ offline:', data.get('status'), 'mode=', data.get('mode'),
          'offline=', data.get('offline'), 'sources=', len(data.get('sources') or []))
    if data.get('status') != 'ok' or data.get('mode') != 'retrieval_only' or not data.get('offline'):
        ok = False

    # 3. /api/kb/ask/ 不可回答问题应拒答
    req = rf.post('/api/kb/ask/', data=json.dumps({'question': '明天北京天气怎么样'}),
                  content_type='application/json')
    resp = views.kb_ask(req)
    data = json.loads(resp.content.decode('utf-8'))
    print('[3] /api/kb/ask/ 不可回答问题:', data.get('mode'), 'grounded=', data.get('grounded'),
          'sources=', len(data.get('sources') or []))
    if data.get('mode') != 'no_context' or data.get('sources'):
        ok = False

    # 4. AI 页面（/ai/）含「智能回答」切换面板，知识库页面已移除
    req = rf.get('/ai/')
    req.user = AnonymousUser()
    resp = views.index(req)
    html = resp.content.decode('utf-8')
    has_rag = ('ragQuestion' in html) and ('智能回答' in html) and ('photoTab' in html) and ('qaTab' in html)
    print('[4] /ai/ render:', resp.status_code, '含「智能回答」切换面板=', has_rag)
    if resp.status_code != 200 or not has_rag:
        ok = False

    req = rf.get('/knowledge/')
    req.user = AnonymousUser()
    resp = views.knowledge_page(req)
    html = resp.content.decode('utf-8')
    rag_removed = 'ragQuestion' not in html
    print('[5] /knowledge/ render:', resp.status_code, '已移除问答面板=', rag_removed)
    if resp.status_code != 200 or not rag_removed:
        ok = False

    print('\n冒烟结果：', '全部通过' if ok else '存在失败项')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
