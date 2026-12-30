// ============================================================
// official_catalog.js —— 官方内容库（通用/随身 + 场景包，按单元勾选下载到账户）
// 单源目录：本文件既是内容清单，也是跨页面（紧急引导主页 / 知识库）统一入口。
// 关键约定：
//   · 单元唯一键 uid；下载时后端写入「📦 官方内容」模块，
//     CustomFolder.template_key = "off:<uid>" 用于去重与定位内容
//   · 内容本身仍以既有单源为准：
//       guide  → folderContents.js 的 folderConfig.guides
//       folder → folderContents.js 主题图鉴（按 id 全库查找）
//       card   → rescueCards.js 的 RESCUE_CARDS（交互引导卡）
//     因此某单元将来"补上内容/升级版本"时，只改数据源即可，已下载用户自动看到最新版。
//
// 【新增内容归位 · 全站单源映射】
//   内容本体（只写一份）：
//     操作技能/长文手册 → folderContents.js folderConfig.guides
//     识别类图鉴        → folderContents.js folderConfig.<主题key>
//     分步引导卡        → rescueCards.js RESCUE_CARDS
//   本文件只登记「目录索引」，不写内容正文：
//     UNITS  : 每个可下载单元 { uid, name, scenes, status, ref:{kind,id} }
//              status=ready 必须有 ref 指向上面某个单源 id；暂无内容才用 pending
//     PACKS  : 场景包 { id, name, items:[uid...] }，items 里的 uid 须在 UNITS 注册
//     CATS   : 分类（与 UNITS.scenes 对应）
//   知识库「官方场景包」卡片文案 → knowledge.js KB_PACKS
//   新增/改动后务必跑：python manage.py check_content
//     （自动核对 ref 断链、ready 缺绑定、pending 却有现成内容、新内容归位提示；
//      再跑 python manage.py build_rag_index 同步 AI 问答语料）
// ============================================================

