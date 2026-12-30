// ============================================
// 紧急引导卡片渲染逻辑（阶段1 v3 · 分支式弹窗）
// 数据在 rescueCards.js（RESCUE_CARDS），
// 改内容只改那个文件，这里不用动。
// 依赖：folderContents.js（folderConfig，资料复用）
// ============================================

// 卡片分组配置（主页两个分区）
const CARD_GROUPS = {
    rescue: { icon: '🫀', name: '伤员急救', sub: '人受伤了 · 立刻救' },
    evac: { icon: '🏃', name: '事故逃生', sub: '险情发生了 · 快避险' }
};

let currentCard = null;    // 当前播放的卡片
let currentIndex = 0;      // 当前屏索引
let currentChoice = null;  // 当前选择的分支 id
let currentScreen = null;  // 当前屏对象 { type, s }

// ============================================
// 应急档案注入（阶段2）
// 从 /api/profile/list/ 取当前用户档案，播放卡片时
// 选择"本次为谁施救"，把地址/联系人/血型/过敏史等
// 注入到 120 报警步骤（callInfo）与档案信息背书。
// ============================================
let USER_PROFILES = [];      // 当前用户应急档案列表
let currentProfileId = null; // 本次选中的档案 id

function currentProfile() {
    return USER_PROFILES.find(p => String(p.id) === String(currentProfileId)) || null;
}

// 占位符替换：{{address}} {{contact}} {{contactPhone}} {{bloodType}} {{allergies}} ...
function fillVars(text) {
    if (!text) return text;
    const p = currentProfile();
    if (!p) return String(text);
    const map = {
        name: p.real_name || '伤者',
        relation: p.relation || '',
        age: p.age ? p.age + '岁' : '',
        bloodType: p.blood_type || '未知',
        allergies: p.allergies || '',
        diseases: p.diseases || '',
        medication: p.medication || '',
        address: p.address || '（档案未填住址，请报现场位置）',
        idCard: p.id_card || '',
        contact: p.emergency_contact || '紧急联系人',
        contactPhone: p.emergency_phone || '电话未填写',
        gestationalWeek: p.gestational_week || '未填写',
        isPregnant: p.gestational_week ? '是' : '否',
        isElder: p.is_elder ? '是' : '否'
    };
    return String(text).replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => (k in map ? map[k] : m));
}

// 身份特征识别 → 徽章 + 每步专属提醒（纯前端规则，断网照常生效）
// 命中身份 + 当前卡片时，在每一步下方动态给出差异化提醒，而不是只在第 1 步堆一段资料。
function profileBadges(p) {
    if (!p) return [];
    const b = [];
    if (p.gestational_week) b.push(`🤰 孕${p.gestational_week}`);
    if (p.is_elder) b.push(`👴 ${p.age || ''}岁老人`);
    if (/利伐沙班|华法林|阿司匹林|氯吡格雷|抗凝|抗血小板/.test(p.medication || '')) b.push('💊 抗凝用药');
    if (/糖尿病/.test(p.diseases || '')) b.push('🩺 糖尿病');
    if (/心脏|冠心病|心梗|心衰|心律失常/.test(p.diseases || '')) b.push('❤️ 心脏病史');
    if (/高血压/.test(p.diseases || '')) b.push('🩸 高血压');
    if (p.allergies) b.push('⚠️ 有过敏史');
    return b;
}

const PROFILE_HINTS = [
    {
        id: 'pregnant',
        match: p => !!p.gestational_week,
        cards: ['coma', 'choking', 'bleeding', 'fire', 'earthquake', 'drowning', 'electric', 'burn', 'stroke', 'heatstroke', 'gas_poison', 'snakebite'],
        warn: false,
        text: '🤰 孕妇：避免腹部受压，尽量左侧倾斜 / 左侧卧；如需 CPR，按压位置略上移、不要压腹部，并优先拨打 120 说明孕周。'
    },
    {
        id: 'elder',
        match: p => !!p.is_elder,
        cards: ['coma', 'stroke', 'bleeding', 'choking', 'fire', 'earthquake', 'drowning', 'electric', 'burn', 'heatstroke', 'gas_poison'],
        warn: false,
        text: '👴 老人：骨质疏松、耐受差，搬运要轻、避免粗暴搬动； CPR 仍需保证按压深度，并警惕跌倒后髋部 / 头部迟发伤。'
    },
    {
        id: 'anticoagulant',
        match: p => /利伐沙班|华法林|阿司匹林|氯吡格雷|抗凝|抗血小板/.test(p.medication || ''),
        cards: ['stroke', 'coma', 'bleeding', 'earthquake', 'burn', 'choking'],
        warn: true,
        text: '💊 服抗凝 / 抗血小板药：头部撞击、跌倒或出血风险更高，即使当下清醒也应尽快急诊；出血时持续压迫更久并尽快拨 120。'
    },
    {
        id: 'diabetes',
        match: p => /糖尿病/.test(p.diseases || ''),
        cards: ['coma', 'stroke', 'heatstroke', 'gas_poison'],
        warn: false,
        text: '🩺 糖尿病：意识不清要警惕低血糖，别只当成醉酒 / 中暑；清醒且能吞咽可少量补糖，否则不要喂水喂药。'
    },
    {
        id: 'cardiac',
        match: p => /心脏|冠心病|心梗|心衰|心律失常/.test(p.diseases || ''),
        cards: ['coma', 'drowning', 'electric', 'choking', 'heatstroke'],
        warn: true,
        text: '❤️ 心脏病史：突发胸痛、晕厥、呼吸困难要警惕心脏急症，立即拨 120，避免让患者自行走动。'
    },
    {
        id: 'allergy',
        match: p => !!String(p.allergies || '').trim(),
        cards: ['burn', 'snakebite', 'choking', 'gas_poison', 'electric'],
        warn: false,
        text: '⚠️ 过敏史：用药 / 食物 / 接触物前先核对；若出现面部或喉咙肿胀、声音嘶哑、喘不上气，立即拨 120。'
    }
];

