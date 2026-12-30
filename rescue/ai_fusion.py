# ============================================================
# 多模态融合风险评估（纯逻辑模块，不依赖 Django / YOLO）
# ------------------------------------------------------------
# 输入：
#   visual : YOLO 等视觉模型给出的客观证据（人数、车辆数、置信度）
#   tags   : 用户亲眼确认的现场标签（人机协同确认模态）
#   detail : 用户补充的文字描述（文本模态）
# 输出：
#   风险等级、置信度、判断依据（evidence）、冲突/信息不足提示、可执行建议
#
# 设计目标：
#   1. 把原来散落在 analyze_final 中的规则融合逻辑显式化；
#   2. 让“视觉 + 用户确认 + 文本描述”三种证据都能被追踪和解释；
#   3. 低置信度/信息不足时采取保守策略，避免把“未知”说成“低风险”；
#   4. 纯函数、可单测，不需要启动页面或加载模型就能跑评估用例。
# ============================================================

# 补充描述文本框里的关键词 → 自动补标签
DETAIL_TO_TAGS = [
    ("老人", "elder"), ("孕妇", "pregnant"),
    ("夜间", "night"), ("晚上", "night"), ("凌晨", "night"),
    ("雨天", "rain"), ("下雨", "rain"), ("暴雨", "rain"),
    ("起火", "fire_scene"), ("着火", "fire_scene"), ("冒烟", "fire_scene"),
    ("烧起来", "fire_scene"), ("火灾", "fire_scene"),
    ("撞车", "traffic"), ("车祸", "traffic"), ("翻车", "traffic"), ("被车撞", "traffic"),
    ("溺水", "drowning"), ("落水", "drowning"), ("掉水里", "drowning"), ("河里", "drowning"),
    ("触电", "electric_person"), ("电到了", "electric_person"), ("漏电", "electric_person"),
]

PHONE_NAME = {'120': '急救', '119': '火警', '122': '交警', '110': '报警', '95598': '电力抢修'}

DEFAULT_ENV_KEYWORDS = {
    "时间维度": ["夜间", "晚上", "凌晨", "白天", "正午", "清晨"],
    "环境维度": ["雨天", "暴雨", "高温", "低温", "大风", "雪天", "雾天"],
}


def _uniq(seq):
    out = []
    for x in seq:
        if x not in out:
            out.append(x)
    return out


def normalize_codes(raw_list, tags_def=None):
    """过滤出 tags_def 中真实存在的标签 code（去重、保序）"""
    out, seen = [], set()
    valid = tags_def or {}
    for c in raw_list or []:
        c = str(c or '').strip()
        if valid and c not in valid:
            continue
        if c and c not in seen:
            seen.add(c)
            out.append(c)
    return out


def phone_hint(phone_str):
    """把 '122+120' / '120，95598' 之类整理成可读的拨号提示"""
    parts = []
    for seg in str(phone_str or '').replace('，', ',').replace('+', ',').split(','):
        seg = seg.strip()
        if seg and seg not in parts:
            parts.append(seg)
    if not parts:
        parts = ['120']
    return ' / '.join(f'{p}（{PHONE_NAME[p]}）' if p in PHONE_NAME else p for p in parts)


def _visual_text(person_count, car_count):
    parts = []
    if person_count > 0:
        parts.append(f'约 {person_count} 人')
    if car_count > 0:
        parts.append(f'{car_count} 辆明显车辆')
    return '画面中看到 ' + '、'.join(parts) if parts else '画面中未识别到清晰的人或明显车辆'