(function () {
    'use strict';
    if (window.OfficialCatalog) return;

    // ---------- 小工具 ----------
    function ocEsc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function ocLoggedIn() {
        const u = document.body && document.body.getAttribute('data-username');
        return !!(u && u !== 'None' && u !== '');
    }

    function $(id) { return document.getElementById(id); }

    // ---------- 分类与场景包 ----------
    const CATS = [
        ['common', '🧰 随身通用'],
        ['forest', '🌲 山林户外'],
        ['sea', '🏖️ 海边玩水'],
        ['city', '🏙️ 城市与家庭'],
        ['winter', '🧊 冬季防寒'],
        ['car', '🚗 自驾出行'],
    ];
    const CAT_LABEL = {};
    CATS.forEach(c => { CAT_LABEL[c[0]] = c[1]; });

    // 场景包 = 一份“本环境该装的特有内容”清单（items 顺序即包内展示顺序）。
    // 通用基础款（心肺复苏/海姆立克/止血包扎/骨折固定/昏迷/卒中/触电/烧烫伤/火灾逃生/灭火器/溺水基础等）
    // 一律只放在「🧰 通用随身包」(base) 与分类浏览的「随身通用」里，场景包不再重复收录。
    // 条目 uid 均已注册在下方 UNITS；尚未完成的以「🛠 编制中」占位展示，
    // 后续“填内容”＝在数据源把对应内容做好并把该 UNITS 单元 status 改为 ready 即可。
    // items:null（base）=自动包含全部「随身通用」单元。
    const PACKS = [
        { id: 'base', name: '通用随身包', icon: '🧰',
          desc: '基础款全在这：心肺复苏、海姆立克、止血包扎、骨折固定、昏迷分辨、卒中、触电、烧烫伤、火灾逃生、灭火器、溺水急救', items: null },
        { id: 'forest', name: '山林户外包', icon: '🌲',
          desc: '只装山林特有的：迷路求生、毒蛇咬伤、失温冻伤、可食用植物与危险动物图鉴、野外饮水净化',
          items: ['plants', 'animals', 'forest_lost', 'snake', 'hypothermia', 'wild_water'] },
        { id: 'sea', name: '海边玩水包', icon: '🏖️',
          desc: '只装海边特有的：离岸流、水母蜇伤、礁石割伤、中暑（溺水基础款在随身包）',
          items: ['floating', 'riptide', 'jellyfish', 'sunstroke', 'reef_wound'] },
        { id: 'city', name: '城市与家庭包', icon: '🏙️',
          desc: '只装城市/家里特有的：地震避险、燃气中毒、电梯困人、城市内涝',
          items: ['quake', 'inner_flood', 'co', 'elevator'] },
        { id: 'winter', name: '冬季防寒包', icon: '🧊',
          desc: '只装冬季特有的：失温冻伤、冰雪防滑跌倒、冰面落水、暴风雪被困',
          items: ['hypothermia', 'winter_fall', 'ice_fall', 'storm_shelter'] },
        { id: 'car', name: '自驾出行包', icon: '🚗',
          desc: '只装自驾特有的：爆胎落水破窗逃生、车辆起火、车内高温、车载破窗工具',
          items: ['tools', 'car_escape', 'car_fire', 'summer_car'] },
    ];

    // ---------- 官方内容目录 ----------
    // common: true=随身通用（单独分区，且自动进入各场景包快捷勾选）
    // scenes: 归属场景（森林/海边/城市/冬季/自驾）
    // status: ready=已收录(可直接查看) / pending=编制中(先占位，后续自动补内容)
    // ref:    内容定位 {kind:'guide'|'folder'|'card', id}
    // seeAlso: 编制中单元的相关已收录单元（占位页提供跳转）
    const UNITS = [
        // -------- 通用 / 随身（人人必会） --------
        { uid: 'cpr', name: '心肺复苏 CPR 与 AED', icon: '❤️', common: true, scenes: [], status: 'ready', ver: 1,
          desc: '成人/儿童心肺复苏、人工呼吸与 AED 使用，全步骤图解',
          ref: { kind: 'guide', id: 'cpr_aed' } },
        { uid: 'heimlich', name: '窒息噎住 · 海姆立克急救法', icon: '🫁', common: true, scenes: [], status: 'ready', ver: 1,
          desc: '成人/儿童气道异物梗阻的立即可做动作（含婴儿拍背）',
          ref: { kind: 'guide', id: 'heimlich' } },
        { uid: 'bleed', name: '伤口止血与绷带包扎', icon: '🩸', common: true, scenes: [], status: 'ready', ver: 1,
          desc: '不同出血部位的按压止血、加压包扎与绷带固定',
          ref: { kind: 'guide', id: 'bleeding' } },
        { uid: 'fracture', name: '骨折判断与临时固定', icon: '🦴', common: true, scenes: [], status: 'ready', ver: 1,
          desc: '四肢骨折的分辨、夹板固定与搬抬禁忌',
          ref: { kind: 'guide', id: 'fracture' } },
        { uid: 'coma', name: '昏迷/突然倒地类型分辨', icon: '😵', common: true, scenes: [], status: 'ready', ver: 1,
          desc: '7 类昏迷原因（卒中/低血糖/中毒 CO 等）逐条比对后对症处理',
          ref: { kind: 'guide', id: 'coma' } },
        { uid: 'stroke', name: '脑卒中 FAST 识别急救', icon: '🧠', common: true, scenes: [], status: 'ready', ver: 1,
          desc: '面部/手臂/言语三查 + 立即就医，识别黄金时间',
          ref: { kind: 'guide', id: 'stroke_fast' } },
        { uid: 'electric', name: '触电急救', icon: '⚡', common: true, scenes: [], status: 'ready', ver: 1,
          desc: '低压/高压触电脱离、跨步电压跳跃脱险与电击伤处理',
          ref: { kind: 'card', id: 'electric' } },
        { uid: 'burn', name: '烧烫伤处理', icon: '🔥', common: true, scenes: [], status: 'ready', ver: 1,
          desc: '冲脱盖送四步，化学烫伤与粘连衣物处理',
          ref: { kind: 'card', id: 'burn' } },
        { uid: 'fire', name: '家庭/场所火灾逃生', icon: '🧯', common: true, scenes: ['city'], status: 'ready', ver: 1,
          desc: '小火扑灭判断、低姿逃生、被困自救与高层原则',
          ref: { kind: 'card', id: 'fire' } },
        { uid: 'extinguisher', name: '灭火器使用图解', icon: '🧯', common: true, scenes: ['city', 'car'], status: 'ready', ver: 1,
          desc: '干粉灭火器提·拔·握·压四步图解与安全距离',
          ref: { kind: 'folder', id: 'extinguisher' } },

        // -------- 山林户外 --------
        { uid: 'plants', name: '山林可食用植物图鉴', icon: '🌿', common: false, scenes: ['forest'], status: 'ready', ver: 1,
          desc: '竹笋、桑葚、野葱等 12 种安全易认的野外应急食物',
          ref: { kind: 'folder', id: 'plants' } },
        { uid: 'animals', name: '危险动物与虫蛇图鉴', icon: '🐍', common: false, scenes: ['forest'], status: 'ready', ver: 1,
          desc: '毒蛇、毒虫识别与咬伤后自救要点',
          ref: { kind: 'folder', id: 'animals' } },
        { uid: 'forest_lost', name: '山林迷路求生', icon: '🧭', common: false, scenes: ['forest'], status: 'ready', ver: 1,
          desc: '停下、辨向、发信号、找水源与等待救援',
          ref: { kind: 'guide', id: 'forest_lost' } },
        { uid: 'snake', name: '毒蛇咬伤急救步骤', icon: '🐍', common: false, scenes: ['forest'], status: 'ready', ver: 1,
          desc: '按毒蛇处理、制动少动、不吸不切不捆，尽快送医',
          ref: { kind: 'card', id: 'snakebite' } },
        { uid: 'hypothermia', name: '失温与冻伤分级处理', icon: '🧊', common: false, scenes: ['forest', 'winter'], status: 'ready', ver: 1,
          desc: '失温与冻伤的识别、保暖复温与禁忌',
          ref: { kind: 'guide', id: 'hypothermia' } },
        { uid: 'wild_water', name: '野外取水与饮水净化', icon: '💧', common: false, scenes: ['forest'], status: 'ready', ver: 1,
          desc: '找水源、煮沸/过滤/净水片用法，避免喝生水致泻',
          ref: { kind: 'guide', id: 'wild_water' } },

        // -------- 海边玩水 --------
        { uid: 'drowning', name: '溺水急救（含水中自救）', icon: '🌊', common: true, scenes: ['sea'], status: 'ready', ver: 1,
          desc: '水中自救与岸上急救全流程，交互引导卡',
          ref: { kind: 'card', id: 'drowning' } },
        { uid: 'floating', name: '仰漂/漂浮自救技巧', icon: '🛟', common: false, scenes: ['sea'], status: 'ready', ver: 1,
          desc: '最省力的水面生存姿势，保存体力等待救援',
          ref: { kind: 'guide', id: 'floating' } },
        { uid: 'riptide', name: '离岸流识别与自救', icon: '🌪️', common: false, scenes: ['sea'], status: 'ready', ver: 1,
          desc: '离岸流特征识别与横向游出/漂浮待援',
          ref: { kind: 'guide', id: 'riptide' } },
        { uid: 'jellyfish', name: '水母蜇伤处理', icon: '🪼', common: false, scenes: ['sea'], status: 'ready', ver: 1,
          desc: '离水去触手、热水止痛与严重过敏就医判断',
          ref: { kind: 'guide', id: 'jellyfish' } },
        { uid: 'sunstroke', name: '中暑与热射病处理', icon: '☀️', common: false, scenes: ['sea', 'city'], status: 'ready', ver: 1,
          desc: '先判断意识、降温补水与热射病送医红线',
          ref: { kind: 'card', id: 'heatstroke' } },
        { uid: 'reef_wound', name: '礁石/贝壳割伤与海洋伤口感染', icon: '🪸', common: false, scenes: ['sea'], status: 'ready', ver: 1,
          desc: '海中异物割伤冲洗止血，破伤风与海洋细菌感染就医判断',
          ref: { kind: 'guide', id: 'reef_wound' } },

        // -------- 城市与家庭 --------
        { uid: 'quake', name: '地震自救', icon: '🌍', common: false, scenes: ['city'], status: 'ready', ver: 1,
          desc: '室内/户外/车里不同位置避险与震后撤离',
          ref: { kind: 'card', id: 'earthquake' } },
        { uid: 'inner_flood', name: '城市内涝避险', icon: '🌧️', common: false, scenes: ['city'], status: 'ready', ver: 1,
          desc: '积水步行/驾车避险、车内脱困与触电漏电防范',
          ref: { kind: 'guide', id: 'inner_flood' } },
        { uid: 'co', name: '燃气/一氧化碳中毒', icon: '🫨', common: false, scenes: ['city'], status: 'ready', ver: 1,
          desc: '先保自己安全、禁火花、开窗通风与低姿转移',
          ref: { kind: 'card', id: 'gas_poison' } },
        { uid: 'elevator', name: '电梯困人处置', icon: '🛗', common: false, scenes: ['city'], status: 'ready', ver: 1,
          desc: '保持冷静、按铃求助与防止强行扒门',
          ref: { kind: 'guide', id: 'elevator' } },

        // -------- 冬季防寒 --------
        { uid: 'winter_fall', name: '冰雪天防滑与跌倒判断', icon: '⛄', common: false, scenes: ['winter'], status: 'ready', ver: 1,
          desc: '企鹅步防滑、摔倒保护与跌倒后伤情判断',
          ref: { kind: 'guide', id: 'winter_fall' } },
        { uid: 'ice_fall', name: '冰面落水自救与救援', icon: '⛸️', common: false, scenes: ['winter'], status: 'ready', ver: 1,
          desc: '冰裂落水瞬间自救、他人冰面救援姿势与失温防护',
          ref: { kind: 'guide', id: 'ice_fall' } },
        { uid: 'storm_shelter', name: '暴风雪被困保命（车/户外）', icon: '❄️', common: false, scenes: ['winter', 'car'], status: 'ready', ver: 1,
          desc: '被困车内/野外的保温通风与待援信号，防一氧化碳中毒',
          ref: { kind: 'guide', id: 'storm_shelter' } },

        // -------- 自驾出行 --------
        { uid: 'tools', name: '车载应急逃生工具图鉴', icon: '🔧', common: false, scenes: ['car'], status: 'ready', ver: 1,
          desc: '安全锤破窗、头枕撬窗等车载工具的应急用法',
          ref: { kind: 'folder', id: 'tools' } },
        { uid: 'car_escape', name: '车辆事故逃生', icon: '🚗', common: false, scenes: ['car'], status: 'ready', ver: 1,
          desc: '碰撞处置、落水破窗与安全带/侧窗逃生顺序',
          ref: { kind: 'guide', id: 'car_escape' } },
        { uid: 'car_fire', name: '车辆起火逃生', icon: '🚒', common: false, scenes: ['car'], status: 'ready', ver: 1,
          desc: '靠边熄火、全员下车、远离30米与不自行扑救',
          ref: { kind: 'guide', id: 'car_fire' } },
        { uid: 'summer_car', name: '车内高温（儿童/宠物）处置', icon: '🥵', common: false, scenes: ['car', 'city'], status: 'ready', ver: 1,
          desc: '发现被锁儿童/宠物的破窗流程与先降温、速送医',
          ref: { kind: 'guide', id: 'summer_car' } },
    ];

    const UNIT_MAP = {};
    UNITS.forEach(u => { UNIT_MAP[u.uid] = u; });

    function packUids(packId) {
        const p = PACKS.find(x => String(x.id) === String(packId));
        if (p && Array.isArray(p.items)) return p.items.filter(uid => !!UNIT_MAP[uid]);
        if (packId === 'base') return UNITS.filter(u => u.common).map(u => u.uid);
        const scene = packId;
        return UNITS.filter(u => u.common || (u.scenes || []).indexOf(scene) >= 0).map(u => u.uid);
    }

    // ---------- 内容解析（以既有内容为单源） ----------
    function findGuide(id) {
        if (typeof folderConfig === 'undefined' || !folderConfig.guides) return null;
        return folderConfig.guides.find(x => String(x.id) === String(id)) || null;
    }

    function findThemeFolder(id) {
        if (typeof folderConfig === 'undefined') return null;
        const keys = Object.keys(folderConfig).filter(k => k !== 'guides');
        for (const k of keys) {
            const hit = (folderConfig[k] || []).find(x => String(x.id) === String(id));
            if (hit) return hit;
        }
        return null;
    }

    function getCard(key) {
        if (typeof RESCUE_CARDS === 'undefined') return null;
        return RESCUE_CARDS[key] || null;
    }

    function para(text) {
        if (!text) return '';
        return String(text).split(/\n+/).filter(Boolean)
            .map(p => `<p>${ocEsc(p)}</p>`).join('');
    }

    // 正文统一：已是 HTML 的原样返回；纯文本按空行分段（手册常见多行纯文本）
    function docBody(text) {
        if (!text) return '';
        if (/<[a-z][\s\S]*>/i.test(text)) return text;
        return String(text).split(/\n{1,}/).map(p => p.trim()).filter(Boolean)
            .map(p => `<p>${ocEsc(p)}</p>`).join('');
    }

    // 交互引导卡 → 知识预览（完整流程在「紧急引导」播放）
    function cardStaticHtml(card) {
        if (!card) return '';
        const esc = ocEsc;
        let html = `<div style="font-size:15px;color:#475569;margin-bottom:10px;font-weight:700;">${esc(card.icon || '')} ${esc(card.title || '')}</div>`;
        if (card.subtitle) html += `<p style="color:#64748b;margin:2px 0 8px;">${esc(card.subtitle)}</p>`;
        if (card.firstAction) {
            html += `<div style="background:#fff7ed;border:1.5px solid #fed7aa;border-radius:10px;padding:10px 12px;margin:8px 0;">
                <b style="color:#9a3412;">⏱ 第一步立刻做：</b>${esc(card.firstAction)}</div>`;
        }
        const stepList = [];
        if (Array.isArray(card.steps)) card.steps.forEach((s, i) => {
            if (s && (s.title || s.desc)) stepList.push(`${i + 1}. ${s.title || ''}${s.desc ? '：' + s.desc : ''}`);
        });
        if (card.choice && card.choice.question) {
            stepList.push('➡ ' + card.choice.question + (card.choice.options || []).map(o => o.label).join(' / '));
        }
        if (stepList.length) {
            html += '<div style="margin:8px 0;"><b style="color:#334155;">📋 主要步骤：</b><ol style="margin:6px 0 0 18px;line-height:1.8;color:#475569;">'
                + stepList.map(s => `<li>${esc(s)}</li>`).join('') + '</ol></div>';
        }
        if (Array.isArray(card.donts) && card.donts.length) {
            html += '<div style="background:#fef2f2;border-radius:10px;padding:10px 12px;margin:8px 0;color:#b91c1c;line-height:1.7;">'
                + '<b>⛔ 千万别做：</b>' + card.donts.map(d => `✗ ${esc(d)}`).join('　') + '</div>';
        }
        html += `<p style="color:#94a3b8;font-size:12px;margin-top:8px;">分支选择与逐条引导请到「紧急引导」播放完整流程。</p>`;
        return html;
    }

    // 取某单元正文（folder/guide 全量内容；card 为预览稿）
    function resolveUnit(unit) {
        if (!unit) return null;
        const pendingHtml = () => {
            let see = '';
            if (unit.seeAlso && unit.seeAlso.length) {
                const chips = unit.seeAlso.map(suid => {
                    const s = UNIT_MAP[suid];
                    return s ? `<button type="button" class="oc-pill" onclick="OfficialCatalog.openUnit('${ocEsc(suid)}')">${ocEsc(s.icon || '📄')} ${ocEsc(s.name)}</button>` : '';
                }).filter(Boolean).join('');
                see = chips ? `<div style="margin-top:6px;">可先看这些已收录内容：<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">${chips}</div></div>` : '';
            }
            return `<div style="padding:6px 0 2px;">
                <div style="font-size:22px;margin-bottom:10px;">${ocEsc(unit.icon || '📦')}</div>
                <p style="line-height:1.9;color:#64748b;margin-bottom:4px;">${ocEsc(unit.desc || '')}</p>
                <p style="color:#94a3b8;">🛠 本单元内容正在编制，编好后打开即自动更新，无需重新下载。</p>${see}</div>`;
        };
        if (!unit.ref || unit.status !== 'ready') {
            return { unit, ok: false, pending: true, body: pendingHtml() };
        }
        const { kind, id } = unit.ref;
        let title = '', body = '', playable = false;
        if (kind === 'guide') {
            const g = findGuide(id);
            if (g) { title = `${g.icon || ''} ${g.label || unit.name}`; body = docBody(g.content); }
        } else if (kind === 'folder') {
            const f = findThemeFolder(id);
            if (f) { title = `${f.icon || ''} ${f.label || unit.name}`; body = f.content || ''; }
        } else if (kind === 'card') {
            const c = getCard(id);
            if (c) { title = `${c.icon || ''} ${c.title || unit.name}`; body = cardStaticHtml(c); playable = true; }
        }
        if (!body) return { unit, ok: false, pending: false, body: pendingHtml() };
        return { unit, ok: true, title, body, playable };
    }

    // 自定义文件夹（template_key=off:<uid>）打开时的正文
    function folderBodyHtml(folder) {
        if (!folder) return '';
        const tkey = String(folder.template_key || '');
        if (!/^off:/.test(tkey)) {
            // 非官方 → 保留旧版渲染（由调用方提供默认渲染器）
            return null;
        }
        const uid = tkey.slice(4);
        const unit = UNIT_MAP[uid] || {
            uid: uid, name: folder.name || uid, icon: folder.icon || '📦',
            status: 'pending', desc: '该内容单元正在编制中。', seeAlso: [],
        };
        return resolveUnit(unit).body;
    }

    // ---------- CSS（一次性注入） ----------
    function ensureCss() {
        if ($('ocCss')) return;
        const st = document.createElement('style');
        st.id = 'ocCss';
        st.textContent = `
.oc-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:99990;display:flex;align-items:center;justify-content:center;padding:16px;opacity:0;transition:opacity .15s;}
.oc-backdrop.active{opacity:1;}
.oc-panel{width:min(860px,100%);max-height:88vh;background:#fff;border-radius:18px;box-shadow:0 24px 70px rgba(0,0,0,.28);display:flex;flex-direction:column;overflow:hidden;transform:translateY(8px);transition:transform .18s;}
.oc-backdrop.active .oc-panel{transform:none;}
.oc-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 18px;border-bottom:1px solid #eef2f7;background:linear-gradient(135deg,#eff6ff,#fdf4ff);}
.oc-head .t{font-size:16px;font-weight:800;color:#1e293b;}
.oc-head .s{font-size:12px;color:#94a3b8;margin-top:2px;}
.oc-x{background:#fff;border:1px solid #e2e8f0;border-radius:10px;width:32px;height:32px;font-size:16px;color:#64748b;cursor:pointer;flex:0 0 auto;}
.oc-x:hover{background:#f1f5f9;}
.oc-tabs{display:flex;gap:8px;padding:10px 18px 0;}
.oc-tab{border:1px solid #e2e8f0;background:#f8fafc;border-radius:999px;padding:7px 14px;font-size:13px;font-weight:700;color:#475569;cursor:pointer;}
.oc-tab.active{background:linear-gradient(135deg,#667eea,#764ba2);color:#fff;border-color:transparent;}
.oc-body{flex:1;overflow:auto;padding:12px 18px 16px;min-height:120px;}
.oc-search{width:100%;padding:10px 14px;font-size:14px;border:2px solid #e2e8f0;border-radius:12px;outline:none;background:#f8fafc;box-sizing:border-box;}
.oc-search:focus{border-color:#a5b4fc;background:#fff;}
.oc-rowlabel{font-size:12px;color:#94a3b8;font-weight:700;margin:12px 0 6px;}
.oc-chips{display:flex;flex-wrap:wrap;gap:8px;}
.oc-chip{border:1px solid #e2e8f0;background:#fff;color:#475569;font-size:12px;padding:6px 11px;border-radius:999px;cursor:pointer;}
.oc-chip.active{background:#eef2ff;border-color:#a5b4fc;color:#4f46e5;}
.oc-pill{display:inline-flex;align-items:center;gap:4px;border:1px solid #c7d2fe;background:#eef2ff;color:#4f46e5;font-size:12px;padding:5px 11px;border-radius:999px;cursor:pointer;text-decoration:none;}
.oc-ghead{font-size:13px;color:#64748b;font-weight:800;margin:14px 0 8px;display:flex;gap:6px;align-items:center;}
.oc-ghead:after{content:"";flex:1;height:1px;background:#eef2f7;}
.oc-unit{display:flex;align-items:center;gap:10px;border:1.5px solid #eef2f7;border-radius:13px;padding:10px 12px;margin-bottom:9px;cursor:pointer;transition:all .15s;background:#fff;}
.oc-unit:hover{border-color:#c7d2fe;box-shadow:0 4px 14px rgba(102,126,234,.10);}
.oc-unit.checked{border-color:#818cf8;background:#f5f7ff;}
.oc-cb{width:20px;height:20px;flex:0 0 20px;border:2px solid #cbd5e1;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:13px;color:#fff;background:#fff;}
.oc-unit.checked .oc-cb{background:#667eea;border-color:#667eea;}
.oc-uic{width:42px;height:42px;flex:0 0 42px;border-radius:11px;background:#f1f5f9;display:flex;align-items:center;justify-content:center;font-size:20px;}
.oc-uinfo{flex:1;min-width:0;}
.oc-uname{font-size:14px;font-weight:700;color:#1e293b;display:flex;align-items:center;flex-wrap:wrap;gap:6px;}
.oc-usub{font-size:12px;color:#94a3b8;line-height:1.5;margin-top:2px;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;}
.oc-st{font-size:10px;font-weight:800;border-radius:6px;padding:2px 7px;color:#fff;}
.oc-st.ready{background:#059669;}
.oc-st.pending{background:#f59e0b;}
.oc-done{font-size:11px;color:#667eea;font-weight:700;white-space:nowrap;margin-left:6px;}
.oc-actions{display:flex;align-items:center;gap:8px;padding:12px 18px;border-top:1px solid #eef2f7;background:#fafbff;}
.oc-btn{border:none;border-radius:12px;padding:11px 18px;font-size:14px;font-weight:800;cursor:pointer;}
.oc-btn.ghost{background:#f1f5f9;color:#64748b;}
.oc-btn.primary{background:linear-gradient(135deg,#667eea,#764ba2);color:#fff;flex:1;}
.oc-btn.primary:hover{filter:brightness(1.05);}
.oc-btn:disabled{opacity:.5;cursor:not-allowed;}
.oc-mini{background:#eef2ff;color:#4f46e5;border:none;border-radius:9px;padding:6px 11px;font-size:12px;cursor:pointer;font-weight:700;}
.oc-mini.danger{background:#fee2e2;color:#b91c1c;}
.oc-dlrow{display:flex;align-items:center;gap:10px;border:1.5px solid #eef2f7;border-radius:13px;padding:10px 12px;margin-bottom:9px;}
.oc-empty{text-align:center;color:#94a3b8;padding:40px 10px;line-height:2;font-size:14px;}
.oc-count{font-size:13px;color:#64748b;}
.oc-count b{color:#4f46e5;}
.oc-packrow{border:1.5px solid #e2e8f0;border-radius:14px;margin-bottom:9px;background:linear-gradient(135deg,#fffbeb,#fdf4ff);overflow:hidden;}
.oc-packrow.open{border-color:#c7d2fe;background:#fff;}
.oc-packhead{display:flex;align-items:center;gap:10px;width:100%;cursor:pointer;padding:10px 12px;box-sizing:border-box;text-align:left;font:inherit;color:inherit;transition:background .15s;}
.oc-packhead:hover{background:rgba(102,126,234,.06);}
.oc-packhead .oc-uic{background:#fff;flex:0 0 auto;}
.oc-packmeta{flex:1;min-width:0;}
.oc-pname{font-size:14px;font-weight:800;color:#1e293b;display:flex;align-items:center;flex-wrap:wrap;gap:6px;}
.oc-psub{font-size:12px;color:#94a3b8;line-height:1.5;margin-top:2px;}
.oc-arr{flex:0 0 auto;color:#94a3b8;font-size:12px;transition:transform .18s ease;}
.oc-packrow.open .oc-arr{transform:rotate(180deg);}
.oc-packbody{border-top:1px dashed #e2e8f0;padding:8px 10px 10px;display:none;}
.oc-packrow.open .oc-packbody{display:block;}
.oc-packbody .oc-unit{background:#fdfdfd;}
.oc-kbhint{display:flex;align-items:center;justify-content:center;gap:6px;margin:16px 0 4px;padding:12px 14px;border:1.5px dashed #a5b4fc;border-radius:12px;background:#f5f7ff;color:#4f46e5;font-weight:800;text-decoration:none;font-size:13px;text-align:center;line-height:1.6;}
.oc-kbhint:hover{background:#eef2ff;}
.oc-note{font-size:12px;color:#94a3b8;line-height:1.7;}
`;
        document.head.appendChild(st);
    }

    // ---------- 通用内容预览弹窗 ----------
    let _modalBackdrop = null;
    function closeModal() {
        if (_modalBackdrop) { _modalBackdrop.classList.remove('active'); _modalBackdrop.style.display = 'none'; }
    }
    function openModal(title, bodyHtml, footerHtml) {
        ensureCss();
        if (!_modalBackdrop) {
            _modalBackdrop = document.createElement('div');
            _modalBackdrop.className = 'oc-backdrop';
            _modalBackdrop.innerHTML = `<div class="oc-panel">
                <div class="oc-head"><div><div class="t" id="ocMT"></div></div>
                <button type="button" class="oc-x" onclick="OfficialCatalog._closeModal()">✕</button></div>
                <div class="oc-body" id="ocMB" style="font-size:14px;color:#334155;line-height:1.8;"></div>
                <div id="ocMF" style="display:flex;gap:8px;padding:12px 18px;border-top:1px solid #eef2f7;background:#fafbff;"></div>
            </div>`;
            _modalBackdrop.addEventListener('click', e => {
                if (e.target === _modalBackdrop) closeModal();
                const dlBtn = e.target.closest('[data-ocdl]');
                if (dlBtn && !dlBtn.disabled) unitDlClick(dlBtn);
            });
            document.body.appendChild(_modalBackdrop);
        }
        // 若官方内容库(store)同开，把预览弹窗移到最上层，避免被盖住
        const st = $('ocStore');
        if (st && _modalBackdrop) document.body.appendChild(_modalBackdrop);
        $('ocMT').innerHTML = title;
        $('ocMB').innerHTML = bodyHtml;
        $('ocMF').innerHTML = footerHtml || '';
        _modalBackdrop.style.display = 'flex';
        _modalBackdrop.classList.add('active');
        _modalBackdrop.querySelector('.oc-body').scrollTop = 0;
    }

    // 由某个已收录内容(kind:id)反查它属于官方目录里的哪个可下载单元；不属于则返回 null
    // （这些内容已随应用内置、随时可看，无需“下载到账户”）
    function unitForContent(kind, id) {
        const k = String(kind), i = String(id);
        return UNITS.find(u => u.ref && String(u.ref.kind) === k && String(u.ref.id) === i) || null;
    }
    // 预览页脚里的“下载到账户 / 已下载”主按钮
    function dlFooterBtn(u) {
        if (downloadedUidSet()[u.uid]) {
            return `<button type="button" class="oc-btn primary" disabled>✅ 已下载到账户</button>`;
        }
        return `<button type="button" class="oc-btn primary" data-ocdl="${ocEsc(u.uid)}">⬇ 下载到账户</button>`;
    }

    function openKindPreview(kind, id) {
        let title = '', body = '', playable = false;
        if (kind === 'guide') {
            const g = findGuide(id);
            if (g) { title = `${g.icon || ''} ${g.label || '急救手册'}`; body = docBody(g.content); }
        } else if (kind === 'folder') {
            const f = findThemeFolder(id);
            if (f) { title = `${f.icon || ''} ${f.label || '图鉴'}`; body = f.content || ''; }
        } else if (kind === 'card') {
            const c = getCard(id);
            if (c) { title = `${c.icon || ''} ${c.title || '引导卡'}`; body = cardStaticHtml(c); playable = true; }
        }
        if (!body) { title = title || '内容'; body = '<p style="color:#94a3b8;">该内容暂不可用，请稍后再试。</p>'; }
        const unit = unitForContent(kind, id);
        let foot = '';
        if (unit) {
            foot += dlFooterBtn(unit);
            foot += `<a class="oc-btn ghost" href="/?${playable ? 'card' : 'guide'}=${encodeURIComponent(id)}" style="text-decoration:none;text-align:center;">${playable ? '▶ 到「紧急引导」播放完整流程' : '去「紧急引导」阅读'}</a>`;
        } else if (playable) {
            foot = `<a class="oc-btn primary" href="/?card=${encodeURIComponent(id)}" style="text-decoration:none;text-align:center;">▶ 到「紧急引导」播放完整流程</a>`;
        } else {
            foot = `<a class="oc-btn primary" href="/?guide=${encodeURIComponent(id)}" style="text-decoration:none;text-align:center;">去「紧急引导」阅读</a>`;
        }
        openModal(title, body, foot);
    }

    function openUnit(uid) {
        const u = UNIT_MAP[uid];
        if (!u) return;
        const r = resolveUnit(u);
        let foot;
        if (!downloadedUidSet()[u.uid]) {
            foot = `<button type="button" class="oc-btn primary" data-ocdl="${ocEsc(uid)}">⬇ 下载到账户</button>`;
        } else {
            foot = `<button type="button" class="oc-btn primary" disabled>✅ 已下载到账户</button>`;
        }
        if (r.ok && r.playable && u.ref) {
            foot += `<a class="oc-btn ghost" href="/?card=${encodeURIComponent(u.ref.id)}" style="text-decoration:none;text-align:center;">▶ 到「紧急引导」播放完整流程</a>`;
        } else {
            foot += `<a class="oc-btn ghost" href="/" style="text-decoration:none;text-align:center;">回紧急引导主页</a>`;
        }
        openModal(`${u.icon || '📦'} ${u.name}`, r.body, foot);
    }

    // ---------- 官方内容库（浏览 / 勾选下载 / 已下载管理） ----------
    let _dl = [];            // [{uid,name,icon,id,status}]
    const _sel = {};         // uid -> true
    let _curCat = 'all';
    let _q = '';
    let _tab = 'browse';
    let _mode = 'full';      // 'lite'=主页「官方内容库」精简推荐；'full'=知识库完整目录
    let _focusScene = null;  // 来自知识库场景包卡片：只展示该场景包的内容
    const _openPacks = {};   // 处于展开预览状态的场景包 id

    function fillDownloaded(list) {
        _dl = list || [];
    }
    function downloadedUidSet() {
        const s = {};
        _dl.forEach(d => { s[d.uid] = true; });
        return s;
    }
    function getDownloaded() {
        if (!ocLoggedIn()) return Promise.resolve([]);
        return fetch('/api/custom/my/')
            .then(r => (r.ok ? r.json() : { modules: [] }))
            .then(data => {
                const out = [];
                (data.modules || []).forEach(m => {
                    if (m.name !== '📦 官方内容') return;
                    (m.folders || []).forEach(f => {
                        const tkey = String(f.template_key || '');
                        if (!/^off:/.test(tkey)) return;
                        const uid = tkey.slice(4);
                        const u = UNIT_MAP[uid];
                        out.push({
                            uid: uid,
                            name: u ? u.name : (f.name || uid),
                            icon: u ? u.icon : (f.icon || '📦'),
                            id: f.id,
                            status: u ? u.status : 'pending',
                        });
                    });
                });
                return out;
            })
            .catch(() => []);
    }

    function catMatches(u) {
        if (_curCat === 'all') return true;
        if (_curCat === 'common') return !!u.common;
        return (u.scenes || []).indexOf(_curCat) >= 0;
    }
    function searchMatches(u) {
        if (!_q) return true;
        const hay = [u.name, u.desc, u.uid].join(' ').toLowerCase();
        return hay.indexOf(_q.toLowerCase()) >= 0;
    }

    function unitRow(u) {
        const isDl = !!downloadedUidSet()[u.uid];
        const checked = !!_sel[u.uid];
        const st = u.status === 'ready'
            ? '<span class="oc-st ready">✅ 已收录</span>'
            : '<span class="oc-st pending">🛠 编制中</span>';
        const cb = isDl
            ? '<span class="oc-cb" style="background:#eef2ff;border-color:#c7d2fe;color:#4f46e5;">✓</span>'
            : `<span class="oc-cb">${checked ? '✓' : ''}</span>`;
        const done = isDl ? '<span class="oc-done">已下载 ✓</span>' : '';
        const tags = (u.common ? ['随身通用'] : []).concat((u.scenes || []).map(s => CAT_LABEL[s] || s)).slice(0, 3);
        const tagTxt = tags.length ? `<span style="font-size:11px;color:#94a3b8;">${tags.map(ocEsc).join(' · ')}</span>` : '';
        return `<div class="oc-unit ${checked ? 'checked' : ''}" data-uid="${ocEsc(u.uid)}" ${isDl ? 'data-dl="1"' : ''}>
            ${cb}
            <div class="oc-uic">${ocEsc(u.icon || '📄')}</div>
            <div class="oc-uinfo">
                <div class="oc-uname">${ocEsc(u.name)} ${st} ${done}</div>
                <div class="oc-usub">${ocEsc(u.desc || '')} ${tagTxt}</div>
            </div>
            <button type="button" class="oc-mini" data-act="preview">查看</button>
        </div>`;
    }

    // 场景包卡片（可点击头部展开预览包内条目；条目可单点勾选；
    // 右侧“一键装包”=把该包未下载条目一次下好，重复自动去重）
    function packRow(p) {
        const all = packUids(p.id).map(uid => UNIT_MAP[uid]).filter(Boolean);
        const dlSet = downloadedUidSet();
        const open = !!_openPacks[p.id];
        const readyN = all.filter(u => u.status === 'ready').length;
        const leftN = all.filter(u => !dlSet[u.uid]).length;
        const btn = leftN
            ? `<button type="button" class="oc-btn primary oc-packbtn" style="flex:0 0 auto;padding:9px 14px;font-size:13px;" data-act="packdl" data-pack="${ocEsc(p.id)}">⬇ 一键装包 · ${leftN} 项</button>`
            : `<button type="button" class="oc-btn primary oc-packbtn" style="flex:0 0 auto;padding:9px 14px;font-size:13px;" disabled>✅ 已装好</button>`;
        const rows = all.filter(u => !dlSet[u.uid]).map(unitRow).join('');
        const body = rows || '<div class="oc-note" style="padding:8px 4px 6px;">🎉 本包条目都已下载到账户，去「已下载」tab 打开查看。</div>';
        return `<div class="oc-packrow ${open ? 'open' : ''}">
            <div class="oc-packhead" data-packhead="${ocEsc(p.id)}" title="${open ? '收起' : '展开查看包内条目'}">
                <div class="oc-uic">${ocEsc(p.icon || '🎒')}</div>
                <div class="oc-packmeta">
                    <div class="oc-pname">${ocEsc(p.name)} <span class="oc-st" style="background:#667eea;">${all.length} 项</span>${readyN < all.length ? `<span class="oc-st pending">${readyN}/${all.length} 已收录</span>` : ''}</div>
                    <div class="oc-psub">${ocEsc(p.desc || '')}${leftN && !open ? ' · 点卡片展开预览、逐条勾选' : (leftN ? '' : ' · 本包内容已全部下载 ✅')}</div>
                </div>
                ${btn}
                <span class="oc-arr">▾</span>
            </div>
            <div class="oc-packbody">${body}</div>
        </div>`;
    }

    function renderBrowse() {
        const dlSet = downloadedUidSet();
        // 清掉已下载的勾选残留（浏览列表只显示还没下载的）
        Object.keys(_sel).forEach(k => { if (dlSet[k]) delete _sel[k]; });
        // 来自知识库场景包卡片：只展示该场景包内的具体内容条目，而非整个内容库介绍
        if (_focusScene) {
            const fp = PACKS.find(p => p.id === _focusScene);
            const all = packUids(_focusScene).map(uid => UNIT_MAP[uid]).filter(Boolean);
            const leftN = all.filter(u => !dlSet[u.uid]).length;
            const btn = leftN
                ? `<button type="button" class="oc-btn primary" style="flex:0 0 auto;padding:9px 14px;font-size:13px;" data-act="packdl" data-pack="${ocEsc(_focusScene)}">⬇ 一键装包 · ${leftN} 项</button>`
                : `<button type="button" class="oc-btn primary" style="flex:0 0 auto;padding:9px 14px;font-size:13px;" disabled>✅ 已装好</button>`;
            $('ocStoreBody').innerHTML = `
                <div class="oc-packrow open" style="margin:0 18px 12px;border-color:#c7d2fe;background:#fff;">
                    <div class="oc-packhead" style="cursor:default;">
                        <div class="oc-uic">${ocEsc(fp ? fp.icon : '🎒')}</div>
                        <div class="oc-packmeta">
                            <div class="oc-pname">${ocEsc(fp ? fp.name : _focusScene)} <span class="oc-st" style="background:#667eea;">${all.length} 项</span></div>
                            <div class="oc-psub">${ocEsc(fp ? fp.desc : '')}</div>
                        </div>
                        ${btn}
                    </div>
                    <div class="oc-packbody">${all.map(unitRow).join('')}</div>
                </div>`;
            const cnt = Object.keys(_sel).filter(k => !dlSet[k]).length;
            $('ocCount').innerHTML = cnt ? `已勾选 <b>${cnt}</b> 项（可自行增减）`
                : '点「查看」直接阅读内容，或勾选后点「下载到账户」';
            return;
        }
        const list = [];
        const packHeadTxt = '🎒 场景包（点开卡片预览包内条目：可逐条勾选，或点右侧“一键装包”）';
        const scenePacks = PACKS.filter(p => p.id !== 'base');
        if (_mode === 'lite') {
            // 精简推荐：随身常用（单条）+ 场景包（可展开预览/一键装包）+ 去知识库引导
            const quick = UNITS.filter(u => u.common && !dlSet[u.uid]);
            if (quick.length) {
                list.push({ head: '⚡ 随身常用（单条勾选，想用哪个下哪个）', rows: quick.map(unitRow).join('') });
            } else {
                list.push({ head: '✅ 随身常用都已下载', rows: '<div class="oc-note" style="padding:0 4px 4px;">去「已下载」tab 打开管理；或到 📚 知识库搜其他场景内容。</div>' });
            }
            if (scenePacks.length) {
                list.push({ head: packHeadTxt, rows: scenePacks.map(packRow).join('') });
            }
        } else {
            // 完整目录（知识库入口）：场景包预览 + 按分类/搜索浏览
            if (_curCat === 'all' && !_q && scenePacks.length) {
                list.push({ head: packHeadTxt, rows: scenePacks.map(packRow).join('') });
            }
            if (_curCat === 'all') {
                CATS.forEach(([cat, label]) => {
                    const pool = UNITS.filter(u => !dlSet[u.uid] && searchMatches(u)
                        && (cat === 'common' ? u.common : (u.scenes || []).indexOf(cat) >= 0));
                    if (!pool.length) return;
                    list.push({ head: label + '（' + pool.length + '）', rows: pool.map(unitRow).join('') });
                });
            } else {
                const pool = UNITS.filter(u => !dlSet[u.uid] && catMatches(u) && searchMatches(u));
                const label = (_curCat === 'common' ? CAT_LABEL.common : CAT_LABEL[_curCat]) || '官方内容';
                if (pool.length) list.push({ head: label + '（' + pool.length + '）', rows: pool.map(unitRow).join('') });
            }
        }
        const cnt = Object.keys(_sel).filter(k => !dlSet[k]).length;
        let body;
        if (list.length) {
            body = list.map(g => `<div class="oc-ghead">${ocEsc(g.head)}</div>${g.rows}`).join('');
            if (_mode === 'lite') {
                body += `<a class="oc-kbhint" href="/knowledge/">📚 没找到？请前往知识库，按分类 / 关键词搜索全部内容并下载</a>`;
            }
        } else if (_q) {
            body = '<div class="oc-empty">没有匹配的内容。<br>换个关键词，或清空搜索看看全部官方单元。</div>';
        } else {
            body = '<div class="oc-empty">这些内容你都已经下载过啦 ✅<br>切到「已下载」tab 打开或管理，想找更多去 📚 知识库。</div>';
        }
        $('ocStoreBody').innerHTML = body;
        $('ocCount').innerHTML = cnt ? `已勾选 <b>${cnt}</b> 项（可自行增减，不受场景包限制）`
            : (_mode === 'lite' ? '点随身常用或包内条目勾选，也可一键装包' : '点单元行或展开场景包勾选，再点“下载到账户”');
    }

    function renderDownloaded() {
        if (!_dl.length) {
            $('ocStoreBody').innerHTML = '<div class="oc-empty">还没有下载任何官方内容。<br>' + (_mode === 'lite'
                ? '去「🎒 常用与场景包」勾选单条，或点场景包“一键装包”。'
                : '切到「浏览下载」勾选，点下方按钮即可存到账户。') + '</div>';
            return;
        }
        $('ocStoreBody').innerHTML = _dl.map(d => `<div class="oc-dlrow">
            <div class="oc-uic">${ocEsc(d.icon)}</div>
            <div class="oc-uinfo">
                <div class="oc-uname">${ocEsc(d.name)} ${d.status === 'ready' ? '<span class="oc-st ready">✅ 已收录</span>' : '<span class="oc-st pending">🛠 编制中</span>'}</div>
                <div class="oc-usub">存于你的账户「📦 官方内容」· 打开即看，更新自动同步</div>
            </div>
            <button type="button" class="oc-mini" data-act="open" data-id="${d.id}">打开</button>
            <button type="button" class="oc-mini danger" data-act="del" data-id="${d.id}" data-uid="${ocEsc(d.uid)}">删除</button>
        </div>`).join('');
    }

    function renderStore() {
        $('ocTabBrowse').classList.toggle('active', _tab === 'browse');
        $('ocTabDl').classList.toggle('active', _tab === 'downloaded');
        $('ocTabDl').textContent = '已下载（' + _dl.length + '）';
        $('ocDlBar').style.display = _tab === 'browse' ? 'flex' : 'none';
        if (_tab === 'browse') renderBrowse(); else renderDownloaded();
    }

    function openStore(opts) {
        opts = opts || {};
        ensureCss();
        if ($('ocStore')) { $('ocStore').remove(); }
        // 每次打开重置浏览状态
        _mode = (opts.mode === 'lite') ? 'lite' : 'full';
        _focusScene = opts.scene || null;
        _curCat = 'all';
        _q = '';
        _tab = 'browse';
        Object.keys(_sel).forEach(k => delete _sel[k]);
        Object.keys(_openPacks).forEach(k => delete _openPacks[k]);   // 每次打开默认全部收起
        if (_focusScene) _openPacks[_focusScene] = true;
        // 若自定义添加弹窗开着则先收起，避免叠层
        const customOv = document.getElementById('customOverlay');
        if (customOv && customOv.classList) customOv.classList.remove('active');

        const bd = document.createElement('div');
        bd.className = 'oc-backdrop active';
        bd.id = 'ocStore';
        const isLite = _mode === 'lite';
        const focusPack = _focusScene ? PACKS.find(p => p.id === _focusScene) : null;
        const headTitle = focusPack ? `${focusPack.icon || '🎒'} ${focusPack.name}` : (isLite ? '📦 官方推荐 · 常用下载' : '📦 官方内容库');
        const headSub = focusPack ? '本场景包内容 · 点「查看」阅读，按需勾选下载到账户'
            : (isLite
                ? '只放最常用的通用技能与场景包；更多分类内容请去 📚 知识库搜索下载'
                : '通用随身技能 + 全部官方单元，按需勾选下载，内容存进你的账户，全设备通用');
        bd.innerHTML = `<div class="oc-panel">
            <div class="oc-head"><div>
                <div class="t">${ocEsc(headTitle)}</div>
                <div class="s">${ocEsc(headSub)}</div>
            </div><button type="button" class="oc-x" data-act="close">✕</button></div>
            <div class="oc-tabs">
                <button type="button" class="oc-tab active" id="ocTabBrowse" data-act="tab" data-tab="browse">${focusPack ? '🎒 包内内容' : (isLite ? '🎒 常用与场景包' : '🗂 浏览下载')}</button>
                <button type="button" class="oc-tab" id="ocTabDl" data-act="tab" data-tab="downloaded">已下载（0）</button>
            </div>
            <div class="oc-body" id="ocStoreBody"></div>
            <div class="oc-actions" id="ocDlBar">
                <button type="button" class="oc-btn ghost" data-act="clear">清空勾选</button>
                <div class="oc-count" id="ocCount"></div>
                <button type="button" class="oc-btn primary" data-act="download">下载到账户</button>
            </div>
        </div>`;
        document.body.appendChild(bd);
        bd.addEventListener('click', e => {
            const actEl = e.target.closest('[data-act]');
            if (!actEl) {
                // 点条目整行（未点按钮）→ 勾选
                const row = e.target.closest('.oc-unit');
                if (row && _tab === 'browse') {
                    const uid = row.dataset.uid;
                    if (_sel[uid]) delete _sel[uid]; else _sel[uid] = true;
                    renderBrowse();
                    return;
                }
                // 点场景包卡片头部 → 展开/收起包内条目
                const head = e.target.closest('.oc-packhead');
                if (head && _tab === 'browse') {
                    const pid = head.dataset.packhead;
                    if (_openPacks[pid]) delete _openPacks[pid]; else _openPacks[pid] = true;
                    renderBrowse();
                    return;
                }
                return;
            }
            const act = actEl.dataset.act;
            if (act === 'close') { closeStore(); }
            else if (act === 'tab') { _tab = actEl.dataset.tab; renderStore(); }
            else if (act === 'clear') { Object.keys(_sel).forEach(k => delete _sel[k]); renderBrowse(); }
            else if (act === 'packdl') { dlPackById(actEl.dataset.pack); }
            else if (act === 'preview') {
                const row = actEl.closest('.oc-unit');
                if (row) openUnit(row.dataset.uid);
            }
            else if (act === 'open') { openUnitByFolderId(actEl.dataset.id); }
            else if (act === 'del') { delUnit(actEl); }
            else if (act === 'download') { doDownload(); }
        });

        // 完整目录模式：顶部搜索 + 分类浏览；场景包预览卡片由 renderBrowse 渲染在正文最上方
        // 聚焦单个场景包时不显示搜索与分类栏（只展示该包内容）
        if (!isLite && !focusPack) {
            const bar = document.createElement('div');
            bar.style.cssText = 'padding:0 18px 2px;';
            bar.innerHTML = `
                <input class="oc-search" id="ocQ" placeholder="搜单元：心肺复苏 / 蛇咬 / 失温 / 植物 / 水母…" style="width:100%;box-sizing:border-box;">
                <div class="oc-rowlabel">按分类浏览（正文上方可展开“🎒 场景包”逐条勾选或一键装包）</div>
                <div class="oc-chips" id="ocCats"></div>`;
            const bodyEl = $('ocStoreBody');
            bd.insertBefore(bar, bodyEl);

            $('ocCats').innerHTML = '<button type="button" class="oc-chip active" data-cat="all">全部</button>' + CATS.map(c =>
                `<button type="button" class="oc-chip" data-cat="${c[0]}">${c[1]}</button>`).join('');

            $('ocCats').addEventListener('click', e => {
                const b = e.target.closest('[data-cat]');
                if (!b) return;
                _curCat = b.dataset.cat;
                $('ocCats').querySelectorAll('.oc-chip').forEach(c => c.classList.toggle('active', c === b));
                renderBrowse();
            });
            const qInput = $('ocQ');
            qInput.addEventListener('input', () => { _q = qInput.value.trim(); renderBrowse(); });
        }

        // 先立刻渲染一版（不等账户接口），保证首次打开就有内容、不会白屏
        renderStore();

        // 再异步刷新账户「已下载」状态（打标记 / preset 场景包预勾）
        getDownloaded().then(list => {
            fillDownloaded(list);
            if (opts.preset) {
                Object.keys(_sel).forEach(k => delete _sel[k]);
                packUids(opts.preset).forEach(u => { _sel[u] = true; });
                _openPacks[opts.preset] = true;   // 来自知识库场景包卡片 → 自动展开该包预览
            }
            _tab = 'browse';
            renderStore();
        });
    }

    function openUnitByFolderId(folderId) {
        const d = _dl.find(x => String(x.id) === String(folderId));
        if (d) openUnit(d.uid);
    }
    function delUnit(btn) {
        const id = btn.dataset.id;
        if (!confirm('从你的账户删除该官方内容？')) return;
        const fd = new FormData();
        fd.append('type', 'folder');
        fd.append('id', String(id));
        fetch('/api/custom/delete/', { method: 'POST', body: fd })
            .then(r => r.json())
            .then(res => {
                if (res.status === 'ok') {
                    _dl = _dl.filter(x => String(x.id) !== String(id));
                    if ($('ocStore')) renderStore();
                    // 让主页/知识库入口刷新
                    try { if (window.loadCustomData) window.loadCustomData(); } catch (e) { /* ignore */ }
                    try { if (window.loadMy) window.loadMy(); } catch (e) { /* ignore */ }
                } else { alert(res.error || '删除失败'); }
            });
    }
    // 下载成功后：刷新账户已下载 → 重画官方库 → 刷新主页/知识库入口
    function refreshAfterDownload() {
        getDownloaded().then(list => {
            fillDownloaded(list);
            if ($('ocStore')) renderStore();
            try { if (window.loadCustomData) window.loadCustomData(); } catch (e) { /* ignore */ }
            try { if (window.loadMy) window.loadMy(); } catch (e) { /* ignore */ }
        });
    }
    // 统一提交下载：picks=[{uid,name,icon}]，重复 uid 后端自动去重
    // 未登录 → 引导登录并返回 null；网络/后端错误 → 已提示并让 promise 走 catch
    function submitPicks(picks) {
        picks = (picks || []).filter(Boolean);
        if (!picks.length) return null;
        if (!ocLoggedIn()) {
            if (confirm('下载需要登录账户才能保存到云端，是否前往登录？')) window.location.href = '/login/';
            return null;
        }
        const fd = new FormData();
        fd.append('units', JSON.stringify(picks));
        return fetch('/api/custom/official/download/', { method: 'POST', body: fd })
            .then(r => r.json())
            .then(res => {
                if (res.status !== 'ok') throw new Error(res.error || '下载失败');
                return res;
            })
            .catch(e => { alert(e.message || '网络错误，请重试'); throw e; });
    }
    function doDownload() {
        const dlSet = downloadedUidSet();
        const picks = UNITS.filter(u => _sel[u.uid] && !dlSet[u.uid]).map(u => ({ uid: u.uid, name: u.name, icon: u.icon }));
        if (!picks.length) {
            if (Object.keys(dlSet).length) alert('这些内容你已经下载过了，去「已下载」里打开吧');
            else alert('请先勾选要下载的单元');
            return;
        }
        const p = submitPicks(picks);
        if (!p) return;
        p.then(res => {
            picks.forEach(x => { if ((res.created || []).indexOf(x.uid) >= 0) _sel[x.uid] = false; });
            _tab = 'downloaded';
            refreshAfterDownload();
        }).catch(() => { /* 错误已提示 */ });
    }
    function dlPackById(packId) {
        const units = packUids(packId).map(uid => UNIT_MAP[uid]).filter(Boolean);
        const dlSet = downloadedUidSet();
        const left = units.filter(u => !dlSet[u.uid]);
        if (!left.length) { alert('该场景包的内容都已经装好啦 ✅'); return; }
        const p = submitPicks(left.map(u => ({ uid: u.uid, name: u.name, icon: u.icon })));
        if (!p) return;
        p.then(() => { _tab = 'downloaded'; refreshAfterDownload(); }).catch(() => { /* 错误已提示 */ });
    }
    function unitDlClick(btn) {
        const u = UNIT_MAP[btn.dataset.ocdl];
        if (!u) return;
        const p = submitPicks([{ uid: u.uid, name: u.name, icon: u.icon }]);
        if (!p) return;
        p.then(res => {
            btn.disabled = true;
            btn.textContent = ((res.created || []).indexOf(u.uid) >= 0 ? '✅ 已下载到账户' : '已在你的账户 ✅');
            refreshAfterDownload();
        }).catch(() => { /* 错误已提示 */ });
    }
    function closeStore() {
        const s = $('ocStore');
        if (s) { s.classList.remove('active'); setTimeout(() => { if (s.parentNode) s.parentNode.removeChild(s); }, 120); }
    }

    // ---------- 导出 ----------
    window.OfficialCatalog = {
        openStore: openStore,
        openUnit: openUnit,
        openKindPreview: openKindPreview,
        folderBodyHtml: folderBodyHtml,
        resolveUnit: resolveUnit,
        getDownloaded: getDownloaded,
        _closeModal: closeModal,
        _esc: ocEsc,
    };
})();