function profileHintsFor(cardId) {
    const p = currentProfile();
    if (!p || !cardId) return [];
    return PROFILE_HINTS.filter(h => h.match(p) && h.cards.includes(cardId));
}

// 档案选择条（弹窗头部常驻，切换本次施救对象）
function buildProfileBar() {
    const bar = document.getElementById('cardProfileBar');
    const chips = document.getElementById('cpChips');
    const feed = document.getElementById('cpFeedback');
    if (!bar || !chips) return;
    if (!USER_PROFILES.length) {
        bar.style.display = 'none';
        currentProfileId = null;
        return;
    }
    bar.style.display = 'block';
    let html = `<button class="cp-chip${currentProfileId === null ? ' active' : ''}" onclick="pickProfile(null)">不使用档案</button>`;
    USER_PROFILES.forEach(p => {
        const nm = p.real_name || p.relation || '未命名';
        const icon = p.gestational_week ? '🤰' : (p.is_elder ? '👴' : '👤');
        html += `<button class="cp-chip${String(p.id) === String(currentProfileId) ? ' active' : ''}" onclick="pickProfile(${p.id})">${icon} ${nm}</button>`;
    });
    chips.innerHTML = html;
    const p = currentProfile();
    if (feed) {
        const badges = profileBadges(p);
        feed.innerHTML = p
            ? (badges.length
                ? `<span class="cp-badges">${badges.map(x => `<span class="cp-badge">${escRisk(x)}</span>`).join('')}</span>`
                  + `<span class="cp-tip">按此身份，在相关步骤给出专属提醒</span>`
                : `<span class="cp-tip">已选档案 · 报警信息将自动带入</span>`)
            : '';
        feed.style.display = badges.length || p ? 'flex' : 'none';
    }
}

function pickProfile(id) {
    currentProfileId = id;
    buildProfileBar();
    renderStep();
}

// ============================================
// 我的风险卡片（档案 → 风险识别 → 用户选择生成）
// 生成的卡片持久化到 Custom 系统（模块"风险卡片"，mode=guide）
// 卡片可播放分步引导、编辑、删除；识别到新风险会提示生成。
// ============================================
let CUSTOM_RISK_CARDS = [];   // [{module, folder, entry, card}]

