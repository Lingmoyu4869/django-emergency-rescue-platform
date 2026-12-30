# ============================================================
# 知识库 RAG 检索评估脚本（不需要大模型，纯离线跑）
# 用法：python scripts/eval_rag.py
# 指标：
#   · 可回答题：Hit@1 / Hit@3、MRR
#   · 不可回答题：拒答率（默认阈值下无命中）与原始最高分
# 输出：逐题详情 + 汇总 + tests/rag_report.json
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

from rescue import kb_corpus, rag  # noqa: E402

CASES_PATH = ROOT / 'tests' / 'rag_eval_questions.json'


def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    cases = json.loads(CASES_PATH.read_text(encoding='utf-8'))
    # 保证索引存在/最新
    kb_corpus.build_index(verbose=False)
    rag._CACHE['payload'] = None

    print(f'索引统计：{rag.index_stats()}')
    print(f'共 {len(cases)} 道 RAG 检索评估题\n' + '-' * 78)

    answerable = [c for c in cases if c.get('answerable')]
    unanswerable = [c for c in cases if not c.get('answerable')]

    hit1 = hit3 = 0
    mrr_sum = 0.0
    details = []

    for i, c in enumerate(answerable, 1):
        q = c['question']
        expect = set(c.get('expect_sources') or [])
        # min_score=0 看原始排序，用来评估检索效果
        hits, best = rag.retrieve(q, top_k=3, min_score=0.0)
        ids = [h['source_id'] for h in hits]
        rank = None
        for r, sid in enumerate(ids, 1):
            if sid in expect:
                rank = r
                break
        is_hit1 = rank == 1
        is_hit3 = rank is not None and rank <= 3
        hit1 += int(is_hit1)
        hit3 += int(is_hit3)
        mrr_sum += (1.0 / rank) if rank else 0.0
        status = 'PASS' if is_hit3 else 'FAIL'
        print(f"[{status}] Q{i:02d} {q}")
        print(f'       期望={sorted(expect)}  Top3={[(h["source_id"], h["score"]) for h in hits]}')
        details.append({
            'question': q, 'expected': sorted(expect), 'top3': [
                {'source_id': h['source_id'], 'title': h['title'], 'score': h['score']} for h in hits
            ], 'rank': rank, 'hit@1': is_hit1, 'hit@3': is_hit3,
        })

    print('-' * 78)
    n = len(answerable)
    print(f'可回答题 {n} 道：Hit@1 = {hit1}/{n} ({hit1 / n * 100:.1f}%)  '
          f'Hit@3 = {hit3}/{n} ({hit3 / n * 100:.1f}%)  MRR = {mrr_sum / n:.3f}')

    print('\n不可回答题（检验拒答能力）：')
    refused = 0
    un_details = []
    for j, c in enumerate(unanswerable, 1):
        q = c['question']
        raw_hits, raw_best = rag.retrieve(q, top_k=1, min_score=0.0)
        default_hits, default_best = rag.retrieve(q, top_k=3)  # 默认阈值
        is_refused = len(default_hits) == 0
        refused += int(is_refused)
        flags = 'PASS' if is_refused else 'FAIL'
        print(f"[{flags}] U{j:02d} {q}  原始最高分={raw_best}  "
              f"默认阈值命中={default_hits[0]['source_id'] if default_hits else '无（已拒答）'}")
        un_details.append({
            'question': q, 'raw_best_score': raw_best,
            'default_hits': [h['source_id'] for h in default_hits],
            'refused': is_refused,
        })

    m = len(unanswerable)
    print(f'拒答率 = {refused}/{m} ({refused / m * 100:.1f}%)  当前 RAG_MIN_SCORE = {rag.MIN_SCORE}')

    # 生成侧冒烟：无 LLM key 时应降级为 retrieval_only 而不是报错
    smoke = {}
    for q in ['心肺复苏按压深度是多少', '我家猫感冒了吃什么药']:
        r = rag.answer_question(q)
        smoke[q] = {
            'mode': r['mode'], 'grounded': r['grounded'],
            'source_count': len(r.get('sources') or []),
            'answer_head': (r.get('answer') or '')[:80],
        }
    print('\n生成链路冒烟（当前环境如未配置 LLM_API_KEY 会走 retrieval_only）：')
    for q, info in smoke.items():
        print(f'  {q} -> mode={info["mode"]}, grounded={info["grounded"]}, sources={info["source_count"]}')

    report = {
        'index_stats': rag.index_stats(),
        'min_score': rag.MIN_SCORE,
        'answerable_total': n,
        'hit@1': round(hit1 / n, 4),
        'hit@3': round(hit3 / n, 4),
        'mrr': round(mrr_sum / n, 4),
        'unanswerable_total': m,
        'refusal_rate': round(refused / m, 4),
        'details': details,
        'unanswerable_details': un_details,
        'answer_smoke': smoke,
    }
    out = ROOT / 'tests' / 'rag_report.json'
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'\n报告已保存：{out}')
    return 0 if (hit3 == n and refused == m) else 1


if __name__ == '__main__':
    sys.exit(main())
