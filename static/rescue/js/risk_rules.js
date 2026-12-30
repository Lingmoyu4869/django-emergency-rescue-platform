// ============================================
// 应急档案 → 风险识别 → 风险卡片 + 急救器械清单
// 根据档案里的慢性病史 / 过敏史 / 年龄等文本关键词，
// 自动识别风险，生成"风险卡片"，并推荐相关紧急医疗救助器械。
//
// ⚠️ 本规则库仅作家庭应急备灾提示，不构成医学诊断。
//    涉及具体用药、医疗器械请以医生医嘱为准。
// ============================================

// 规则结构：
//   key      : 唯一标识
//   keywords : 在 慢性病史/过敏史/日常用药 文本中匹配的关键词（命中任一即触发）
//   matchAge : 可选，年龄条件（如 {min:60}）
//   risk     : 风险卡片内容（title/level/icon/subtitle/firstAction/tips/donts/callInfo）
//   items    : 关联的紧急医疗救助器械清单（生成待办清单用）
//              { name, qty, note, badge, brand, certified }
const RISK_RULES = [
    {
        key: 'stroke',
        keywords: ['脑溢血', '脑出血', '脑卒中', '中风', '脑血管', '脑梗', '脑血栓', '偏瘫'],
        risk: {
            icon: '🧠',
            title: '脑溢血 / 脑卒中风险',
            level: '高',
            subtitle: '发病急、黄金抢救时间短（4.5小时内溶栓），需提前备好转运与监测设备',
            firstAction: '发现口角歪斜、单侧肢体无力、言语不清、剧烈头痛中的任一项，立即拨打 120',
            tips: [
                '高血压、动脉硬化是主要诱因，务必规律服药、每日监测血压',
                '发病 4.5 小时内是溶栓黄金时间，切勿观望拖延',
                '患者意识不清或呕吐时：平卧、头偏向一侧，防呕吐物误吸',
                '搬动患者尽量平稳，避免二次伤害'
            ],
            donts: [
                '不要摇晃、拍打患者',
                '不要喂水喂药（吞咽可能呛咳窒息）',
                '不要用冷水浇头、掐人中',
                '不要自行驾车送医（路上无急救条件，应叫 120）'
            ],
            callInfo: '拨打 120 时报告：{{address}}；患者{{age}}，疑似脑卒中，需平卧转运；联系人 {{contact}}（{{contactPhone}}）',
            items: [
                { name: '便携急救包', qty: '1套', note: '纱布、绷带、碘伏棉签、手电、剪刀等', badge: '家庭常备', certified: false },
                { name: '电子血压计', qty: '1台', note: '每日监测血压，识别异常波动', badge: '必备', certified: false },
                { name: '折叠轮椅', qty: '1台', note: '发病后转运不便患者', badge: '建议', certified: false },
                { name: '急救联系卡', qty: '1张', note: '写明病史、用药、紧急联系人，随身携带', badge: '必备', certified: false },
                { name: '体温计', qty: '1支', note: '监测体温变化', badge: '家庭常备', certified: false }
            ]
        }
    },
    {
        key: 'cardiac',
        keywords: ['心脏病', '冠心病', '心梗', '心肌梗死', '心力衰竭', '心衰', '心律失常', '起搏器', '心脏支架'],
        risk: {
            icon: '❤️',
            title: '心脏病突发风险',
            level: '高',
            subtitle: '心梗可能随时发作，家中应常备急救设备与药物',
            firstAction: '胸痛胸闷持续 5 分钟以上立即拨打 120，让患者静卧，停止一切活动',
            tips: [
                '心梗黄金救治时间同样以分钟计，切勿自己驾车送医',
                '舌下含服硝酸甘油/速效救心丸需遵医嘱，血压过低者慎用',
                '家人应学会 AED 使用与心肺复苏（CPR）',
                '起搏器/支架患者随身携带医疗说明卡'
            ],
            donts: [
                '不要搀扶患者走动（增加心脏负担）',
                '不要拍打后背、用力咳嗽',
                '不要随意喂药（除非明确医嘱）',
                '不要等"忍一忍"——胸痛必须处理'
            ],
            callInfo: '拨打 120 时报告：{{address}}；患者{{age}}，疑似心梗，已让其静卧；联系人 {{contact}}（{{contactPhone}}）',
            items: [
                { name: 'AED 自动体外除颤仪', qty: '1台', note: '家有心梗/冠心病史强烈建议配置', badge: '建议', certified: true, brand: '国标认证型号' },
                { name: '便携急救包', qty: '1套', note: '纱布、绷带、一次性手套等', badge: '家庭常备', certified: false },
                { name: '氧气袋', qty: '1个', note: '缓解胸闷气短（遵医嘱使用）', badge: '遵医嘱', certified: false },
                { name: '折叠轮椅', qty: '1台', note: '急性发作后转运', badge: '建议', certified: false },
                { name: '急救联系卡', qty: '1张', note: '写明病史、支架/起搏器情况、用药', badge: '必备', certified: false }
            ]
        }
    },
    {
        key: 'hypertension',
        keywords: ['高血压', '血压高'],
        risk: {
            icon: '🩸',
            title: '高血压风险',
            level: '中',
            subtitle: '高血压是脑溢血、心梗的重要诱因，需日常监测、规律服药',
            firstAction: '血压异常升高（≥180/110）伴头晕、剧烈头痛、呕吐时，立即拨打 120',
            tips: [
                '每日固定时间测量血压并记录，识别异常波动',
                '降压药不可自行停用或减量',
                '晨起血压高峰时段动作放慢，防体位性低血压跌倒'
            ],
            donts: [
                '不要血压一高就自行加量服药（遵医嘱）',
                '不要情绪激动、用力排便',
                '不要骤起骤立'
            ],
            callInfo: '拨打 120 时报告：{{address}}；患者{{age}}，高血压突发头晕/剧烈头痛；联系人 {{contact}}（{{contactPhone}}）',
            items: [
                { name: '电子血压计', qty: '1台', note: '每日监测血压', badge: '必备', certified: false },
                { name: '便携急救包', qty: '1套', note: '家庭应急基础配置', badge: '家庭常备', certified: false },
                { name: '急救联系卡', qty: '1张', note: '写明高血压史与用药', badge: '必备', certified: false }
            ]
        }
    },
    {
        key: 'diabetes',
        keywords: ['糖尿病', '血糖', '低血糖'],
        risk: {
            icon: '🍬',
            title: '糖尿病 / 低血糖风险',
            level: '中',
            subtitle: '低血糖发作可致昏迷，需随身备糖并教会家人识别',
            firstAction: '出现心慌、出冷汗、手抖、意识模糊等低血糖症状，立即进食糖块/果汁',
            tips: [
                '低血糖识别口诀：心慌、出汗、手抖、饥饿、面色苍白',
                '昏迷时切勿强行喂糖（会呛咳窒息），立即拨打 120',
                '定期监测血糖，规律用药与进餐'
            ],
            donts: [
                '昏迷时不要喂食喂水',
                '不要用"忍一忍"应对低血糖',
                '不要随意增减降糖药（遵医嘱）'
            ],
            callInfo: '拨打 120 时报告：{{address}}；患者{{age}}，糖尿病患者疑似低血糖/血糖异常；联系人 {{contact}}（{{contactPhone}}）',
            items: [
                { name: '血糖仪 + 试纸', qty: '1套', note: '定期监测血糖', badge: '必备', certified: false },
                { name: '糖果 / 葡萄糖片', qty: '若干', note: '低血糖急救，随身携带', badge: '必备', certified: false },
                { name: '便携急救包', qty: '1套', note: '家庭应急基础配置', badge: '家庭常备', certified: false },
                { name: '急救联系卡', qty: '1张', note: '写明"糖尿病，低血糖时需补糖"', badge: '必备', certified: false }
            ]
        }
    },
    {
        key: 'respiratory',
        keywords: ['哮喘', '慢阻肺', '肺气肿', '慢性支气管炎', '呼吸衰竭', '肺心病', '肺纤维化'],
        risk: {
            icon: '🫁',
            title: '呼吸系统急症风险',
            level: '高',
            subtitle: '哮喘/慢阻肺急性发作可迅速加重，家中需备急救药物与制氧设备',
            firstAction: '突然喘息加重、说话断续、口唇发紫时立即拨打 120，协助吸入急救喷雾',
            tips: [
                '吸入器/雾化器需随时放在固定位置并检查余量',
                '家庭制氧机使用遵医嘱，浓度与时长不可随意',
                '避免冷空气、烟尘、花粉等诱发因素'
            ],
            donts: [
                '不要把哮喘发作当普通咳嗽拖延',
                '不要随意加量吸入药物（遵医嘱）',
                '不要给患者盖厚被限制胸廓活动'
            ],
            callInfo: '拨打 120 时报告：{{address}}；患者{{age}}，呼吸系统急性发作，喘息加重；联系人 {{contact}}（{{contactPhone}}）',
            items: [
                { name: '制氧机', qty: '1台', note: '慢阻肺/肺纤维化遵医嘱配置', badge: '遵医嘱', certified: false },
                { name: '急救吸入器 / 雾化器', qty: '1套', note: '按医嘱常备并检查余量', badge: '遵医嘱', certified: false },
                { name: '便携急救包', qty: '1套', note: '家庭应急基础配置', badge: '家庭常备', certified: false },
                { name: '急救联系卡', qty: '1张', note: '写明哮喘/呼吸病史与用药', badge: '必备', certified: false }
            ]
        }
    },
    {
        key: 'epilepsy',
        keywords: ['癫痫', '抽搐', '羊癫疯'],
        risk: {
            icon: '⚡',
            title: '癫痫发作风险',
            level: '中',
            subtitle: '发作时保护头部防撞伤，记录发作时长，超 5 分钟须就医',
            firstAction: '让患者侧卧、清理周围尖锐物品，保护头部，勿强行按压',
            tips: [
                '发作通常 1~3 分钟自行停止，记录发作开始时间',
                '持续超过 5 分钟或连续发作，立即拨打 120',
                '发作结束后保持侧卧休息，观察意识恢复情况'
            ],
            donts: [
                '不要往嘴里塞任何东西（毛巾/筷子等）',
                '不要强行按压肢体（会造成骨折）',
                '不要掐人中、泼冷水'
            ],
            callInfo: '拨打 120 时报告：{{address}}；患者{{age}}，癫痫持续发作超5分钟；联系人 {{contact}}（{{contactPhone}}）',
            items: [
                { name: '软垫 / 枕头', qty: '2个', note: '发作时保护头部防撞伤', badge: '家庭常备', certified: false },
                { name: '便携急救包', qty: '1套', note: '家庭应急基础配置', badge: '家庭常备', certified: false },
                { name: '发作记录卡', qty: '1张', note: '记录发作时间与时长，就医时提供', badge: '建议', certified: false }
            ]
        }
    },
    {
        key: 'fall',
        keywords: ['骨质疏松', '骨折', '帕金森', '行动不便', '腿脚不便', '腰椎', '髋关节'],
        matchAge: { min: 60 },
        risk: {
            icon: '🦴',
            title: '跌倒 / 骨折风险',
            level: '中',
            subtitle: '老人骨质脆弱，一次跌倒可能骨折卧床，需防跌倒 + 备转运工具',
            firstAction: '跌倒后先别急着扶起，询问疼痛部位，怀疑骨折时保持原状并拨打 120',
            tips: [
                '卧室、卫生间加装扶手与防滑垫，夜间留小夜灯',
                '雨雪天尽量不外出，外出使用拐杖/助行器',
                '补钙与维生素 D 遵医嘱，定期复查骨密度',
                '怀疑髋部/脊柱骨折时，切勿随意搬动'
            ],
            donts: [
                '跌倒后不要立即强行扶起（加重骨折错位）',
                '不要揉搓肿胀部位',
                '不要用热敷处理新发肿胀（先冷敷）'
            ],
            callInfo: '拨打 120 时报告：{{address}}；老人{{age}}跌倒，疑似骨折，保持原位等待救援；联系人 {{contact}}（{{contactPhone}}）',
            items: [
                { name: '防滑拐杖 / 助行器', qty: '1套', note: '外出与室内行走支撑', badge: '建议', certified: false },
                { name: '折叠轮椅', qty: '1台', note: '骨折后转运', badge: '建议', certified: false },
                { name: '床边护栏 / 扶手', qty: '1套', note: '卧室、卫生间防跌倒', badge: '建议', certified: false },
                { name: '便携急救包', qty: '1套', note: '含夹板、绷带等', badge: '家庭常备', certified: false },
                { name: '急救联系卡', qty: '1张', note: '随身携带', badge: '必备', certified: false }
            ]
        }
    },
    {
        key: 'dementia',
        keywords: ['阿尔茨海默', '老年痴呆', '认知障碍', '记忆力减退', '健忘', '走失'],
        risk: {
            icon: '🧩',
            title: '认知障碍 / 走失风险',
            level: '中',
            subtitle: '患者可能独自外出走失，需定位设备 + 身份信息卡',
            firstAction: '发现走失立即报警（不等待24小时），同时联系亲友协助寻找',
            tips: [
                '为患者佩戴定位手环/定位器，定期检查电量',
                '随身衣物缝制/佩戴身份信息卡（姓名、住址、紧急电话）',
                '与社区、物业登记患者信息，便于联动寻人',
                '贵重药物、刀具等锁放，防止误服误伤'
            ],
            donts: [
                '不要斥责患者的反复询问与焦虑',
                '不要完全限制其活动（可陪同外出）',
                '不要相信"走失要等24小时"（可立即报警）'
            ],
            callInfo: '报警/求助时报告：{{address}}；老人{{age}}认知障碍，疑似走失；联系人 {{contact}}（{{contactPhone}}）',
            items: [
                { name: '防走失定位器 / 定位手环', qty: '1个', note: '实时定位，防走失', badge: '建议', certified: false },
                { name: '身份信息卡', qty: '1张', note: '姓名、住址、紧急电话，随身佩戴', badge: '必备', certified: false },
                { name: '急救联系卡', qty: '1张', note: '病史与用药信息', badge: '必备', certified: false }
            ]
        }
    },
    {
        key: 'allergy',
        keywords: ['过敏', '青霉素', '海鲜过敏', '药物过敏'],
        risk: {
            icon: '🚫',
            title: '严重过敏风险',
            level: '中',
            subtitle: '严重过敏（过敏性休克）可在数分钟内危及生命',
            firstAction: '出现呼吸困难、喉头水肿、血压骤降时立即拨打 120，肾上腺素笔遵医嘱使用',
            tips: [
                '急救人员与医生处都需明确告知过敏原（药物/食物）',
                '过敏史要写进急救联系卡，随身携带',
                '有严重过敏史者，遵医嘱配备肾上腺素笔并教会家人'
            ],
            donts: [
                '不要隐瞒过敏史（急救用药可能含过敏成分）',
                '过敏发作时不要自行服用无关药物',
                '不要等皮疹消退就认为没事（可能休克）'
            ],
            callInfo: '拨打 120 时报告：{{address}}；患者{{age}}疑似严重过敏，过敏原：{{allergies}}；联系人 {{contact}}（{{contactPhone}}）',
            items: [
                { name: '抗过敏药', qty: '1盒', note: '遵医嘱常备（如西替利嗪等）', badge: '遵医嘱', certified: false },
                { name: '过敏警示卡', qty: '1张', note: '写明过敏原，急救时出示给医生', badge: '必备', certified: false },
                { name: '便携急救包', qty: '1套', note: '家庭应急基础配置', badge: '家庭常备', certified: false }
            ]
        }
    }
];

