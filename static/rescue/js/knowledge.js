// ============================================
// 知识库：搜索 + 分类浏览
// 数据来源：
//   · folderContents.js  → folderConfig（急救手册 guides + 主题图鉴）
//   · rescueCards.js     → RESCUE_CARDS（紧急引导卡）
//   · /api/custom/my/    → 我的自定义内容（登录用户）
// 点条目 → 回到「紧急引导」深链自动展开：?card= / ?guide= / ?folder=
//
// 【新增内容归位 · 全站单源映射】
//   本文件 KB_PACKS 只维护知识库「官方场景包」卡片的展示文案（name/desc/soon/refs），
//   内容本体不在这里写；refs 的 href 须指向 folderContents.js / rescueCards.js 中真实 id。
//   操作技能/长文手册 → folderContents.js folderConfig.guides
//   识别类图鉴        → folderContents.js folderConfig.<主题key>
//   分步引导卡        → rescueCards.js RESCUE_CARDS
//   官方单元/场景包索引 → official_catalog.js UNITS / PACKS
//   新增后务必跑：python manage.py check_content（自动核对 href 断链、
//   与 UNITS ready 状态是否同步、并提示新内容归位），再跑 build_rag_index。
// ============================================

function isLoggedInKB() {
    const u = document.body.getAttribute('data-username');
    return !!(u && u !== 'None' && u !== '');
}