def assess_scene(visual, tags, detail, tags_def, generic_do, generic_dont,
                 env_keywords=None):
    """
    多模态证据融合：视觉识别 + 用户确认 + 文字描述 → 风险/置信度/建议
    """
    visual = visual or {}
    detail = (detail or '').strip()
    person_count = int(visual.get('person_count') or 0)
    car_count = int(visual.get('car_count') or 0)

    # ---------- 1. 汇总三路证据 ----------
    user_codes = normalize_codes(tags, tags_def)

    text_hits = []
    text_codes = []
    for kw, tag in DETAIL_TO_TAGS:
        if kw in detail and tag in tags_def and tag not in text_codes:
            text_codes.append(tag)
            text_hits.append((kw, tag))

    # 文字描述自动补充的标签（用户没手动勾的）
    auto_text_codes = [c for c in text_codes if c not in user_codes]
    effective_codes = _uniq(user_codes + auto_text_codes)

    defs = sorted([tags_def[c] for c in effective_codes], key=lambda d: -d['risk'])
    labels = _uniq([d['label'] for d in defs])
    risk = max([d['risk'] for d in defs] or [0])

    clear_defs = [d for d in defs if d['risk'] >= 2]
    aux_defs = [d for d in defs if d['risk'] == 1]

    # ---------- 2. 组装可解释的判断依据 ----------
    evidence = [{
        'source': 'visual',
        'label': '视觉识别（YOLO）',
        'text': _visual_text(person_count, car_count),
        'codes': ['traffic'] if car_count > 0 else [],
    }]

    if user_codes:
        user_labels = _uniq([tags_def[c]['label'] for c in user_codes])
        evidence.append({
            'source': 'user',
            'label': '你亲眼确认',
            'text': '、'.join(user_labels),
            'codes': user_codes,
        })
    else:
        evidence.append({
            'source': 'user',
            'label': '你亲眼确认',
            'text': '未勾选任何现场情况（仅参考 AI 视觉证据与通用安全步骤）',
            'codes': [],
        })

    if text_hits:
        text_labels = _uniq([tags_def[c]['label'] for c in text_codes])
        hit_words = _uniq([kw for kw, _ in text_hits])
        evidence.append({
            'source': 'text',
            'label': '文字描述命中',
            'text': f"提到「{'、'.join(hit_words)}」→ " + '、'.join(text_labels),
            'codes': text_codes,
        })
    elif detail:
        evidence.append({
            'source': 'text',
            'label': '文字描述命中',
            'text': '补充描述未命中已知风险关键词',
            'codes': [],
        })

    source_summary = []
    if person_count > 0 or car_count > 0:
        source_summary.append('视觉识别')
    if user_codes:
        source_summary.append('你亲眼确认')
    if text_codes:
        source_summary.append('文字描述')

    # ---------- 3. 冲突 / 信息不足检测 ----------
    conflicts = []
    need_more_info = False

    if car_count > 0 and 'traffic' not in effective_codes and 'traffic' in tags_def:
        conflicts.append('AI 看到画面里有明显车辆并曾预选「交通事故」，但该标签没有被确认；当前不按交通事故判断，以你确认的现场情况为准。')

    if person_count > 0 and not clear_defs:
        need_more_info = True
        conflicts.append('画面里有人，但还没有确认伤者的具体状态（如倒地、流血、叫不醒等）；不能直接当成低风险。')

    if not effective_codes and person_count == 0 and car_count > 0:
        need_more_info = True

    # 信息不足时的安全保守策略：至少按“待确认”处理，不显示为明确低风险
    if need_more_info and risk < 1:
        risk = 1

    # ---------- 4. 多模态置信度（规则可解释，不做黑箱拟合） ----------
    user_clear = [c for c in user_codes if tags_def[c]['risk'] >= 2]
    text_clear = [c for c in text_codes if tags_def[c]['risk'] >= 2]

    # 跨模态相互印证：
    #   · 用户确认交通事故 + 视觉确实看到明显车辆；
    #   · 用户确认的主线索与文字描述命中同一标签，或文字补充了另一条主线索。
    cross_confirm = False
    cross_reason = ''
    if 'traffic' in user_codes and car_count > 0:
        cross_confirm = True
        cross_reason = '你确认「交通事故」与视觉识别到明显车辆一致'
    elif user_clear and text_clear:
        overlap = [c for c in user_clear if c in text_clear]
        cross_confirm = True
        if overlap:
            names = _uniq([tags_def[c]['label'] for c in overlap])
            cross_reason = f"文字描述与你确认的「{'、'.join(names)}」互相印证"
        else:
            cross_reason = '你的确认与文字描述各自提供了主线索，互相补充'

    all_labels = '、'.join(labels)
    if len(clear_defs) >= 2 or (len(clear_defs) == 1 and len(aux_defs) >= 2) or cross_confirm:
        confidence = 'high'
        if cross_confirm and cross_reason:
            conf_brief = f'{cross_reason}，判断较可靠（{all_labels}）。'
        else:
            conf_brief = f'你勾到「{all_labels}」等多个线索互相印证，判断较可靠。'
    elif len(clear_defs) == 1:
        confidence = 'mid'
        first_label = _uniq([d['label'] for d in clear_defs])[0]
        conf_brief = (f'目前主要靠「{first_label}」这一条线索判断'
                      f'（缺少其他来源佐证），结论照做，同时别漏下面的通用步骤。')
    else:
        confidence = 'low'
        conf_brief = ('目前只有环境/辅助线索，还不足以锁定具体险情——'
                      '已按通用步骤保守处理；也可回上一步补选你亲眼看到的细节。')
        if need_more_info:
            conf_brief += ' 画面里有人但伤者状态尚未确认。'

    # ---------- 5. 判断文案 ----------
    if labels:
        headline = f"现场识别到 {person_count} 名人员，画面更像：{'、'.join(labels)}。"
        headline += "（照片不一定能拍准，请按你亲眼所见核对，不对就回上一步改选。）"
    else:
        headline = f"现场识别到 {person_count} 名人员，画面情况还不够明确。"
        headline += "先按下面的通用步骤做，一个都不会错；你也可以回上一步补选你看到的细节。"

    if risk >= 3:
        risk_text = "⚠️ 高风险：可能危及生命或引发二次伤害，请立刻报警并守住现场安全区，别自己上手施救。"
    elif risk == 2:
        risk_text = "⚠️ 中高风险：需要尽快处理，先按下面步骤做，同时拨打 120 咨询专业指导。"
    elif need_more_info:
        risk_text = ("⚠️ 信息不足：画面里有人，但还没有确认伤者状态。请不要当成没事，"
                     "先保持安全距离、拨打 120 咨询，或回上一步补选你亲眼看到的细节。")
    else:
        risk_text = "✅ 低风险或尚不明确：先稳住现场，按通用步骤做即可。"

    # ---------- 6. 该做 / 别做 ----------
    dos = _uniq([x for d in defs for x in d['do']])
    donts = _uniq([x for d in defs for x in d['dont']])
    if need_more_info:
        dos = _uniq(["画面里有人但伤情不明：先保持安全距离，大声询问并拨打 120 咨询"] + dos)
    if not dos:
        dos = list(generic_do or [])
    if not donts:
        donts = list(generic_dont or [])
    dos, donts = dos[:9], donts[:9]

    # ---------- 7. 报警电话 ----------
    phone = ''
    for d in defs:
        if d.get('phone'):
            phone = phone_hint(d['phone'])
            break
    if not phone:
        phone = phone_hint('120')

    # ---------- 8. 自愿跳卡 ----------
    links, seen_links = [], set()
    for d in defs:
        for lk in d.get('links', []):
            k = (lk.get('type'), lk.get('key'))
            if k not in seen_links:
                seen_links.add(k)
                links.append(lk)
    links = links[:4]

    # ---------- 9. 环境/细节备注 ----------
    ek = env_keywords or DEFAULT_ENV_KEYWORDS
    env_list = [kw for kws in ek.values() for kw in kws if kw in detail]
    env_note = '、'.join(env_list)

    # ---------- 10. 判断推理说明（用于结果页“判断依据”和论文） ----------
    rationale = []
    if defs:
        top_labels = '、'.join(_uniq([d['label'] for d in defs[:3]]))
        rationale.append(f"风险等级 = 当前所有有效线索中的最高风险（{risk} 级），主要涉及：{top_labels}。")
    else:
        rationale.append('没有命中具体风险标签，按通用安全步骤保守处理。')
    if cross_confirm and cross_reason:
        rationale.append(f'置信度上调原因：{cross_reason}。')
    elif len(clear_defs) == 1:
        rationale.append('只有单一主线索，缺少第二来源印证，置信度保持中等。')
    elif not clear_defs:
        rationale.append('缺少能锁定险情的主线索，置信度置为低并按保守方式处理。')
    if need_more_info:
        rationale.append('存在信息不足：画面/现场有人但伤者状态未确认，已提高安全基线并给出补充确认提示。')

    return {
        'headline': headline,
        'risk': risk,
        'risk_text': risk_text,
        'confidence': confidence,
        'conf_brief': conf_brief,
        'phone': phone,
        'dos': dos,
        'donts': donts,
        'links': links,
        'env_note': env_note,
        'detail': detail,
        'evidence': evidence,
        'conflict': conflicts,
        'rationale': rationale,
        'need_more_info': need_more_info,
        'source_summary': source_summary,
        'visual_summary': {
            'person_count': person_count,
            'car_count': car_count,
            'person_conf': visual.get('person_conf'),
            'car_conf': visual.get('car_conf'),
            'provider': visual.get('provider', 'yolo'),
        },
    }