// 根据档案（慢性病史/过敏史/日常用药/年龄）匹配风险
// p: { diseases, allergies, medication, age }
// 返回: [{ rule, matched }]
function matchProfileRisks(p) {
    if (!p) return [];
    const text = [p.diseases, p.allergies, p.medication].join(' ');
    if (!text.trim()) return [];
    const hits = [];
    RISK_RULES.forEach(r => {
        // 关键词匹配
        let matched = r.keywords.find(k => text.includes(k));
        // 年龄条件（如老人跌倒风险）：年龄满足但文本未命中时不触发，避免误报
        if (!matched && r.matchAge) return;
        if (!matched) return;
        // 若规则有年龄上限要求可扩展（当前 matchAge 仅用于标记分类，不单独触发）
        hits.push({ rule: r, matched: matched });
    });
    return hits;
}

// 合并多个风险的器械清单（按名称去重）
function mergeRiskItems(hits) {
    const seen = new Set();
    const items = [];
    hits.forEach(h => {
        (h.rule.risk.items || []).forEach(it => {
            const key = it.name;
            if (seen.has(key)) return;
            seen.add(key);
            items.push({
                name: it.name, qty: it.qty || '', note: it.note || '',
                certified: !!it.certified, badge: it.badge || '网络综合评价', brand: it.brand || ''
            });
        });
    });
    return items;
}

