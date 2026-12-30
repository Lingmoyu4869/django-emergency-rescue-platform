# ============================================================
# 多模态融合推理评估脚本（纯逻辑，不依赖页面/模型推理结果）
# 用法：python scripts/eval_ai_fusion.py
# 输出：逐条通过/失败 + 通过率；可将结果表贴进论文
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

from rescue.ai_fusion import assess_scene  # noqa: E402
from rescue.views import (  # noqa: E402
    TAGS_DEF, AI_TAG_GROUPS, GENERIC_DO, GENERIC_DONT, TIME_ENV_KEYWORDS,
)

CASES_PATH = ROOT / 'tests' / 'ai_fusion_cases.json'


def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    cases = json.loads(CASES_PATH.read_text(encoding='utf-8'))
    passed = 0
    failed = []
    print(f'共 {len(cases)} 条多模态融合评估用例\n' + '-' * 72)
    for i, case in enumerate(cases, 1):
        res = assess_scene(
            visual=case.get('visual') or {},
            tags=case.get('tags') or [],
            detail=case.get('detail') or '',
            tags_def=TAGS_DEF,
            generic_do=GENERIC_DO,
            generic_dont=GENERIC_DONT,
            env_keywords=TIME_ENV_KEYWORDS,
        )
        exp = case.get('expect') or {}
        errs = []
        for key in ('risk', 'confidence', 'need_more_info'):
            if key in exp and res.get(key) != exp[key]:
                errs.append(f'{key}: 期望 {exp[key]}，实际 {res.get(key)}')
        if 'conflict_contains' in exp:
            joined = ' '.join(res.get('conflict') or [])
            if exp['conflict_contains'] not in joined:
                errs.append(f"conflict 未包含「{exp['conflict_contains']}」：{joined}")
        if 'labels_include' in exp:
            if exp['labels_include'] not in (res.get('headline') or ''):
                errs.append(f"headline 未包含「{exp['labels_include']}」：{res.get('headline')}")
        if 'evidence_sources' in exp:
            got = [e.get('source') for e in res.get('evidence') or []]
            miss = [s for s in exp['evidence_sources'] if s not in got]
            if miss:
                errs.append(f'evidence 缺少来源 {miss}，实际 {got}')
        if not (res.get('dos') and res.get('donts')):
            errs.append('dos/donts 不应为空')
        if errs:
            failed.append((case.get('name'), errs, res))
            print(f"[FAIL] {i:02d} {case.get('name')}")
            for e in errs:
                print('       -', e)
        else:
            passed += 1
            print(f"[PASS] {i:02d} {case.get('name')}  (risk={res['risk']}, "
                  f"conf={res['confidence']}, need_more_info={res['need_more_info']})")

    print('-' * 72)
    total = len(cases)
    print(f'通过 {passed}/{total}，通过率 {passed / total * 100:.1f}%')
    report = {
        'total': total,
        'passed': passed,
        'pass_rate': round(passed / total, 4),
        'failed': [{'name': n, 'errors': e} for n, e, _ in failed],
    }
    out = ROOT / 'tests' / 'ai_fusion_report.json'
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'报告已保存：{out}')
    return 0 if not failed else 1


if __name__ == '__main__':
    sys.exit(main())