function escapeHtml(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// HTML 转纯文本（用于搜索词 / 摘要）
function plainText(html, max) {
    let t = String(html || '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\s+/g, ' ')
        .trim();
    if (max && t.length > max) t = t.slice(0, max) + '…';
    return t;
}

// 递归收集对象里的所有文字（保证关键词不漏）
function allText(o, depth) {
    if (depth > 4 || o == null) return '';
    if (typeof o === 'string') return o + ' ';
    if (typeof o !== 'object') return '';
    let out = '';
    for (const k of Object.keys(o)) {
        out += allText(o[k], depth + 1);
    }
    return out;
}

const KEY_LABEL = { forest: '山林', fire: '火灾', drown: '溺水', car: '车辆' };
const TYPE_META = {
    cards:   { label: '引导卡',   icon: '🎯', badge: 'b-card' },
    guides:  { label: '急救手册', icon: '📖', badge: 'b-guide' },
    folders: { label: '图鉴库',   icon: '🖼️', badge: 'b-folder' },
    packs:   { label: '官方场景包', icon: '📦', badge: 'b-pack' },
    my:      { label: '我的内容', icon: '🗂️', badge: 'b-my' },
};

// ---------- 官方场景包目录（编制中的条目会在包内提示；已收录资料可直接打开） ----------
const KB_PACKS = [
    {
        id: 'forest', icon: '🌲', name: '山林户外包',
        status: '已收录',
        desc: '常去爬山、徒步、露营前先装好。已收录：山林迷路、蛇咬伤、失温冻伤、野外取水与饮水净化。',
        soon: [],
        refs: [
            { label: '野外取水与饮水净化', href: '/?guide=wild_water', icon: '💧' },
            { label: '山林迷路自救指南', href: '/?guide=forest_lost', icon: '🧭' },
            { label: '蛇咬伤急救卡', href: '/?card=snakebite', icon: '🐍' },
            { label: '失温与冻伤急救手册', href: '/?guide=hypothermia', icon: '🧊' },
            { label: '可食用植物图鉴', href: '/?folder=plants', icon: '🌿' },
            { label: '危险动物与虫蛇图鉴', href: '/?folder=animals', icon: '🐍' },
            { label: '骨折判断与固定手册', href: '/?guide=fracture', icon: '🦴' },
            { label: '止血包扎手册', href: '/?guide=bleeding', icon: '🩸' }
        ]
    },
    {
        id: 'sea', icon: '🏖️', name: '海边玩水包',
        status: '已收录',
        desc: '去海边前装好：溺水、水上漂浮、中暑、离岸流、水母蜇伤、礁石割伤与海洋伤口感染。',
        soon: [],
        refs: [
            { label: '水母蜇伤处理', href: '/?guide=jellyfish', icon: '🪼' },
            { label: '礁石/贝壳割伤与海洋伤口感染', href: '/?guide=reef_wound', icon: '🪸' },
            { label: '离岸流识别与自救', href: '/?guide=riptide', icon: '🌪️' },
            { label: '溺水急救卡', href: '/?card=drowning', icon: '🌊' },
            { label: '水上漂浮自救技巧', href: '/?guide=floating', icon: '🛟' },
            { label: '中暑急救卡', href: '/?card=heatstroke', icon: '☀️' },
            { label: 'CPR 与 AED 手册', href: '/?guide=cpr_aed', icon: '❤️' }
        ]
    },
    {
        id: 'city', icon: '🏙️', name: '城市风险包',
        status: '已收录',
        desc: '燃气一氧化碳中毒、地震、火灾、内涝避险、电梯困人处置。',
        soon: [],
        refs: [
            { label: '城市内涝避险', href: '/?guide=inner_flood', icon: '🌧️' },
            { label: '电梯困人处置', href: '/?guide=elevator', icon: '🛗' },
            { label: '燃气 / 一氧化碳中毒卡', href: '/?card=gas_poison', icon: '💨' },
            { label: '地震自救卡', href: '/?card=earthquake', icon: '🌍' },
            { label: '火灾逃生卡', href: '/?card=fire', icon: '🧯' },
            { label: '昏迷类型分辨（含中毒/CO 原因）', href: '/?guide=coma', icon: '😵' },
            { label: '窒息（哽住）急救手册', href: '/?guide=heimlich', icon: '🫁' }
        ]
    },
    {
        id: 'winter', icon: '🧊', name: '冬季防寒包',
        status: '已收录',
        desc: '已收录：失温与冻伤、冰雪防滑与跌倒判断、冰面落水、暴风雪被困。',
        soon: [],
        refs: [
            { label: '冰雪天防滑与跌倒判断', href: '/?guide=winter_fall', icon: '⛄' },
            { label: '冰面落水自救与救援', href: '/?guide=ice_fall', icon: '⛸️' },
            { label: '暴风雪被困保命', href: '/?guide=storm_shelter', icon: '❄️' },
            { label: '失温与冻伤急救手册', href: '/?guide=hypothermia', icon: '🧊' },
            { label: '骨折判断与固定手册', href: '/?guide=fracture', icon: '🦴' },
            { label: '昏迷分辨（低温/冻晕原因）', href: '/?guide=coma', icon: '😵' }
        ]
    },
    {
        id: 'car', icon: '🚗', name: '自驾出行包',
        status: '已收录',
        desc: '已收录：车载应急逃生工具、车辆事故逃生、车辆起火、车内高温（儿童/宠物）处置。',
        soon: [],
        refs: [
            { label: '车内高温（儿童/宠物）处置', href: '/?guide=summer_car', icon: '🥵' },
            { label: '车辆事故逃生', href: '/?guide=car_escape', icon: '🚗' },
            { label: '车辆起火逃生', href: '/?guide=car_fire', icon: '🚒' },
            { label: '车载应急工具图鉴', href: '/?folder=tools', icon: '🔧' }
        ]
    }
];

// ---------- 条目构建 ----------
function buildItems() {
    const items = [];

    // 引导卡
    if (typeof RESCUE_CARDS !== 'undefined') {
        for (const k of Object.keys(RESCUE_CARDS)) {
            const c = RESCUE_CARDS[k];
            items.push({
                type: 'cards',
                group: c.group === 'rescue' ? '伤员急救' : '事故逃生',
                icon: c.icon || '🩹',
                title: c.title || k,
                sub: plainText([c.subtitle, c.firstAction].filter(Boolean).join(' · '), 90),
                link: '/?card=' + encodeURIComponent(k),
                kw: plainText(allText(c), 4000),
                ref: { kind: 'card', id: k }
            });
        }
    }

    // 急救手册
    if (typeof folderConfig !== 'undefined' && folderConfig.guides) {
        for (const g of folderConfig.guides) {
            items.push({
                type: 'guides',
                group: '急救手册',
                icon: g.icon || '📖',
                title: g.label || g.id,
                sub: (g.cardOnly ? '附属资料 · 先开对应卡片，再点此细看' : '整页逐步阅读 · ') + plainText(g.content, 80),
                link: '/?guide=' + encodeURIComponent(g.id),
                kw: plainText(allText(g), 6000),
                ref: { kind: 'guide', id: g.id }
            });
        }
    }

    // 图鉴库（folderConfig 除 guides 外的主题文件夹）
    if (typeof folderConfig !== 'undefined') {
        for (const key of Object.keys(folderConfig)) {
            if (key === 'guides') continue;
            const keyName = KEY_LABEL[key] || key;
            for (const f of folderConfig[key] || []) {
                items.push({
                    type: 'folders',
                    group: keyName + '图鉴',
                    icon: f.icon || '🖼️',
                    title: f.label || f.id,
                    sub: plainText(f.content, 90),
                    link: '/?folder=' + encodeURIComponent(f.id),
                    kw: plainText(allText(f), 5000),
                    ref: { kind: 'folder', id: f.id }
                });
            }
        }
    }

    // 官方场景包
    for (const p of KB_PACKS) {
        items.push({
            type: 'packs',
            group: null,
            icon: p.icon,
            title: p.name,
            sub: p.desc,
            link: null,
            scene: p.id,
            kw: [p.name, p.desc, p.status].concat(p.soon, (p.refs || []).map(r => r.label)).join(' ')
        });
    }

    return items;
}

// ---------- 渲染 ----------
const QUICK = ['心肺复苏', '儿童版', '海姆立克', '骨折', '突然倒地', '噎住', '烧烫伤', '触电', '溺水', '迷路', 'AED', '出血'];
const state = { q: '', cur: 'all', items: buildItems(), myLoaded: false };

function badgeOf(type) {
    return TYPE_META[type] ? TYPE_META[type].badge : 'b-card';
}
function labelOf(type) {
    return TYPE_META[type] ? TYPE_META[type].label : type;
}

function matches(item) {
    if (!state.q) return true;
    const hay = (item.title + ' ' + item.sub + ' ' + item.kw).toLowerCase();
    return hay.includes(state.q.toLowerCase());
}

function cardHtml(it) {
    const meta = TYPE_META[it.type] || {};
    // “我的内容”保持去主页自定义模块打开（需自定义数据渲染）；其余在本页预览
    if (it.type === 'my') {
        return `<a class="kb-card" href="${it.link}" title="点击后在紧急引导页打开你的内容">
            <div class="kb-ic">${escapeHtml(it.icon)}</div>
            <div class="kb-info">
                <div class="kb-t"><span class="badge ${badgeOf(it.type)}">${escapeHtml(meta.label || '')}</span>${escapeHtml(it.title)}</div>
                <div class="kb-s">${escapeHtml(it.sub)}</div>
            </div>
            <div class="kb-arrow">›</div>
        </a>`;
    }
    const ref = it.ref || {};
    return `<div class="kb-card" data-kb-kind="${escapeHtml(ref.kind || '')}" data-kb-id="${escapeHtml(ref.id || '')}" title="点击在本页直接阅读，不用跳转">
        <div class="kb-ic">${escapeHtml(it.icon)}</div>
        <div class="kb-info">
            <div class="kb-t"><span class="badge ${badgeOf(it.type)}">${escapeHtml(meta.label || '')}</span>${escapeHtml(it.title)}</div>
            <div class="kb-s">${escapeHtml(it.sub)}</div>
        </div>
        <div class="kb-arrow">›</div>
    </div>`;
}

function packHtml(p) {
    // render() 传入的是 buildItems() 构造的精简 item（只有 icon/title/sub/scene），
    // 需按 scene 找回 KB_PACKS 原始对象，否则 name/desc/status/soon/refs 全为空、只剩图标
    const src = KB_PACKS.find(x => x.id === (p.scene || p.id)) || p;
    const soonChips = (src.soon || []).map(s =>
        `<span class="pack-pill soon">🛠️ ${escapeHtml(s)}</span>`).join('');
    const refPills = (src.refs || []).map(r => {
        let kind = null, id = null;
        const qs = String(r.href || '').split('?')[1];
        if (qs) {
            const qp = new URLSearchParams(qs);
            ['folder', 'guide', 'card'].forEach(k2 => {
                if (!kind && qp.has(k2)) { kind = k2; id = qp.get(k2); }
            });
        }
        if (!kind) { kind = 'folder'; id = ''; }
        return `<button type="button" class="pack-pill link" data-kb-prev="${escapeHtml(kind)}:${escapeHtml(id)}">${escapeHtml(r.icon || '')} ${escapeHtml(r.label)}</button>`;
    }).join('');
    const dlBtn = (typeof OfficialCatalog !== 'undefined')
        ? `<div class="pack-block"><div class="pack-pills">
            <button type="button" class="pack-pill link" data-kb-packdl="${escapeHtml(src.id || p.scene || p.id || '')}" style="font-weight:800;">📦 按单元勾选下载（可只选需要的）</button>
          </div></div>`
        : '';
    return `<div class="pack-card" data-kb-packcard="${escapeHtml(src.id || p.scene || p.id || '')}" title="点击打开「${escapeHtml(src.name || p.title || '')}」内容">
        <div class="pack-top">
            <div class="pack-name"><span>${src.icon || p.icon || '🎒'}</span>${escapeHtml(src.name || p.title || '')}<span class="pack-status">${escapeHtml(src.status || '')}</span></div>
        </div>
        <div class="pack-desc">${escapeHtml(src.desc || p.sub || '')}</div>
        ${refPills ? `<div class="pack-block"><div class="pb-label">✅ 包内已收录（点击直接在页内阅读）</div><div class="pack-pills">${refPills}</div></div>` : ''}
        ${soonChips ? `<div class="pack-block"><div class="pb-label">🛠️ 编制中 · 上线后自动出现在这里</div><div class="pack-pills">${soonChips}</div></div>` : ''}
        ${dlBtn}
    </div>`;
}

function renderQuick() {
    const box = document.getElementById('kbQuick');
    box.innerHTML = '<span class="q-label">试试搜：</span>' + QUICK.map(q =>
        `<button class="quick-chip" data-q="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join('');
    box.querySelectorAll('.quick-chip').forEach(b => {
        b.addEventListener('click', () => {
            document.getElementById('kbInput').value = b.dataset.q;
            state.q = b.dataset.q;
            render();
        });
    });
}

function renderTabs() {
    const box = document.getElementById('kbTabs');
    const order = ['all', 'cards', 'guides', 'folders', 'packs', 'my'];
    const counts = {};
    for (const it of state.items) counts[it.type] = (counts[it.type] || 0) + 1;
    box.innerHTML = order.map(t => {
        let label, cnt = '';
        if (t === 'all') { label = '全部'; cnt = `<span class="cnt">${state.items.length}</span>`; }
        else {
            const m = TYPE_META[t];
            label = m.icon + ' ' + m.label;
            cnt = `<span class="cnt">${counts[t] || 0}</span>`;
        }
        return `<button class="tab${state.cur === t ? ' active' : ''}" data-t="${t}">${label}${cnt}</button>`;
    }).join('');
    box.querySelectorAll('.tab').forEach(b => {
        b.addEventListener('click', () => {
            state.cur = b.dataset.t;
            renderTabs();
            render();
        });
    });
}

function render() {
    const list = document.getElementById('kbList');
    const empty = document.getElementById('kbEmpty');
    const tip = document.getElementById('kbTip');

    const showTypes = state.cur === 'all' ? ['cards', 'guides', 'folders', 'packs', 'my'] : [state.cur];
    const sections = [];
    for (const t of showTypes) {
        const meta = TYPE_META[t] || { label: t, icon: '📄' };
        const pool = state.items.filter(it => it.type === t && matches(it));
        if (!pool.length) continue;

        // 按 group 二次分组
        const groups = {};
        for (const it of pool) {
            const g = it.type === 'packs' ? '官方场景包' : (it.group || meta.label);
            (groups[g] = groups[g] || []).push(it);
        }
        for (const g of Object.keys(groups)) {
            sections.push({ head: `${meta.icon} ${meta.label} · ${g}（${groups[g].length}）`, list: groups[g] });
        }
    }

    if (!sections.length) {
        list.innerHTML = '';
        empty.style.display = 'block';
        empty.innerHTML = state.q
            ? `没搜到与「<strong>${escapeHtml(state.q)}</strong>」相关的资料。<br>换个说法试试，比如「心肺复苏」「噎住」「昏迷」。`
            : (state.cur === 'my'
                ? '这里放你「我的自定义」和下载的官方内容。<br>' + (isLoggedInKB() ? '去「紧急引导」页点「＋ 添加」，或点右上「官方内容库」下载到账户。' : '登录后即可看到并管理自己的内容。')
                : '这个分类暂时没有内容。');
        tip.textContent = '';
        return;
    }

    empty.style.display = 'none';
    tip.textContent = state.q
        ? `与「${state.q}」相关的资料：${sections.reduce((a, s) => a + s.list.length, 0)} 条`
        : '点条目在本页直接阅读（手册/图鉴全文）· 引导卡可进入「紧急引导」播放完整交互流程';

    list.innerHTML = sections.map(sec => {
        const rows = sec.list.map(it => it.type === 'packs' ? packHtml(it) : cardHtml(it)).join('');
        return `<div class="group-head">${escapeHtml(sec.head)}</div>
                <div class="kb-grid">${rows}</div>`;
    }).join('');
}

// 我的自定义内容
function loadMy() {
    if (!isLoggedInKB()) { renderTabs(); render(); return; }
    fetch('/api/custom/my/')
        .then(r => r.json())
        .then(data => {
            data = data || { modules: [], folders_by_key: {} };
            const add = (f, gname) => {
                // 跳过空文件夹（如历史遗留的风险卡片占位空文件夹）；官方下载文件夹内容由模板动态解析，保留
                const isOfficialDl = /^off:/.test(String(f.template_key || ''));
                if (!isOfficialDl && !(f.entries || []).length) return;
                state.items.push({
                    type: 'my',
                    group: gname,
                    icon: f.icon || '📁',
                    title: f.name,
                    sub: gname + ' · ' + ((f.entries || []).length) + ' 条内容',
                    link: '/?folder=' + encodeURIComponent(f.id),
                    kw: plainText(allText({ name: f.name, entries: f.entries }), 2000)
                });
            };
            (data.modules || []).forEach(m => {
                // 风险卡片由「家庭风险卡片」专区展示，与主页 renderMoreTools 一致，不在「我的内容」重复列出
                if (m.name === '风险卡片') return;
                (m.folders || []).forEach(f => add(f, m.name || '我的模块'));
            });
            for (const key of Object.keys(data.folders_by_key || {})) {
                const gname = (KEY_LABEL[key] || key) + '·主题补充';
                (data.folders_by_key[key] || []).forEach(f => add(f, gname));
            }
            renderTabs();
            render();
        })
        .catch(() => { renderTabs(); render(); });
}

function openKbPreview(kind, id) {
    if (window.OfficialCatalog && OfficialCatalog.openKindPreview) {
        OfficialCatalog.openKindPreview(kind, id);
        return;
    }
    // 兜底：official_catalog.js 未加载时退回原跳转逻辑
    const link = { card: '/?card=', guide: '/?guide=', folder: '/?folder=' }[kind];
    if (link) window.location.href = link + encodeURIComponent(id);
}

function init() {
    document.getElementById('kbInput').addEventListener('input', e => {
        state.q = e.target.value.trim();
        render();
    });

    // 事件委托：条目页内阅读 / 场景包下载 / 包内单元预览
    const list = document.getElementById('kbList');
    list.addEventListener('click', e => {
        const prevEl = e.target.closest('[data-kb-prev]');
        if (prevEl) {
            e.preventDefault();
            const [kind, id] = String(prevEl.dataset.kbPrev).split(':');
            if (kind && id) openKbPreview(kind, id);
            return;
        }
        const dlEl = e.target.closest('[data-kb-packdl]');
        if (dlEl) {
            e.preventDefault();
            if (window.OfficialCatalog && OfficialCatalog.openStore) {
                OfficialCatalog.openStore({ scene: dlEl.dataset.kbPackdl });
            }
            return;
        }
        const cardEl = e.target.closest('[data-kb-kind]');
        if (cardEl) {
            e.preventDefault();
            openKbPreview(cardEl.dataset.kbKind, cardEl.dataset.kbId);
            return;
        }
        // 点场景包卡片主体 → 打开该场景包的具体内容（而非整个官方内容库）
        const packCardEl = e.target.closest('[data-kb-packcard]');
        if (packCardEl) {
            e.preventDefault();
            if (window.OfficialCatalog && OfficialCatalog.openStore) {
                OfficialCatalog.openStore({ scene: packCardEl.dataset.kbPackcard });
            }
        }
    });

    // 右上「📦 官方内容库」
    const storeBtn = document.getElementById('kbStoreBtn');
    if (storeBtn) {
        storeBtn.addEventListener('click', () => {
            if (window.OfficialCatalog && OfficialCatalog.openStore) OfficialCatalog.openStore();
        });
    }

    renderQuick();
    renderTabs();
    render();
    loadMy();
}

document.addEventListener('DOMContentLoaded', init);