// 把风险规则转成"引导卡片"结构（rescueCards.js 播放器可直接播放）。
// 官方模板：先用规则库已有内容（第一件事/注意事项/禁忌/器械）填充，
// 详细步骤 steps 位置空出来（显示"待补充"），供后续人工完善。
function buildRiskCardData(rule) {
    const r = rule.risk;
    const tips = r.tips || [];
    const steps = tips.map(t => ({ title: t, desc: '', detail: null }));
    steps.push({
        title: '📝 更多详细步骤待补充',
        desc: '当前为官方模板骨架，可后续编辑完善（如搬运、给药、居家监测等细节）。',
        detail: null
    });
    return {
        id: 'risk_' + rule.key,
        group: 'rescue',
        icon: r.icon,
        title: r.title,
        subtitle: r.subtitle,
        firstAction: r.firstAction,
        callInfo: r.callInfo || '',
        tips: tips,
        donts: r.donts || [],
        stopSignal: ['患者情况稳定 / 专业急救人员接手', '遵医嘱前往医院进一步检查'],
        riskLevel: r.level,
        items: r.items || [],
        steps: steps,
        placeholder: true,
        source: '官方模板骨架（详细步骤待补充）'
    };
}

// 解析 card_data JSON（失败返回 null）
function parseCardData(raw) {
    if (!raw) return null;
    try {
        const d = JSON.parse(raw);
        return (d && typeof d === 'object') ? d : null;
    } catch (e) {
        return null;
    }
}