function escRisk(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// 收集已生成的风险卡片（source=risk 或 template_key 以 risk: 开头）
function collectRiskCards() {
    CUSTOM_RISK_CARDS = [];
    ((customData && customData.modules) || []).forEach(m => {
        (m.folders || []).forEach(f => {
            const isRisk = (f.source === 'risk') || (f.template_key || '').startsWith('risk:');
            if (!isRisk) return;
            (f.entries || []).forEach(e => {
                CUSTOM_RISK_CARDS.push({
                    module: m, folder: f, entry: e,
                    card: parseCardData(e.card_data) || {}
                });
            });
        });
    });
    return CUSTOM_RISK_CARDS;
}

// 已生成的风险模板 key 集合（防重复生成）
function generatedRiskKeys() {
    const set = {};
    CUSTOM_RISK_CARDS.forEach(o => {
        const tk = o.folder.template_key || '';
        if (tk) set[tk] = true;
    });
    return set;
}

// 档案 → 全部风险命中（含未生成 / 已生成标记）
function pendingRiskHits() {
    const hits = [];
    USER_PROFILES.forEach(p => {
        const hs = matchProfileRisks(p);
        if (p.is_elder && !hs.some(h => h.rule.key === 'fall')) {
            const fr = RISK_RULES.find(r => r.key === 'fall');
            if (fr) hs.push({ rule: fr, matched: '年龄≥60' });
        }
        hs.forEach(h => {
            const tk = 'risk:' + h.rule.key;
            hits.push({ profile: p, hit: h, tk: tk, generated: !!generatedRiskKeys()[tk] });
        });
    });
    return hits;
}

// 渲染"我的风险卡片"分区
function renderRiskCards() {
    const grid = document.getElementById('gridRisk');
    const sec = document.getElementById('riskSection');
    if (!grid || !sec) return;
    collectRiskCards();

    if (!CUSTOM_RISK_CARDS.length) {
        renderRiskGenHint();
        return;
    }
    sec.style.display = 'block';
    const moreSec = document.getElementById('moreSection');
    if (moreSec) moreSec.style.display = 'block';
    const head = sec.querySelector('.section-head .sec-name');
    if (head) head.textContent = '我的风险卡片';
    const sub = sec.querySelector('.section-head .sec-sub');
    if (sub) sub.textContent = '从应急档案生成 · 可查看 / 编辑 / 删除';

    grid.innerHTML = '';
    CUSTOM_RISK_CARDS.forEach(o => {
        const card = o.card;
        const e = o.entry;
        const nm = o.module ? o.module.name : '';
        const div = document.createElement('div');
        div.className = 'card-item risk-card-item';
        div.onclick = () => playRiskCard(o);
        div.innerHTML = `
            <span class="card-icon">${escRisk(e.icon || card.icon || '⚠️')}</span>
            <div class="card-name">${escRisk(e.title || card.title || '风险卡片')}</div>
            <div class="card-sub">${nm ? '🗂 ' + escRisk(nm) + ' · ' : ''}${e.risk_level ? '风险' + escRisk(e.risk_level) : ''} · ${o.folder.source === 'official' ? '📦 官方模板' : '✏️ 自制'}</div>
            <div class="card-first">第一件事：${escRisk(card.firstAction || '（待补充）')}</div>
            <div class="risk-card-ops">
                <button class="rk-op" title="编辑卡片" onclick="event.stopPropagation();editRiskCard(${e.id})">✏️</button>
                <button class="rk-op del" title="删除卡片" onclick="event.stopPropagation();removeRiskCard(${o.folder.id})">🗑</button>
            </div>`;
        grid.appendChild(div);
    });
}

// 未生成任何卡片时：识别档案风险，提示去生成（用户选择）
function renderRiskGenHint() {
    const sec = document.getElementById('riskSection');
    const grid = document.getElementById('gridRisk');
    const moreSec = document.getElementById('moreSection');
    if (!sec || !grid) return;
    const pending = pendingRiskHits().filter(h => !h.generated);
    if (!pending.length) {
        sec.style.display = 'none';
        if (moreSec) moreSec.style.display = 'none';
        grid.innerHTML = '';
        return;
    }
    sec.style.display = 'block';
    if (moreSec) moreSec.style.display = 'block';
    const head = sec.querySelector('.section-head .sec-name');
    if (head) head.textContent = '家庭风险提示';
    const sub = sec.querySelector('.section-head .sec-sub');
    if (sub) sub.textContent = '根据应急档案识别到风险 · 选择是否生成风险卡片';
    const names = pending.slice(0, 3).map(h => h.hit.rule.risk.title).join('、');
    grid.innerHTML = `
<div class="risk-gen-hint">
    <div class="rgh-title">⚠️ 检测到 ${pending.length} 项风险${pending.length > 3 ? '（' + names + '…）' : '（' + names + '）'}</div>
    <div class="rgh-sub">生成后将放入「✏️ 自定义」面板的「家庭风险卡片」中，可播放分步引导 / 编辑 / 删除。</div>
    <button class="step-btn primary" style="max-width:300px;margin:12px auto 0;display:block;" onclick="openRiskGenFlow()">🧾 选择生成风险卡片</button>
</div>`;
}

// 播放风险卡片（复用引导播放器分步引导）
function playRiskCard(o) {
    const e = o.entry;
    let card = parseCardData(e.card_data);
    if (!card || !card.id) card = fallbackRiskCard(o);
    closeNote();
    closeResource();
    closeOldModal();
    currentCard = card;
    currentIndex = 0;
    currentChoice = null;
    currentScreen = null;
    document.getElementById('cmTitle').innerHTML =
        `<span>${escRisk(e.icon || card.icon || '⚠️')}</span> ${escRisk(e.title || card.title || '风险卡片')}`;
    document.getElementById('cardModalBody').innerHTML = '';
    document.getElementById('cardModal').classList.add('active');
    document.getElementById('cardModalOverlay').classList.add('active');
    buildProfileBar();
    renderStep();
}

// 卡片数据缺失时的兜底（按模板 key 找规则重建）
function fallbackRiskCard(o) {
    const key = (o.folder.template_key || '').replace(/^risk:/, '');
    const rule = RISK_RULES.find(r => r.key === key);
    if (rule) return buildRiskCardData(rule);
    return {
        id: 'risk_unknown', group: 'rescue', icon: o.entry.icon || '⚠️',
        title: o.entry.title || '风险卡片', subtitle: '', firstAction: '内容待补充，请点击「✏️ 编辑」完善。',
        steps: [], donts: [], stopSignal: [], callInfo: '', tips: [], items: [],
        source: ''
    };
}

// ---------- 风险 → 生成卡片（用户选择官方模板 / 自定义） ----------
let riskGenState = [];   // 生成流程中的风险命中列表

function openRiskGenFlow() {
    const pending = pendingRiskHits().filter(h => !h.generated);
    if (!pending.length) {
        alert('当前档案未识别到新的风险，或风险卡片都已生成。');
        return;
    }
    riskGenState = pending;
    renderRiskGenFlow();
}

function renderRiskGenFlow() {
    const list = document.getElementById('riskGenFlowList');
    if (!list) return;
    list.innerHTML = riskGenState.map((o, i) => {
        const r = o.hit.rule.risk;
        const nm = o.profile.real_name || o.profile.relation || '该档案';
        return `
<div class="rgf-row">
    <label class="rgf-check">
        <input type="checkbox" data-i="${i}" checked>
    </label>
    <div class="rgf-body">
        <div class="rgf-title">${r.icon} ${escRisk(r.title)} <span class="rgf-level">风险 ${escRisk(r.level)}</span></div>
        <div class="rgf-sub">👤 ${escRisk(nm)} · 命中「${escRisk(o.hit.matched)}」</div>
        <div class="rgf-src">
            <label><input type="radio" name="src${i}" value="official" checked> 📦 官方模板（推荐数据骨架，可后续编辑）</label>
            <label><input type="radio" name="src${i}" value="custom"> ✏️ 自定义（生成空白卡片自己填）</label>
        </div>
    </div>
</div>`;
    }).join('');
    document.getElementById('riskGenFlowOverlay').classList.add('active');
    document.getElementById('riskGenFlowModal').style.display = 'flex';
}

function closeRiskGenFlow() {
    const o = document.getElementById('riskGenFlowOverlay');
    const m = document.getElementById('riskGenFlowModal');
    if (o) o.classList.remove('active');
    if (m) m.style.display = 'none';
}

function confirmRiskGenFlow() {
    const selected = [];
    document.querySelectorAll('#riskGenFlowList .rgf-row').forEach(row => {
        const cb = row.querySelector('input[type=checkbox]');
        if (!cb || !cb.checked) return;
        const i = parseInt(cb.dataset.i, 10);
        const src = row.querySelector('input[type=radio]:checked');
        selected.push({ idx: i, source: src ? src.value : 'official' });
    });
    if (!selected.length) {
        alert('请至少勾选一项风险');
        return;
    }
    const btn = document.getElementById('rgfOkBtn');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ 生成中…'; }
    generateRiskCards(selected, () => {
        if (btn) { btn.disabled = false; btn.textContent = '✅ 生成卡片'; }
        closeRiskGenFlow();
    });
}

async function generateRiskCards(selected, done) {
    const csrf = getCsrfCookie();
    if (!csrf) { alert('❌ 未检测到登录状态，请先登录！'); return; }
    try {
        // 1. 确保"风险卡片"模块存在（作为存放位置）
        let riskModule = ((customData && customData.modules) || []).find(m => m.name === '风险卡片');
        let moduleId = riskModule ? riskModule.id : null;
        if (!moduleId) {
            const fd = new FormData();
            fd.append('name', '风险卡片');
            const res = await fetch('/api/custom/module/create/', { method: 'POST', body: fd }).then(r => r.json());
            if (res.status !== 'ok') throw new Error(res.error || '创建模块失败');
            moduleId = res.id;
            // 不再额外创建同名空文件夹（历史遗留会在「我的内容」里产生空白文件夹）
        }

        // 2. 逐个生成：文件夹（引导模式）+ 占位条目（官方数据 / 空白）
        let okCount = 0;
        for (const sel of selected) {
            const o = riskGenState[sel.idx];
            const rule = o.hit.rule;
            const r = rule.risk;
            const tk = 'risk:' + rule.key;
            if (generatedRiskKeys()[tk]) continue;   // 防重复

            const fd = new FormData();
            fd.append('name', r.title);
            fd.append('custom_module_id', String(moduleId));
            fd.append('mode', 'guide');
            fd.append('source', sel.source);
            fd.append('template_key', tk);
            const fr = await fetch('/api/custom/folder/create/', { method: 'POST', body: fd }).then(r => r.json());
            if (fr.status !== 'ok') throw new Error(fr.error || '创建卡片失败');

            const efd = new FormData();
            efd.append('folder_id', String(fr.id));
            efd.append('title', r.title);
            efd.append('icon', r.icon);
            efd.append('risk_level', r.level);
            if (sel.source === 'official') {
                // 官方模板：先带规则库骨架数据（详细步骤留待补充）
                efd.append('card_data', JSON.stringify(buildRiskCardData(rule)));
                efd.append('text', (r.tips || []).join('\n'));
            } else {
                // 自定义：空白卡片，仅标题/图标，内容由用户之后编辑
                efd.append('card_data', JSON.stringify({
                    id: 'risk_' + rule.key, group: 'rescue', icon: r.icon, title: r.title,
                    subtitle: '', firstAction: '', callInfo: '', tips: [], donts: [], stopSignal: [],
                    items: [], steps: [], source: '用户自定义（待编辑）'
                }));
                efd.append('text', '');
            }
            const er = await fetch('/api/custom/entry/add/', { method: 'POST', body: efd }).then(r => r.json());
            if (er.status !== 'ok') throw new Error(er.error || '添加卡片失败');
            okCount++;
        }
        await reloadCustomData();
        renderRiskCards();
        if (typeof applyFoldAll === 'function') applyFoldAll();
        if (done) done();
        // 风险卡片归属「自定义」面板：切换过去并滚动到风险卡片区，让用户立刻看到
        if (typeof switchMainTab === 'function') switchMainTab('custom');
        const riskSec = document.getElementById('moreSection');
        if (riskSec) setTimeout(() => riskSec.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
        alert('✅ 已生成 ' + okCount + ' 张风险卡片！已放入「✏️ 自定义」面板的「家庭风险卡片」中，点击卡片可播放分步引导 / 编辑 / 删除。');
    } catch (e) {
        alert('❌ ' + (e.message || '生成失败'));
        if (done) done();
    }
}

function reloadCustomData() {
    // 统一走 loadCustomData，确保全局 customData / window.customData 与界面同步刷新
    if (typeof loadCustomData === 'function') return loadCustomData();
    return fetch('/api/custom/my/')
        .then(r => r.json())
        .then(data => {
            customData = data || { modules: [], folders_by_key: {} };
            window.customData = customData;
        })
        .catch(() => {});
}

// ---------- 编辑 / 删除风险卡片 ----------
let editingEntryId = null;

function editRiskCard(entryId) {
    const o = CUSTOM_RISK_CARDS.find(x => String(x.entry.id) === String(entryId));
    if (!o) return;
    editingEntryId = entryId;
    const e = o.entry;
    const card = o.card || {};
    document.getElementById('reIcon').value = e.icon || card.icon || '⚠️';
    document.getElementById('reTitle').value = e.title || card.title || '';
    document.getElementById('reLevel').value = e.risk_level || card.riskLevel || '中';
    document.getElementById('reFirst').value = card.firstAction || '';
    document.getElementById('reText').value = e.text || (card.tips || []).join('\n');
    document.getElementById('riskEditOverlay').classList.add('active');
    document.getElementById('riskEditModal').style.display = 'flex';
}

function closeRiskEdit() {
    document.getElementById('riskEditOverlay').classList.remove('active');
    document.getElementById('riskEditModal').style.display = 'none';
}

function saveRiskEdit() {
    const o = CUSTOM_RISK_CARDS.find(x => String(x.entry.id) === String(editingEntryId));
    if (!o) return;
    const card = o.card || {};
    const icon = document.getElementById('reIcon').value.trim() || '⚠️';
    const title = document.getElementById('reTitle').value.trim();
    const level = document.getElementById('reLevel').value;
    const first = document.getElementById('reFirst').value.trim();
    const text = document.getElementById('reText').value.trim();
    if (!title) { alert('标题不能为空'); return; }

    const newCard = Object.assign({}, card, {
        icon: icon,
        title: title,
        riskLevel: level,
        firstAction: first || card.firstAction || '',
        source: '用户编辑 · ' + (card.source || '')
    });

    const params = new URLSearchParams();
    params.append('id', String(editingEntryId));
    params.append('icon', icon);
    params.append('title', title);
    params.append('risk_level', level);
    params.append('text', text);
    params.append('card_data', JSON.stringify(newCard));
    fetch('/api/custom/entry/edit/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-CSRFToken': getCsrfCookie() },
        body: params.toString()
    }).then(r => r.json().catch(() => null)).then(data => {
        if (!data || data.status !== 'ok') { alert('❌ ' + ((data && data.error) || '保存失败')); return; }
        closeRiskEdit();
        alert('✅ 已保存');
        reloadCustomData().then(() => renderRiskCards());
    }).catch(() => alert('❌ 网络错误，请重试'));
}

