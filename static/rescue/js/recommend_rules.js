// ============================================================
// 应急推荐场景规则表（备忘录智能推荐 + 清单联动共用）
// ------------------------------------------------------------
// 结构说明：
//   key      : 唯一标识（供前端逻辑引用）
//   icon     : 场景图标
//   title    : 场景显示名（备忘录悬浮窗标题）
//   clTitle  : 生成清单时的清单标题（"加入清单"后存为用户清单）
//   triggers : 触发词，备忘录标题包含任一即命中（模糊匹配）
//   checklist: 建议储备物资清单，每项：
//       name      : 物品名
//       qty       : 数量建议
//       note      : 说明（可选）
//       certified : true=官方认证/国标（绿色标注） / false=网络综合评价（灰色标注）
//       badge     : 认证标注文案（certified=true 时写具体认证，false 写"网络综合评价"）
//       brand     : 品牌参考（"网络综合评价"类可为空，前端显示"—"）
//
// 【提醒】医疗/安全物资只标注"国家认证/国标"，不指定具体品牌；
//         日用品品牌仅供参考，不构成购买推荐。
// ============================================================

const RECOMMEND_SCENES = [
    {
        key: 'earthquake', icon: '🌍', title: '地震应急',
        clTitle: '地震应急储备清单',
        triggers: ['地震', '防震', '抗震', '震后', '地震包'],
        checklist: [
            { name: '瓶装饮用水', qty: '9L/人', note: '每人每天3L，备3天', certified: true, badge: '国标 GB19298', brand: '农夫山泉/怡宝' },
            { name: '压缩干粮/能量棒', qty: '3天量', note: '高热量、易保存', certified: false, badge: '网络综合评价', brand: '士力架/军用口粮' },
            { name: '强光手电筒', qty: '2支', note: '含备用电池', certified: false, badge: '网络综合评价', brand: '' },
            { name: '备用电池', qty: '4节', note: '5号/7号按需', certified: false, badge: '网络综合评价', brand: '' },
            { name: '高频求救哨', qty: '1个', note: '三短声求救', certified: false, badge: '网络综合评价', brand: '' },
            { name: '医用急救包', qty: '1套', note: '纱布、碘伏、创可贴', certified: true, badge: '国家药监局注册', brand: '' },
            { name: '止血带', qty: '1条', note: '大出血时使用', certified: true, badge: '医用级器械', brand: '' },
            { name: '一次性口罩', qty: '10只', note: '防尘防菌', certified: true, badge: '国标 GB2626', brand: '' },
            { name: '消毒凝胶', qty: '1瓶', note: '手部消毒', certified: true, badge: '国标 GB27950', brand: '' },
            { name: '保暖应急毯', qty: '2张', note: '保温/反光求救', certified: false, badge: '网络综合评价', brand: '' },
            { name: '防水打火机/火柴', qty: '1盒', note: '生火取暖', certified: false, badge: '网络综合评价', brand: '' },
            { name: '应急雨衣', qty: '2件', note: '防雨保暖', certified: false, badge: '网络综合评价', brand: '' },
            { name: '家庭紧急联系卡', qty: '1张', note: '写清家人联系方式', certified: false, badge: '网络综合评价', brand: '' }
        ]
    },
    {
        key: 'fire', icon: '🔥', title: '火灾逃生',
        clTitle: '火灾应急储备清单',
        triggers: ['火灾', '火警', '防火', '起火', '灭火', '灭火器'],
        checklist: [
            { name: '家用干粉灭火器', qty: '2具', note: '1kg-2kg，放在厨房/客厅', certified: true, badge: '3C 认证', brand: '' },
            { name: '防烟防毒面罩', qty: '每人1个', note: '火灾第一杀手是烟雾', certified: true, badge: '国标 GB21976', brand: '' },
            { name: '灭火毯', qty: '1张', note: '油锅起火直接盖', certified: true, badge: '3C 认证', brand: '' },
            { name: '逃生安全绳', qty: '1条', note: '3层以下可用', certified: true, badge: '国标 GA494', brand: '' },
            { name: '强光手电筒', qty: '1支', note: '浓烟中照明', certified: false, badge: '网络综合评价', brand: '' },
            { name: '破窗锤', qty: '1个', note: '放车内/卧室', certified: false, badge: '网络综合评价', brand: '' },
            { name: '防火手套', qty: '2副', note: '高温防护', certified: true, badge: '国标 GB28881', brand: '' },
            { name: '应急照明蜡烛', qty: '1包', note: '断电备用', certified: false, badge: '网络综合评价', brand: '' },
            { name: '简易呼吸面罩', qty: '2个', note: '备用', certified: false, badge: '网络综合评价', brand: '' }
        ]
    },
    {
        key: 'drown', icon: '🌊', title: '溺水防护',
        clTitle: '溺水应急储备清单',
        triggers: ['溺水', '游泳', '落水', '水上', '防溺水'],
        checklist: [
            { name: '便携救生圈', qty: '1个', note: '儿童游泳必备', certified: true, badge: '国标 GB4302', brand: '' },
            { name: '浮力救生衣', qty: '每人1件', note: '超过1.5m水域穿戴', certified: true, badge: '国标 GB4303', brand: '' },
            { name: '长条牵引绳', qty: '1条', note: '岸上施救', certified: false, badge: '网络综合评价', brand: '' },
            { name: '防水手电', qty: '1支', note: '夜间水面照明', certified: false, badge: '网络综合评价', brand: '' },
            { name: '医用止血带', qty: '1条', note: '划伤止血', certified: true, badge: '医用级器械', brand: '' },
            { name: '碘伏消毒液', qty: '1瓶', note: '伤口消毒', certified: true, badge: '国家药监局注册', brand: '' },
            { name: '一次性纱布', qty: '1包', note: '包扎伤口', certified: true, badge: '医用级', brand: '' },
            { name: '应急保暖毯', qty: '1张', note: '出水后保暖', certified: false, badge: '网络综合评价', brand: '' },
            { name: '防水收纳袋', qty: '2个', note: '手机/证件防水', certified: false, badge: '网络综合评价', brand: '' }
        ]
    },
    {
        key: 'electric', icon: '⚡', title: '触电防护',
        clTitle: '触电应急储备清单',
        triggers: ['触电', '漏电', '电线', '电闸', '电器'],
        checklist: [
            { name: '绝缘防滑手套', qty: '2副', note: '操作电器时佩戴', certified: true, badge: '国标 GB17622', brand: '' },
            { name: '干燥绝缘木棍', qty: '1根', note: '挑开电线用', certified: false, badge: '网络综合评价', brand: '' },
            { name: '验电笔', qty: '1支', note: '操作前确认断电', certified: true, badge: '国标 GB50254', brand: '' },
            { name: '医用急救面罩', qty: '1个', note: '人工呼吸防护', certified: true, badge: '医用级', brand: '' },
            { name: '伤口消毒套装', qty: '1套', note: '电灼伤处理', certified: true, badge: '国家药监局注册', brand: '' },
            { name: '漏电警示贴', qty: '1包', note: '贴在有隐患处', certified: false, badge: '网络综合评价', brand: '' },
            { name: '防触电绝缘脚垫', qty: '1块', note: '配电箱前使用', certified: true, badge: '国标 GB11176', brand: '' },
            { name: '应急断电提示卡', qty: '1张', note: '注明总闸位置', certified: false, badge: '网络综合评价', brand: '' }
        ]
    },
    {
        key: 'typhoon', icon: '🌧️', title: '台风暴雨',
        clTitle: '台风暴雨应急储备清单',
        triggers: ['台风', '暴雨', '洪涝', '洪水', '汛', '积水'],
        checklist: [
            { name: '储备饮用水', qty: '9L/人', note: '水源可能污染', certified: true, badge: '国标 GB19298', brand: '农夫山泉/怡宝' },
            { name: '应急照明+电池', qty: '2套', note: '停电备用', certified: false, badge: '网络综合评价', brand: '' },
            { name: '大容量充电宝', qty: '1个', note: '手机保持有电', certified: false, badge: '网络综合评价', brand: '' },
            { name: '手摇/电池收音机', qty: '1台', note: '接收灾情广播', certified: false, badge: '网络综合评价', brand: '' },
            { name: '雨衣雨靴', qty: '每人1套', note: '涉水必备', certified: false, badge: '网络综合评价', brand: '' },
            { name: '救生衣', qty: '每人1件', note: '低洼地区储备', certified: true, badge: '国标 GB4303', brand: '' },
            { name: '防水密封袋', qty: '3个', note: '重要证件防水', certified: false, badge: '网络综合评价', brand: '' },
            { name: '干粮食品', qty: '3天量', note: '易保存', certified: false, badge: '网络综合评价', brand: '' },
            { name: '尼龙绳', qty: '10米', note: '救援/固定用', certified: false, badge: '网络综合评价', brand: '' }
        ]
    },
    {
        key: 'heatstroke', icon: '🥵', title: '中暑防暑',
        clTitle: '中暑应急储备清单',
        triggers: ['中暑', '热射', '高温', '防暑'],
        checklist: [
            { name: '口服补液盐', qty: '3袋', note: '电解质补充', certified: true, badge: '国家药监局注册', brand: '' },
            { name: '电子体温计', qty: '1支', note: '监测体温', certified: true, badge: '国家药监局注册', brand: '' },
            { name: '降温贴/冰袋', qty: '1盒', note: '物理降温', certified: false, badge: '网络综合评价', brand: '' },
            { name: '十滴水', qty: '1盒', note: '轻度中暑缓解', certified: true, badge: '国药准字', brand: '' },
            { name: '清凉油', qty: '1盒', note: '提神缓解', certified: true, badge: '国药准字', brand: '' },
            { name: '便携风扇/喷雾', qty: '1个', note: '户外降温', certified: false, badge: '网络综合评价', brand: '' },
            { name: '电解质饮料', qty: '2瓶', note: '出汗后补充', certified: false, badge: '网络综合评价', brand: '宝矿力/脉动' }
        ]
    },
    {
        key: 'gas', icon: '💨', title: '燃气煤气安全',
        clTitle: '燃气安全应急储备清单',
        triggers: ['燃气', '煤气', '一氧化碳', '中毒', '漏气', '煤炉'],
        checklist: [
            { name: '燃气泄漏报警器', qty: '1个', note: '装在厨房', certified: true, badge: '3C 认证', brand: '' },
            { name: '一氧化碳报警器', qty: '1个', note: '煤炉/燃气热水器附近', certified: true, badge: '3C 认证', brand: '' },
            { name: '防毒防烟面罩', qty: '每人1个', note: '逃生防护', certified: true, badge: '国标 GB21976', brand: '' },
            { name: '通风换气设备', qty: '按需', note: '保持空气流通', certified: false, badge: '网络综合评价', brand: '' },
            { name: '燃气总阀关闭提示卡', qty: '1张', note: '标注阀门位置', certified: false, badge: '网络综合评价', brand: '' }
        ]
    },
    {
        key: 'elder_fall', icon: '🧓', title: '老人跌倒防护',
        clTitle: '老人居家安全清单',
        triggers: ['老人', '跌倒', '骨折', '骨质疏松', '长辈', '父母'],
        checklist: [
            { name: '家用电子血压计', qty: '1台', note: '每日监测血压', certified: true, badge: '国家药监局注册', brand: '欧姆龙/鱼跃' },
            { name: '防滑地垫', qty: '卫生间/厨房', note: '防止湿滑跌倒', certified: false, badge: '网络综合评价', brand: '' },
            { name: '床旁呼叫铃', qty: '1个', note: '夜间呼救', certified: false, badge: '网络综合评价', brand: '' },
            { name: '助行器/拐杖', qty: '1个', note: '行动不便时使用', certified: true, badge: '国家药监局注册', brand: '' },
            { name: '老人急救包', qty: '1套', note: '常用药+急救用品', certified: true, badge: '国家药监局注册', brand: '' },
            { name: '卫生间扶手', qty: '1-2个', note: '马桶旁安装', certified: false, badge: '网络综合评价', brand: '' },
            { name: '便携血氧仪', qty: '1台', note: '监测血氧', certified: true, badge: '国家药监局注册', brand: '鱼跃/可孚' },
            { name: '家用急救指南卡', qty: '1张', note: '跌倒后不随意搬动', certified: false, badge: '网络综合评价', brand: '' }
        ]
    },
    {
        key: 'child', icon: '👶', title: '儿童安全',
        clTitle: '儿童应急储备清单',
        triggers: ['孩子', '儿童', '海姆立克', '卡住', '气道', '宝宝'],
        checklist: [
            { name: '儿童体温计', qty: '1支', note: '发热监测', certified: true, badge: '国家药监局注册', brand: '' },
            { name: '退热贴', qty: '1盒', note: '物理降温', certified: false, badge: '网络综合评价', brand: '' },
            { name: '儿童专用急救包', qty: '1套', note: '纱布、碘伏棉签', certified: true, badge: '国家药监局注册', brand: '' },
            { name: '海姆立克急救图解卡', qty: '1张', note: '贴在家里显眼处', certified: false, badge: '网络综合评价', brand: '' },
            { name: '儿童安全座椅', qty: '1个', note: '乘车必备', certified: true, badge: '3C 认证', brand: '' },
            { name: '防窒息监护提醒', qty: '1张', note: '小物件收纳提示', certified: false, badge: '网络综合评价', brand: '' }
        ]
    },
    {
        key: 'burn', icon: '🔥', title: '烧烫伤防护',
        clTitle: '烧烫伤应急储备清单',
        triggers: ['烫伤', '烧伤', '烧烫'],
        checklist: [
            { name: '烫伤膏', qty: '1支', note: '轻度烫伤涂抹', certified: true, badge: '国药准字', brand: '' },
            { name: '无菌纱布/敷料', qty: '1包', note: '覆盖创面', certified: true, badge: '医用级', brand: '' },
            { name: '生理盐水', qty: '2瓶', note: '冲洗创面', certified: true, badge: '国家药监局注册', brand: '' },
            { name: '医用冰袋', qty: '1袋', note: '冷敷降温', certified: false, badge: '网络综合评价', brand: '' },
            { name: '清洁手套', qty: '1包', note: '处理创面防护', certified: true, badge: '医用级', brand: '' }
        ]
    }
];

// 按标题模糊匹配场景（包含任一触发词即命中，多场景全部返回）
function matchScenes(text) {
    if (!text) return [];
    return RECOMMEND_SCENES.filter(s => s.triggers.some(t => text.includes(t)));
}