function removeRiskCard(folderId) {
    if (!confirm('确定删除这张风险卡片吗？删除后档案重新识别可再次生成。')) return;
    const fd = new FormData();
    fd.append('type', 'folder');
    fd.append('id', String(folderId));
    fetch('/api/custom/delete/', { method: 'POST', body: fd })
        .then(r => r.json())
        .then(res => {
            if (res.status !== 'ok') {
                // 内容已被删（重复点击/多标签页）时静默刷新自愈，避免界面残留旧卡片
                if (res.error === '内容不存在') {
                    reloadCustomData().then(() => renderRiskCards());
                    return;
                }
                alert(res.error || '删除失败');
                return;
            }
            reloadCustomData().then(() => renderRiskCards());
        })
        .catch(() => alert('网络错误，请重试'));
}

function getCsrfCookie() {
    const m = document.cookie.match(/csrftoken=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : null;
}

// ---------- 急救手册（页面级资料） ----------
// 内容源在 folderContents.js 的 folderConfig['guides']；
// 供"紧急引导"主页顶部《急救手册》整页阅读，也供各卡资源按钮复用。
function renderGuides() {
    const grid = document.getElementById('gridGuides');
    if (!grid || !folderConfig || !folderConfig.guides) return;
    grid.innerHTML = '';
    folderConfig.guides.forEach(g => {
        if (g.cardOnly) return;   // 只作某张卡的卡片级资料，不进通用急救手册
        const div = document.createElement('button');
        div.className = 'card-item guide-card-item';
        div.onclick = () => openGuide(g);
        div.innerHTML = `
            <span class="card-icon">${g.icon}</span>
            <div class="card-name">${g.label}</div>
            <div class="card-sub">长文详解 · 点开读全文</div>
            <div class="card-first">全站急救通用 · 随时可查</div>`;
        grid.appendChild(div);
    });
}

// 打开《急救手册》全文阅读弹窗（独立全宽弹窗，不依赖卡片播放）
function openGuide(g) {
    if (!g) return;
    const t = document.getElementById('guideTitle');
    const b = document.getElementById('guideBody');
    if (t) t.innerHTML = `<span>${g.icon}</span> ${g.label}`;
    if (b) b.innerHTML = fillVars(g.content || '<p style="color:#94a3b8;">内容整理中…</p>');
    const m = document.getElementById('guideModal');
    const o = document.getElementById('guideOverlay');
    if (m) m.classList.add('active');
    if (o) o.classList.add('active');
    if (b) b.scrollTop = 0;
}

function closeGuide() {
    const m = document.getElementById('guideModal');
    const o = document.getElementById('guideOverlay');
    if (m) m.classList.remove('active');
    if (o) o.classList.remove('active');
}

// ---------- 渲染卡片主页（数据驱动） ----------
function renderCardHome() {
    const grids = {
        rescue: document.getElementById('gridRescue'),
        evac: document.getElementById('gridEvac')
    };
    if (!grids.rescue || !grids.evac) return;

    // 分区标题
    for (const g of Object.keys(CARD_GROUPS)) {
        const head = document.getElementById('head_' + g);
        if (head) {
            const iconEl = head.querySelector('.sec-icon');
            const nameEl = head.querySelector('.sec-name');
            const subEl = head.querySelector('.sec-sub');
            if (iconEl) iconEl.textContent = CARD_GROUPS[g].icon;
            if (nameEl) nameEl.textContent = CARD_GROUPS[g].name;
            if (subEl) subEl.textContent = CARD_GROUPS[g].sub;
        }
    }

    // 按数据渲染卡片
    for (const key of Object.keys(RESCUE_CARDS)) {
        const card = RESCUE_CARDS[key];
        const grid = grids[card.group];
        if (!grid) continue;
        const div = document.createElement('button');
        div.className = 'card-item';
        div.onclick = () => startCard(card.id);
        div.innerHTML = `
            <span class="card-icon">${card.icon}</span>
            <div class="card-name">${card.title}</div>
            <div class="card-sub">${card.subtitle}</div>
            <div class="card-first">第一步：${card.firstAction}</div>`;
        grid.appendChild(div);
    }
}

// ---------- 分类切换（手机端用） ----------
function switchGroup(g) {
    document.querySelectorAll('.group-tab').forEach(t => {
        t.classList.toggle('active', t.dataset.g === g);
    });
    document.querySelectorAll('.card-section').forEach(s => {
        // "更多工具""急救手册"分区不归属分类，始终显示
        s.classList.toggle('active', s.dataset.g === g || s.dataset.g === 'more' || s.dataset.g === 'guides');
    });
}

// ---------- 进入卡片（弹窗播放） ----------
function startCard(id) {
    // 先关闭可能残留的子弹窗，避免内容串台
    closeNote();
    closeResource();
    closeOldModal();
    currentCard = RESCUE_CARDS[id];
    if (!currentCard) return;
    currentIndex = 0;
    currentChoice = null;
    currentScreen = null;
    document.getElementById('cmTitle').innerHTML =
        `<span>${currentCard.icon}</span> ${currentCard.title}`;
    // 清空上次播放的残留内容
    document.getElementById('cardModalBody').innerHTML = '';
    document.getElementById('cardModal').classList.add('active');
    document.getElementById('cardModalOverlay').classList.add('active');
    buildProfileBar();
    renderStep();
}

// ---------- 按当前选择构建全部屏 ----------
function buildScreens() {
    const card = currentCard;
    const screens = [];
    screens.push({ type: 'first' });
    // 有些卡片没有通用步骤（直接进入情况选择，如哽住），steps 可能不存在
    (card.steps || []).forEach(s => screens.push({ type: 'step', s }));
    if (card.choice) {
        screens.push({ type: 'choice' });
        if (currentChoice) {
            (card.branchSteps[currentChoice] || []).forEach(s => screens.push({ type: 'step', s }));
        }
    }
    screens.push({ type: 'summary' });
    return screens;
}

// ---------- 渲染当前屏 ----------
function renderStep() {
    const card = currentCard;
    const screens = buildScreens();
    currentScreen = screens[currentIndex] || screens[screens.length - 1];
    const c = document.getElementById('cardModalBody');

    let html = '';

    // 卡片级资料入口（整张卡通用的设施/清单，如灭火器、应急包）
    if (card.resources && card.resources.length) {
        html += `<div class="card-resources">`;
        card.resources.forEach(r => {
            html += `<button class="res-btn" onclick="showResource('${r.key}')">${r.btn}</button>`;
        });
        html += `</div>`;
    }

    // 进度条 + 第几步
    const total = screens.length;
    const pct = Math.round(((currentIndex + 1) / total) * 100);
    html += `<div class="step-progress"><div class="step-progress-bar" style="width:${pct}%"></div></div>`;
    html += `<div class="step-count">第 ${currentIndex + 1} / ${total} 步</div>`;

    const cur = currentScreen;

    if (cur.type === 'first') {
        html += `<div class="step-screen first-action">
            <div class="step-tag">第 1 件事 · 先做这个</div>
            <div class="step-title-big">${fillVars(card.firstAction)}</div>
        </div>`;
        // 卡片顶部醒目提示（如昏迷卡：倒地猝死也归这里，先别慢慢分辨）
        if (card.alert) {
            html += `<div class="first-alert">
                <div class="fa-title">${card.alert.title}</div>
                ${card.alert.html}
            </div>`;
        }
        // 档案信息背书：血型 / 过敏史 / 病史 / 用药 + 120报警地址联系人（身份专属提醒见每步末尾）
        const p = currentProfile();
        if (p) {
            const bits = [];
            if (p.blood_type) bits.push(`🩸 血型 ${p.blood_type}`);
            if (p.allergies) bits.push(`⚠️ 过敏：${p.allergies}`);
            if (p.diseases) bits.push(`💊 病史：${p.diseases}`);
            if (p.medication) bits.push(`🩹 用药：${p.medication}`);
            if (bits.length) html += `<div class="cp-strip">${bits.join('<br>')}</div>`;
            if (card.callInfo) html += `<div class="cp-call">📞 ${fillVars(card.callInfo)}</div>`;
        }
    } else if (cur.type === 'step') {
        const s = cur.s;
        html += `<div class="step-screen">
            <div class="step-head-row">
                <div class="step-no">${currentIndex}</div>
                <div class="step-title-big">${fillVars(s.title)}</div>
                <button class="note-dot" onclick="showNote()" title="点击查看本步骤的补充说明">? 补充说明</button>
            </div>
            <div class="step-desc">${fillVars(s.desc)}</div>
        </div>`;
    } else if (cur.type === 'choice') {
        // 情况选择屏：点选项进入对应分支
        html += `<div class="step-screen choice-screen">
            <div class="step-tag">👇 先选你的情况</div>
            <div class="choice-question">${fillVars(card.choice.question)}</div>`;
        card.choice.options.forEach(o => {
            html += `<button class="choice-opt" onclick="selectBranch('${o.id}')">
                <span class="choice-icon">${o.icon}</span>
                <span class="choice-label">${fillVars(o.label)}</span>
                <span class="choice-arrow">→</span>
            </button>`;
        });
        html += `</div>`;
    } else {
        // 总结屏：禁忌 + 停手信号 + 来源
        html += `<div class="step-screen">
            <div class="step-tag done">✅ 流程已完成</div>
            <div class="donts-box">
                <div class="box-title">🚫 千万不要做</div>
                <ul>${card.donts.map(d => `<li>${fillVars(d)}</li>`).join('')}</ul>
            </div>
            <div class="stop-box">
                <div class="box-title">🏁 什么时候停手</div>
                <ul>${card.stopSignal.map(d => `<li>${fillVars(d)}</li>`).join('')}</ul>
            </div>
            <div class="source-line">📚 内容来源：${fillVars(card.source)}</div>
        </div>`;
    }

    // 身份专属提醒：贯穿每一步，按「档案身份 × 当前卡片」动态显示
    const hints = profileHintsFor(currentCard && currentCard.id);
    if (hints.length) {
        html += `<div class="ph-list">`;
        hints.forEach(h => {
            html += `<div class="ph-item${h.warn ? ' warn' : ''}">${escRisk(h.text)}</div>`;
        });
        html += `</div>`;
    }

    // 底部导航
    html += `<div class="step-nav">`;
    if (currentIndex === 0) {
        html += `<button class="step-btn ghost" onclick="closeCardModal()">← 返回列表</button>`;
    } else {
        html += `<button class="step-btn ghost" onclick="prevStep()">← 上一步</button>`;
    }
    if (cur.type !== 'choice' && currentIndex < total - 1) {
        html += `<button class="step-btn primary" onclick="nextStep()">下一步 →</button>`;
    } else if (cur.type === 'choice') {
        // 选择屏不提供下一步，只能选选项
    } else {
        html += `<button class="step-btn primary" onclick="closeCardModal()">完成 ✓</button>`;
    }
    html += `</div>`;

    c.innerHTML = html;
    c.scrollTop = 0;
}

function nextStep() { currentIndex++; renderStep(); }
function prevStep() { currentIndex--; renderStep(); }

// 选择分支
function selectBranch(optionId) {
    currentChoice = optionId;
    currentIndex++;   // 进入分支第一屏
    renderStep();
}

function closeCardModal() {
    closeNote();
    closeResource();
    closeOldModal();
    document.getElementById('cardModal').classList.remove('active');
    document.getElementById('cardModalOverlay').classList.remove('active');
    document.getElementById('cardModalBody').innerHTML = '';
    currentCard = null;
    currentChoice = null;
    currentIndex = 0;
    currentScreen = null;
}

// ---------- 卡片级资料弹窗（独立弹窗，显示在播放弹窗最上层） ----------
function showResource(key) {
    const card = currentCard;
    if (!card) return;
    const r = (card.resources || []).find(x => x.key === key);
    if (!r) return;

    let body = '';
    if (r.folderKey && r.folderId) {
        const folders = folderConfig[r.folderKey] || [];
        const f = folders.find(x => String(x.id) === String(r.folderId));
        body = f ? f.content : '<p style="color:#94a3b8;">内容未找到</p>';
    } else if (r.html) {
        body = r.html;
    } else {
        body = `<div class="note-empty">
            <div style="font-size:26px;margin-bottom:8px;">📦</div>
            该资料的正文待补充<br>
            <span style="font-size:12px;color:#cbd5e1;">（在 rescueCards.js 的 resources 里填入 html 或 folderKey/folderId 即可显示）</span>
        </div>`;
    }

    document.getElementById('resTitle').innerHTML =
        `${card.icon} ${r.title || card.title}`;
    document.getElementById('resBody').innerHTML = fillVars(body);
    document.getElementById('resModal').classList.add('active');
    document.getElementById('resOverlay').classList.add('active');
}

function closeResource() {
    const m = document.getElementById('resModal');
    const o = document.getElementById('resOverlay');
    if (m) m.classList.remove('active');
    if (o) o.classList.remove('active');
}

// 关闭旧版文件夹内容弹窗（self_rescue / custom_rescue 共用，防止残留遮挡）
function closeOldModal() {
    const ca = document.getElementById('folderContent');
    const mo = document.getElementById('modalOverlay');
    if (ca) ca.classList.remove('active');
    if (mo) mo.classList.remove('active');
}

// ---------- 步骤补充说明弹窗（点击步骤旁的 ? 符号） ----------
function showNote() {
    const cur = currentScreen;
    if (!cur || cur.type !== 'step' || !cur.s) return;
    const s = cur.s;
    const card = currentCard;

    document.getElementById('noteTitle').textContent =
        `${card.icon} ${card.title} · ${s.title}`;
    const body = document.getElementById('noteBody');

    if (s.detail) {
        let content = '';
        if (s.detail.folderKey && s.detail.folderId) {
            const folders = folderConfig[s.detail.folderKey] || [];
            const f = folders.find(x => String(x.id) === String(s.detail.folderId));
            content = f ? f.content : '<p style="color:#94a3b8;">内容未找到</p>';
        } else if (s.detail.html) {
            content = s.detail.html;
        }
        body.innerHTML = fillVars(content);
    } else {
        // 位置空出来：后续在 rescueCards.js 该步骤加 detail 后自动显示
        body.innerHTML = `<div class="note-empty">
            <div style="font-size:26px;margin-bottom:8px;">📝</div>
            该步骤的补充说明待完善<br>
            <span style="font-size:12px;color:#cbd5e1;">（在 rescueCards.js 对应步骤添加 detail 字段即可显示）</span>
        </div>`;
    }

    document.getElementById('noteModal').classList.add('active');
    document.getElementById('noteOverlay').classList.add('active');
}

function closeNote() {
    document.getElementById('noteModal').classList.remove('active');
    document.getElementById('noteOverlay').classList.remove('active');
}

// ---------- 深链打开（知识库等页面点进来自动展开对应内容） ----------
// 支持：/?card=coma     打开引导卡
//       ?guide=cpr_aed  打开急救手册全文
//       ?folder=plants  打开图鉴 / 我的自定义文件夹
function handleHomeDeepLink() {
    const q = new URLSearchParams(location.search);
    const cardId = q.get('card');
    const guideId = q.get('guide');
    const folderId = q.get('folder');
    if (cardId && RESCUE_CARDS[cardId]) {
        setTimeout(() => startCard(cardId), 250);
    } else if (guideId && typeof folderConfig !== 'undefined' && folderConfig.guides) {
        const g = folderConfig.guides.find(x => String(x.id) === String(guideId));
        if (g) setTimeout(() => openGuide(g), 250);
    } else if (folderId) {
        setTimeout(() => openFolderAny(String(folderId)), 250);
    }
    if (cardId || guideId || folderId) {
        history.replaceState(null, '', location.pathname);
    }
}

// ---------- 页面加载 ----------
document.addEventListener('DOMContentLoaded', () => {
    // 各块互相隔离，避免任一渲染异常导致后面逻辑（含 URL 深链展开）全部中断
    try { renderCardHome(); } catch (e) { console.error('卡片首页渲染失败', e); }
    try { renderGuides(); } catch (e) { console.error('急救手册渲染失败', e); }
    try { switchGroup('rescue'); } catch (e) { console.error('分组切换初始化失败', e); } // 默认"伤员急救"
    try { if (typeof initMainControls === 'function') initMainControls(); } catch (e) { console.error('主页控件初始化失败', e); }

    // 加载应急档案（供卡片变量注入）+ 自定义内容（供风险卡片渲染）
    Promise.all([
        fetch('/api/profile/list/').then(res => res.ok ? res.json() : []).catch(() => []),
        fetch('/api/custom/my/').then(res => res.ok ? res.json() : { modules: [], folders_by_key: {} }).catch(() => ({ modules: [], folders_by_key: {} }))
    ]).then(([profiles, custom]) => {
        USER_PROFILES = Array.isArray(profiles) ? profiles : [];
        customData = custom || { modules: [], folders_by_key: {} };
        window.customData = customData;
        try { buildProfileBar(); renderRiskCards(); }
        catch (e) { console.error('风险卡片渲染失败，已跳过', e); }
        try { if (typeof applyFoldAll === 'function') applyFoldAll(); } catch (e) { console.error(e); }

        // URL 参数：知识库点入 → 自动展开对应卡片 / 手册 / 图鉴
        // 与上面的渲染互相隔离：即使风险卡片/档案有异常，也不影响深链展开
        try { handleHomeDeepLink(); }
        catch (e) { console.error('深链展开失败', e); }

        // URL 参数：?openRiskGen=1 → 档案页跳转过来，自动打开风险生成流程
        const q = new URLSearchParams(location.search);
        if (q.get('openRiskGen') === '1') {
            setTimeout(() => { try { openRiskGenFlow(); } catch (e) { console.error(e); } }, 350);
            history.replaceState(null, '', location.pathname);
        }
    });
});
