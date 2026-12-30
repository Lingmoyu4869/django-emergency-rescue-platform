// ============================================
// 应急预案备忘录（memo）逻辑
// 列表 / 增删改查 / 搜索 / 地震预警演示 / 应急档案
// mtype: memo=备忘录 / profile=家人档案（健康问卷，急救卡片联动）
//        company=公司(场所)档案（逃生预案，地震/火灾预警联动）
// ============================================

function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

const csrftoken = getCookie('csrftoken');

// 推荐场景规则在 recommend_rules.js（RECOMMEND_SCENES / matchScenes）

// HTML 转义（防止用户输入 XSS）
function escapeHtml(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// 档案表单字段 id → 后端字段名
const P_FIELDS = {
    pRealName: 'real_name',
    pRelation: 'relation',
    pAge: 'age',
    pBloodType: 'blood_type',
    pAllergies: 'allergies',
    pDiseases: 'diseases',
    pMedication: 'medication',
    pAddress: 'address',
    pIdCard: 'id_card',
    pContact: 'emergency_contact',
    pPhone: 'emergency_phone',
    pGestationalWeek: 'gestational_week'
};

// 是否孕妇切换：展开/收起孕周输入；选"否"时清空孕周，避免脏数据
function togglePregnantBox() {
    const yes = document.getElementById("pIsPregnant").value === '1';
    const box = document.getElementById("pGestationalBox");
    const week = document.getElementById("pGestationalWeek");
    if (box) box.style.display = yes ? '' : 'none';
    if (!yes && week) week.value = '';
}

// 公司档案表单输入框 id（cName→title、cAddress→address，其余拼进 todo 逐行存储）
const C_INPUTS = ['cName', 'cAddress', 'cFloor', 'cExit', 'cRoute', 'cMeet', 'cNote'];

// 公司档案逃生预案 → todo 文本（每行一个要点，供地震预警演示整段读出）
function buildCompanyTodo() {
    const rows = [
        { icon: '🏢', label: '所在', id: 'cFloor' },
        { icon: '🚪', label: '安全出口', id: 'cExit' },
        { icon: '🧭', label: '逃生路线', id: 'cRoute' },
        { icon: '📍', label: '集合点', id: 'cMeet' }
    ];
    return rows.map(r => {
        const v = (document.getElementById(r.id).value || '').trim();
        return v ? r.icon + ' ' + r.label + '：' + v : '';
    }).filter(Boolean).join('\n');
}

// 把 todo 文本解析回公司表单（编辑回显用）
function companyTodoValues(todo) {
    const out = { floor: '', exit: '', route: '', meet: '' };
    ((todo || '').split('\n')).forEach(line => {
        const i = line.indexOf('：');
        if (i < 0) return;
        const head = line.slice(0, i).trim();
        const val = line.slice(i + 1).trim();
        if (head.endsWith('所在')) out.floor = val;
        else if (head.endsWith('安全出口')) out.exit = val;
        else if (head.endsWith('逃生路线')) out.route = val;
        else if (head.endsWith('集合点')) out.meet = val;
    });
    return out;
}

function setCompanyFormValues(item) {
    const v = companyTodoValues(item.todo);
    document.getElementById('cName').value = item.title || '';
    document.getElementById('cAddress').value = item.address || '';
    document.getElementById('cFloor').value = v.floor;
    document.getElementById('cExit').value = v.exit;
    document.getElementById('cRoute').value = v.route;
    document.getElementById('cMeet').value = v.meet;
    document.getElementById('cNote').value = item.custom || '';
}

let currentTitle = "";
let currentId = null;       // 当前编辑条目的 id
let currentMtype = 'memo';  // memo / profile / company
let catFilter = '';         // 当前分类过滤：''=全部 / memo / profile / company

// 应急清单（待办）
let checklists = [];        // 当前用户的全部清单
let curChecklist = null;    // 弹窗中正在查看的清单
let newItems = [];          // 新建清单时暂存的物品行
let uploadedAtts = [];      // 档案已上传附件 [{id,url,name}]
let pendingFiles = [];      // 新建档案未保存时暂存的待上传图片

window.onload = function () {
    loadMemoList();
    loadChecklists();
};

// ---------- 列表渲染 ----------
function itemHtml(item) {
    const isProfile = item.mtype === 'profile';
    const isCompany = item.mtype === 'company';
    const badge = isProfile
        ? '<span class="type-badge profile">👪 家人档案</span>'
        : isCompany
            ? '<span class="type-badge company">🏢 公司档案</span>'
            : '<span class="type-badge memo">📋 备忘录</span>';

    let meta = '';
    if (isProfile) {
        const nm = item.real_name || item.relation || '未命名';
        const incomplete = !item.real_name || !item.blood_type || !item.emergency_phone;
        const tags = [`<span class="tag">${nm}</span>`];
        if (item.is_elder) tags.push('<span class="tag elder">👴 老人</span>');
        if (item.blood_type) tags.push(`<span class="tag">🩸 ${item.blood_type}</span>`);
        if ((item.attachments || []).length) tags.push(`<span class="tag">📷 ${item.attachments.length}张</span>`);
        if (incomplete) tags.push('<span class="tag incomplete">未完善</span>');
        meta = `<div class="profile-meta">${tags.join('')}</div>`;
    } else if (isCompany) {
        const tags = [];
        if (item.address) tags.push(`<span class="tag">📍 ${escapeHtml(item.address.length > 16 ? item.address.slice(0, 16) + '…' : item.address)}</span>`);
        if (item.todo) tags.push('<span class="tag">🚪 已填逃生预案</span>');
        if (item.custom) tags.push('<span class="tag">📝 补充</span>');
        if (!item.todo) tags.push('<span class="tag incomplete">逃生预案未完善</span>');
        meta = `<div class="profile-meta">${tags.join('')}</div>`;
    }

    const time = item.created_at
        ? `<div style="font-size:11px;color:#94a3b8;margin-top:4px;">🕐 ${item.created_at}</div>`
        : '';

    // 关联清单徽标（点 🧾 直接弹清单，不进编辑页）
    const clChips = (item.checklists || []).map(cl => `
        <span class="cl-chip" onclick="event.stopPropagation();openChecklist(${cl.id})" title="查看应急清单">
            🧾 ${cl.done}/${cl.total}
        </span>`).join('');

    return `
<div class="memo-item" onclick="openDetail(${item.id})">
    <div style="flex:1;min-width:0;">
        <div style="display:flex;align-items:center;gap:8px;">
            <div class="memo-item-title">${isProfile ? (item.real_name || item.relation || '未命名') : item.title}</div>
            ${badge}${clChips}
        </div>
        ${meta}${time}
    </div>
    <div class="memo-item-arrow">→</div>
</div>`;
}

// 引导横幅：按缺哪种档案渲染对应文案与按钮（家人 / 公司各自引导）
function updateGuideBanner(hasProfile, hasCompany) {
    const banner = document.getElementById('guideBanner');
    const text = document.getElementById('guideText');
    const act = document.getElementById('guideActions');
    if (!banner || !text || !act) return;
    if (hasProfile && hasCompany) { banner.style.display = 'none'; return; }
    banner.style.display = 'flex';

    let msg = '', btns = '';
    if (!hasProfile && !hasCompany) {
        msg = '🧭 <b>还没有任何应急档案</b> —— 建议两类都填：<b>家人档案</b>让急救卡片带出健康信息，<b>公司档案</b>让地震 / 火灾预警带出逃生路线。<br>家里最熟的是人，公司最熟的是逃生路线——提前查好，遇事不慌。';
        btns = '<button class="guide-btn profile" onclick="chooseType(\'profile\')">👪 填家人档案</button>'
            + '<button class="guide-btn company" onclick="chooseType(\'company\')">🏢 填公司档案</button>';
    } else if (!hasProfile) {
        msg = '👪 <b>还差「家人档案」</b> —— 急救卡片（脑卒中 / 哽住 / 大出血…）会自动带出家人的住址、血型、过敏史与紧急联系人。';
        btns = '<button class="guide-btn profile" onclick="chooseType(\'profile\')">👪 立即填写 →</button>';
    } else {
        msg = '🏢 <b>还差「公司档案」</b> —— 公司逃生路线通常最不熟。填好后，点右上角 🚨 选「🏢 我在公司」即可用你的路线做地震预警演练。';
        btns = '<button class="guide-btn company" onclick="chooseType(\'company\')">🏢 立即填写 →</button>';
    }
    text.innerHTML = msg;
    act.innerHTML = btns;
}

function renderList(data) {
    const list = document.getElementById("memoList");
    list.innerHTML = "";

    // 引导横幅：家人 / 公司档案缺哪种就提示哪种
    const hasProfile = data.some(x => x.mtype === 'profile');
    const hasCompany = data.some(x => x.mtype === 'company');
    updateGuideBanner(hasProfile, hasCompany);

    // 同步横向分类标签高亮
    document.querySelectorAll('.cat-tab').forEach(b =>
        b.classList.toggle('active', b.dataset.mtype === catFilter));

    // 按当前分类过滤
    const items = catFilter ? data.filter(x => x.mtype === catFilter) : data;

    if (!items.length) {
        const tip = data.length
            ? "该分类下暂无内容"
            : "暂无内容，点击右上角➕添加";
        list.innerHTML = `<div style='text-align:center;color:#94a3b8;padding:20px'>${tip}</div>`;
    } else {
        items.forEach(x => { list.innerHTML += itemHtml(x); });
    }

    // 档案风险提示：统计全部档案识别出的风险 → 更新顶部提示条 + 红星星
    MEMO_PROFILES = data.filter(x => x.mtype === 'profile');
    updateRiskBanner();
}

// ---------- 档案页风险提示（顶部提示条 + 红星星，跳转紧急引导生成卡片） ----------
let MEMO_PROFILES = [];    // 档案列表（供风险识别）

// 刷新风险提示：有"未生成卡片"的风险 → 显示提示条和红星星。
// 点击过红星星/提示条后视为"已提醒"，不再提示；出现新风险时才重新提醒。
let LAST_PENDING_RISKS = [];   // 最近一次统计的未生成风险（供点击时记录）

// 计算"识别到但未生成卡片"的风险列表
function calcPendingRisks(custom) {
    const gen = {};
    ((custom && custom.modules) || []).forEach(m => {
        (m.folders || []).forEach(f => {
            const tk = f.template_key || '';
            if (tk && (f.source === 'risk' || tk.startsWith('risk:'))) gen[tk] = true;
        });
    });
    const pending = [];
    MEMO_PROFILES.forEach(p => {
        const hs = matchProfileRisks(p);
        if (p.is_elder && !hs.some(h => h.rule.key === 'fall')) {
            const fr = RISK_RULES.find(r => r.key === 'fall');
            if (fr) hs.push({ rule: fr, matched: '年龄≥60' });
        }
        hs.forEach(h => {
            if (!gen['risk:' + h.rule.key]) pending.push({ profile: p, hit: h });
        });
    });
    return pending;
}

function updateRiskBanner() {
    const banner = document.getElementById('riskBanner');
    const star = document.getElementById('riskStar');
    if (!banner || !star) return;
    fetch('/api/custom/my/')
        .then(r => r.json())
        .then(custom => {
            const pending = calcPendingRisks(custom);
            LAST_PENDING_RISKS = pending;
            // 已点击过星星/提示条：当前风险与上次提醒一致（无新增）→ 不再提示
            let reminded = [];
            try { reminded = JSON.parse(localStorage.getItem('riskReminded') || '[]'); } catch (e) { reminded = []; }
            const cur = pending.map(x => x.hit.rule.key).sort();
            const old = (Array.isArray(reminded) ? reminded : []).map(String).sort();
            const noNew = cur.length > 0 && old.length === cur.length && old.every((k, i) => k === cur[i]);
            renderRiskBanner(noNew ? 0 : pending.length, pending);
        })
        .catch(() => { renderRiskBanner(0, []); });
}

function renderRiskBanner(n, pending) {
    const banner = document.getElementById('riskBanner');
    const star = document.getElementById('riskStar');
    const num = document.getElementById('rsNum');
    if (!banner || !star) return;
    if (!n) {
        banner.style.display = 'none';
        star.style.display = 'none';
        return;
    }
    // 顶部提示条
    const names = pending.slice(0, 3).map(x => x.hit.rule.risk.title).join('、');
    document.getElementById('riskBannerText').innerHTML =
        `<b>检测到 ${n} 项风险：${names}${n > 3 ? '…' : ''}</b><br>点击前往「紧急引导」，选择是否生成风险卡片（官方模板 / 自定义）`;
    banner.style.display = 'flex';
    // 红星星（常驻提醒：即使没点提示条，标题旁也一直有）
    star.style.display = 'inline-flex';
    if (num) num.textContent = n;
}

// 跳转到紧急引导页并自动打开风险生成流程；点击即视为"已提醒"，之后不再提示
function goRiskGen() {
    try {
        localStorage.setItem('riskReminded', JSON.stringify(LAST_PENDING_RISKS.map(x => x.hit.rule.key)));
    } catch (e) {}
    window.location.href = '/self-rescue/?openRiskGen=1';
}

function loadMemoList() {
    fetch("/api/list/")
        .then(res => {
            if (!res.ok) {
                throw new Error('Network response was not ok');
            }
            return res.json();
        })
        .then(data => renderList(data))
        .catch(err => {
            console.error('加载列表失败:', err);
            document.getElementById("memoList").innerHTML =
                "<div style='text-align:center;color:#ef4444;padding:20px'>加载失败，请刷新页面或重新登录</div>";
        });
}

// 横向分类切换（''=全部 / memo / profile）
function switchCat(mtype) {
    catFilter = mtype;
    loadMemoList();
}

// ---------- 新增：类型选择 ----------
function openAddChooser() {
    document.getElementById("typeModal").style.display = "flex";
}

function closeTypeModal() {
    document.getElementById("typeModal").style.display = "none";
}

function chooseType(mtype) {
    closeTypeModal();
    openAdd(mtype);
}

// ---------- 打开表单（新增或编辑） ----------
function openAdd(mtype) {
    currentId = null;
    currentMtype = mtype;
    const titleMap = { profile: '👪 新建家人档案', company: '🏢 新建公司档案', memo: '新建备忘录' };
    document.getElementById("detailTitle").innerText = titleMap[mtype] || '新建内容';

    // 备忘录字段
    document.getElementById("title").value = "";
    document.getElementById("todoInput").value = "";
    document.getElementById("customInput").value = "";
    document.getElementById("recommendFloat").style.display = "none";

    // 家人档案字段
    Object.keys(P_FIELDS).forEach(id => { document.getElementById(id).value = ""; });
    document.getElementById("pIsPregnant").value = "";
    togglePregnantBox();
    uploadedAtts = [];
    pendingFiles = [];
    renderAttachPreview();
    updateRiskBox();

    // 公司档案字段
    C_INPUTS.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = "";
    });

    toggleFormByType(mtype);
    document.getElementById("memoList").style.display = "none";
    document.getElementById("memoDetail").style.display = "block";
}

function openDetail(id) {
    fetch(`/api/get/?id=${id}`)
        .then(res => {
            if (!res.ok) {
                throw new Error('Network response was not ok');
            }
            return res.json();
        })
        .then(data => {
            currentId = data.id;
            currentMtype = data.mtype;
            const headMap = {
                profile: "👪 家人档案 · " + (data.real_name || data.relation || "未命名"),
                company: "🏢 公司档案 · " + (data.title || ""),
                memo: (data.title || "") + " 备忘录"
            };
            document.getElementById("detailTitle").innerText = headMap[data.mtype] || data.title;

            if (data.mtype === 'profile') {
                document.getElementById("pRealName").value = data.real_name || "";
                document.getElementById("pRelation").value = data.relation || "";
                document.getElementById("pAge").value = data.age || "";
                document.getElementById("pBloodType").value = data.blood_type || "";
                document.getElementById("pAllergies").value = data.allergies || "";
                document.getElementById("pDiseases").value = data.diseases || "";
                document.getElementById("pMedication").value = data.medication || "";
                document.getElementById("pAddress").value = data.address || "";
                document.getElementById("pIdCard").value = data.id_card || "";
                document.getElementById("pContact").value = data.emergency_contact || "";
                document.getElementById("pPhone").value = data.emergency_phone || "";
                const gw = data.gestational_week || "";
                document.getElementById("pGestationalWeek").value = gw;
                document.getElementById("pIsPregnant").value = gw ? '1' : '';
                togglePregnantBox();
                uploadedAtts = data.attachments || [];
                pendingFiles = [];
                renderAttachPreview();
                updateRiskBox();
            } else if (data.mtype === 'company') {
                setCompanyFormValues(data);
            } else {
                document.getElementById("title").value = data.title || "";
                document.getElementById("todoInput").value = data.todo || "";
                document.getElementById("customInput").value = data.custom || "";
                getRecommend();
            }
            toggleFormByType(data.mtype);
            document.getElementById("memoList").style.display = "none";
            document.getElementById("memoDetail").style.display = "block";
        })
        .catch(err => {
            console.error('获取详情失败:', err);
            alert("❌ 获取内容失败，请重试");
        });
}

function toggleFormByType(mtype) {
    document.querySelector(".memo-box").style.display = mtype === 'memo' ? "flex" : "none";
    document.getElementById("profileFields").style.display = mtype === 'profile' ? "block" : "none";
    document.getElementById("companyFields").style.display = mtype === 'company' ? "block" : "none";
    // 仅家人档案显示"一键生成应急清单"按钮（公司档案不涉及医疗风险）
    const g = document.getElementById("btnGenCl");
    if (g) g.style.display = mtype === 'profile' ? "block" : "none";
}

// ---------- 病历 / 检查报告图片附件 ----------
function renderAttachPreview() {
    const grid = document.getElementById("attachGrid");
    if (!grid) return;
    let html = '';
    uploadedAtts.forEach(a => {
        html += `<div class="attach-item">
            <img src="${a.url}" alt="病历图片" title="点击放大查看" onclick="window.open('${a.url}','_blank')">
            <button class="attach-del" onclick="deleteAttachment(${a.id})" title="删除">✕</button>
        </div>`;
    });
    pendingFiles.forEach((f, i) => {
        html += `<div class="attach-item">
            <img src="${f.__url}" alt="待上传" title="点击预览" onclick="window.open('${f.__url}','_blank')">
            <button class="attach-del" onclick="removePendingImage(${i})" title="移除">✕</button>
        </div>`;
    });
    grid.innerHTML = html;
}

function onPickProfileImages(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';  // 允许重复选择同一文件
    if (!files.length) return;
    const okExt = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'];
    files.forEach(f => {
        const ext = (f.name.split('.').pop() || '').toLowerCase();
        if (!okExt.includes(ext)) {
            alert(`「${f.name}」格式不支持，仅支持 jpg/png/webp/gif/bmp`);
            return;
        }
        if (f.size > 10 * 1024 * 1024) {
            alert(`「${f.name}」超过 10MB`);
            return;
        }
        if (currentId) {
            uploadProfileImage(f);            // 已保存的档案：立即上传
        } else {
            pendingFiles.push({ file: f, __url: URL.createObjectURL(f) });  // 新建档案：保存后上传
        }
    });
    renderAttachPreview();
}

function uploadProfileImage(file) {
    if (!currentId) return;
    const fd = new FormData();
    fd.append('profile_id', currentId);
    fd.append('file', file);
    fetch("/api/profile/upload/", {
        method: "POST",
        headers: { "X-CSRFToken": csrftoken },
        body: fd
    })
        .then(res => res.json().catch(() => null))
        .then(data => {
            if (data && data.status === "ok") {
                uploadedAtts.push({ id: data.id, url: data.url, name: data.name || '' });
                renderAttachPreview();
            } else {
                alert("❌ " + ((data && data.error) || "图片上传失败"));
            }
        })
        .catch(() => alert("❌ 图片上传失败，请检查网络"));
}

function removePendingImage(i) {
    pendingFiles.splice(i, 1);
    renderAttachPreview();
}

function deleteAttachment(id) {
    if (!confirm("确定删除这张图片吗？")) return;
    const params = new URLSearchParams();
    params.append('id', id);
    postForm("/api/profile/attachment/delete/", params).then(data => {
        if (!data) return;
        if (data.status === "ok") {
            uploadedAtts = uploadedAtts.filter(a => a.id !== id);
            renderAttachPreview();
        } else {
            alert("❌ " + (data.error || "删除失败"));
        }
    });
}

// ---------- 档案 → 风险识别 → 待办清单 联动 ----------
// 从当前档案表单读取健康状况
function profileHealth() {
    return {
        diseases: document.getElementById("pDiseases").value || '',
        allergies: document.getElementById("pAllergies").value || '',
        medication: document.getElementById("pMedication").value || '',
        age: parseInt(document.getElementById("pAge").value) || 0
    };
}

// 实时风险识别：识别风险卡片 + 关联器械，并渲染提示框
function updateRiskBox() {
    const box = document.getElementById("riskBox");
    if (!box) return;
    const p = profileHealth();
    const text = p.diseases + p.allergies + p.medication;
    const hits = matchProfileRisks(p);

    // 老人默认补一条"跌倒/骨折风险"提示（不额外生成器械，只提示）
    const elderFall = p.age >= 60 && !hits.some(h => h.rule.key === 'fall');
    const elderRisk = elderFall ? [RISK_RULES.find(r => r.key === 'fall')] : [];

    if (!text.trim() && !elderFall) {
        box.innerHTML = `<div class="risk-empty">填写上方「慢性病史 / 过敏史 / 日常用药」后，系统会自动识别风险卡片，并推荐对应的紧急医疗救助器械。</div>`;
        return;
    }
    if (!hits.length && !elderFall) {
        box.innerHTML = `<div class="risk-empty">未识别到常见风险关键词。<br>你仍可点击下方「🧾 一键生成」，手动整理器械清单。</div>`;
        return;
    }

    const cards = hits.map(h => {
        const r = h.rule.risk;
        return `<div class="risk-card${r.level === '高' ? ' high' : ''}">
            <div class="rk-head">${r.icon} ${escapeHtml(r.title)}
                <span class="rk-level">风险 ${escapeHtml(r.level)}</span>
            </div>
            <div class="rk-sub">命中：<b>${escapeHtml(h.matched)}</b> → ${escapeHtml(r.subtitle)}<br>推荐器械 ${(r.items || []).length} 种</div>
        </div>`;
    });
    const elderHtml = elderRisk.map(r => `
        <div class="risk-card">
            <div class="rk-head">${r.risk.icon} ${escapeHtml(r.risk.title)}<span class="rk-level">风险 ${escapeHtml(r.risk.level)}</span></div>
            <div class="rk-sub">命中：<b>年龄 ≥ 60</b> → ${escapeHtml(r.risk.subtitle)}</div>
        </div>`).join('');

    box.innerHTML = cards.join('') + elderHtml +
        `<div class="risk-note">点击下方「一键生成」，可按以上风险自动推荐对应急救器械生成待办清单。</div>`;
}

// 打开"按风险生成清单"弹窗
function openRiskGen() {
    if (!currentId) {
        alert("请先保存档案，再生成应急清单！");
        return;
    }
    const p = profileHealth();
    const hits = matchProfileRisks(p);
    // 老人补跌倒风险（其器械也并入）
    if (p.age >= 60 && !hits.some(h => h.rule.key === 'fall')) {
        const fr = RISK_RULES.find(r => r.key === 'fall');
        if (fr) hits.push({ rule: fr, matched: '年龄≥60' });
    }

    // 渲染风险卡片（可点击展开说明）
    const riskBox = document.getElementById("riskGenRisks");
    if (hits.length) {
        riskBox.innerHTML = `<div style="font-size:13px;font-weight:700;color:#334155;margin-bottom:8px;">⚠️ 识别到 ${hits.length} 项风险</div>` +
            hits.map((h, i) => {
                const r = h.rule.risk;
                return `<div class="risk-card${r.level === '高' ? ' high' : ''}">
                    <div class="rk-head" style="cursor:pointer;" onclick="this.parentNode.querySelector('.rk-more').style.display=this.parentNode.querySelector('.rk-more').style.display==='block'?'none':'block'">
                        ${r.icon} ${escapeHtml(r.title)}<span class="rk-level">风险 ${escapeHtml(r.level)}</span>
                        <span style="margin-left:auto;font-size:11px;color:#94a3b8;">▾</span>
                    </div>
                    <div class="rk-sub">命中：<b>${escapeHtml(h.matched)}</b> → ${escapeHtml(r.subtitle)}</div>
                    <div class="rk-more" style="display:none;margin-top:8px;padding-top:8px;border-top:1px dashed #fecaca;font-size:12px;color:#78716c;line-height:1.7;">
                        <b>🩺 第一件事：</b>${escapeHtml(r.firstAction)}<br>
                        <b>📋 注意事项：</b><br>${r.tips.map(t => '· ' + escapeHtml(t)).join('<br>')}<br>
                        <b>🚫 禁忌：</b><br>${r.donts.map(t => '· ' + escapeHtml(t)).join('<br>')}
                    </div>
                </div>`;
            }).join('');
    } else {
        riskBox.innerHTML = `<div class="risk-empty" style="margin-bottom:8px;">未识别到常见风险，你可以手动添加器械，或先把「慢性病史」填详细。</div>`;
    }

    // 默认器械 = 合并全部命中风险的器械
    riskGenItems = mergeRiskItems(hits);
    renderRiskGenItems();
    document.getElementById("riskGenOverlay").classList.add('active');
    document.getElementById("riskGenModal").style.display = 'flex';
}

function closeRiskGen() {
    document.getElementById("riskGenOverlay").classList.remove('active');
    document.getElementById("riskGenModal").style.display = 'none';
}

let riskGenItems = [];   // 弹窗中暂存的器械行 [{name,qty,note,certified,badge,brand}]

function renderRiskGenItems() {
    const box = document.getElementById("riskGenItems");
    if (!box) return;
    if (!riskGenItems.length) riskGenItems = [{ name: '', qty: '' }];
    box.innerHTML = riskGenItems.map((it, i) => `
<div class="cl-new-row">
    <input placeholder="器械名称" value="${escapeHtml(it.name)}" oninput="riskGenItems[${i}].name=this.value">
    <input class="qty-inp" placeholder="数量" value="${escapeHtml(it.qty)}" oninput="riskGenItems[${i}].qty=this.value">
    <button class="row-del" onclick="removeRiskGenItem(${i})">✕</button>
</div>`).join('');
}

function removeRiskGenItem(i) {
    riskGenItems.splice(i, 1);
    renderRiskGenItems();
}

function addRiskGenItem() {
    riskGenItems.push({ name: '', qty: '' });
    renderRiskGenItems();
}

// 确认生成：把弹窗中的器械整理成清单提交
function confirmRiskGen() {
    const name = document.getElementById("pRealName").value.trim()
        || document.getElementById("pRelation").value || "该档案";
    const items = riskGenItems
        .map(it => ({ name: (it.name || '').trim(), qty: (it.qty || '').trim() }))
        .filter(it => it.name);
    if (!items.length) {
        alert("请至少添加一件器械！");
        return;
    }
    const params = new URLSearchParams();
    params.append('title', name + ' · 应急器械清单');
    params.append('source', 'profile');
    params.append('profile_id', currentId);
    params.append('items', JSON.stringify(items.map(it => ({
        name: it.name, qty: it.qty, note: '按档案风险推荐',
        certified: false, badge: '网络综合评价', brand: ''
    }))));
    postForm("/api/checklist/create/", params).then(data => {
        if (!data) return;
        if (data.status === "ok" || data.status === "exists") {
            closeRiskGen();
            alert("✅ 已按风险生成应急器械待办清单！可在右侧「待办清单」查看勾选。");
            loadChecklists();
        } else {
            alert("❌ " + (data.error || "生成失败"));
        }
    });
}

function backToList() {
    document.getElementById("memoDetail").style.display = "none";
    document.getElementById("memoList").style.display = "flex";
    loadMemoList();
}

function getRecommend() {
    const val = document.getElementById("title").value.trim();
    const box = document.getElementById("recommendFloat");
    const scenes = matchScenes(val);
    if (!scenes.length) {
        box.style.display = "none";
        box.innerHTML = "";
        return;
    }
    // 已加入的清单标题集合（用于按钮态）
    const addedTitles = new Set(checklists.map(c => c.title));
    box.innerHTML = scenes.map(s => `
<div class="rec-scene">
    <div class="rec-head">${s.icon} ${s.title}</div>
    <div class="rec-tags">${s.checklist.map(it => `<span>${it.name}</span>`).join('')}</div>
    <button class="rec-add${addedTitles.has(s.clTitle) ? ' added' : ''}"
            onclick="${addedTitles.has(s.clTitle) ? '' : `addChecklistFromScene('${s.key}')`}"
            ${addedTitles.has(s.clTitle) ? 'disabled' : ''}>${addedTitles.has(s.clTitle) ? '✓ 已加入' : '＋ 加入清单'}</button>
</div>`).join('');
    box.style.display = "block";
}

// 把某个推荐场景加入待办清单（source=memo；编辑已保存的备忘时自动关联 memo_id）
function addChecklistFromScene(key) {
    const s = RECOMMEND_SCENES.find(x => x.key === key);
    if (!s) return;
    if (!csrftoken) {
        alert("❌ 未检测到登录状态，请先登录！");
        window.location.href = '/login/';
        return;
    }
    const params = new URLSearchParams();
    params.append('title', s.clTitle);
    params.append('source', 'memo');
    if (currentId) params.append('memo_id', currentId);
    params.append('items', JSON.stringify(s.checklist.map(it => ({
        name: it.name, qty: it.qty || '', note: it.note || '',
        certified: !!it.certified, badge: it.badge || '', brand: it.brand || ''
    }))));
    postForm("/api/checklist/create/", params).then(data => {
        if (!data) return;
        if (data.status === "ok" || data.status === "exists") {
            alert("✅ 已加入待办清单！可点击右上角「📋」或右侧「待办清单」查看");
            loadChecklists();
            getRecommend();
        } else {
            alert("❌ " + (data.error || "加入失败"));
        }
    });
}

// ---------- 保存 ----------
function saveMemo() {
    if (!csrftoken) {
        alert("❌ 未检测到登录状态，请先登录！");
        window.location.href = '/login/';
        return;
    }

    const params = new URLSearchParams();
    params.append('mtype', currentMtype);
    if (currentId) params.append('id', currentId);

    if (currentMtype === 'profile') {
        const realName = document.getElementById("pRealName").value.trim();
        const relation = document.getElementById("pRelation").value;
        if (!realName && !relation) {
            alert("请至少填写 姓名/称呼 或 与本人关系！");
            return;
        }
        params.append('title', realName || relation);
        Object.keys(P_FIELDS).forEach(id => {
            params.append(P_FIELDS[id], document.getElementById(id).value.trim());
        });
    } else if (currentMtype === 'company') {
        const cName = document.getElementById('cName').value.trim();
        if (!cName) {
            alert("请填写 公司 / 场所名称！");
            return;
        }
        params.append('title', cName);
        params.append('address', document.getElementById('cAddress').value.trim());
        params.append('todo', buildCompanyTodo());
        params.append('custom', document.getElementById('cNote').value.trim());
    } else {
        const title = document.getElementById("title").value.trim();
        const todo = document.getElementById("todoInput").value.trim();
        const custom = document.getElementById("customInput").value.trim();
        if (!title) {
            alert("请输入标题！");
            return;
        }
        params.append('title', title);
        params.append('todo', todo);
        params.append('custom', custom);
    }

    fetch("/api/save/", {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "X-CSRFToken": csrftoken
        },
        body: params.toString()
    })
        .then(res => {
            if (!res.ok) {
                throw new Error('Network response was not ok');
            }
            return res.json();
        })
        .then(data => {
            if (data.status === "success") {
                currentId = data.id;
                // 新建档案时暂存的图片，保存成功后再上传
                if (currentMtype === 'profile' && pendingFiles.length) {
                    const files = pendingFiles.map(x => x.file);
                    pendingFiles = [];
                    renderAttachPreview();
                    files.forEach(f => uploadProfileImage(f));
                }
                const okMsg = currentMtype === 'profile' ? "✅ 家人档案已保存！"
                    : currentMtype === 'company' ? "✅ 公司档案已保存！"
                        : "✅ 保存成功！";
                alert(okMsg);
                backToList();
            } else {
                alert("❌ 保存失败：" + (data.error || "未知错误"));
            }
        })
        .catch(err => {
            console.error('保存失败:', err);
            alert("❌ 网络错误，请检查网络连接或重新登录");
        });
}

// ---------- 删除 ----------
function deleteMemo() {
    if (!currentId) return alert("无当前内容");
    const name = currentMtype === 'profile'
        ? (document.getElementById("pRealName").value.trim() || document.getElementById("pRelation").value || "该家人档案")
        : currentMtype === 'company'
            ? (document.getElementById('cName').value.trim() || "该公司档案")
            : (document.getElementById("title").value.trim() || "该备忘录");
    if (!confirm(`确认删除 ${name} ？`)) return;

    if (!csrftoken) {
        alert("❌ 未检测到登录状态，请先登录！");
        window.location.href = '/login/';
        return;
    }

    fetch("/api/delete/", {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "X-CSRFToken": csrftoken
        },
        body: `id=${currentId}`
    })
        .then(res => {
            if (!res.ok) {
                throw new Error('Network response was not ok');
            }
            return res.json();
        })
        .then(data => {
            if (data.status === "success") {
                alert("✅ 删除成功");
                backToList();
            } else {
                alert("❌ 删除失败：" + (data.error || "未找到该内容"));
            }
        })
        .catch(err => {
            console.error('删除失败:', err);
            alert("❌ 网络错误，请检查网络连接或重新登录");
        });
}

// ---------- 地震预警演示（仿手机推送：先问场景 → 倒计时 → 行动预案） ----------
const EQ_TOTAL_SEC = 12;         // 倒计时总秒数（演示节奏，真实预警也就十几秒）
let EQ_TIMER = null;             // 倒计时 setInterval（视觉读秒）
let EQ_SIREN = null;             // 连续警报音 setInterval（急促鸣叫循环）
let EQ_AUDIO = null;             // WebAudio 上下文（预警警报音）
let EQ_MUTED = false;            // 是否静音（静音时同时停震动）
let EQ_LEFT = EQ_TOTAL_SEC;      // 剩余秒数
let EQ_PLAN = { scene: 'home', title: '', address: '', todo: '', custom: '' };

// 顶部 🚨 点击：弹出场景选择（一开始就问"我在家 / 我在公司"）
function simulateEarthquake() {
    stopEqTimer();
    EQ_MUTED = false;
    const mb = document.getElementById('eqMuteBtn');
    if (mb) mb.textContent = '🔊';
    ensureEqAudio();   // 在用户点击手势内解锁音频，保证选完场景后警报立即出声
    document.getElementById('eqOverlay').classList.add('active');
}

function closeEqOverlay() {
    document.getElementById('eqOverlay').classList.remove('active');
}

// 选定场景 → 拉取对应预案数据 → 开始倒计时
function eqPickScene(scene) {
    closeEqOverlay();
    document.getElementById('eqAlertCard').classList.add('active');
    document.getElementById('eqPhaseAlert').style.display = 'flex';
    document.getElementById('eqPhaseAct').style.display = 'none';
    document.getElementById('eqMagMeta').textContent =
        '模拟震级 ' + (5.5 + Math.random() * 1.5).toFixed(1) + ' 级 · 预警演示';

    const chip = document.getElementById('eqSceneChip');
    const actChip = document.getElementById('eqActChip');

    if (scene === 'home') {
        chip.textContent = '🏠 我在家';
        actChip.textContent = '🏠 在家 · 地震预案';
        EQ_PLAN = { scene: 'home', title: '', address: '', todo: '', custom: '' };
        // 预案来自备忘录「地震」（如未建则用通用避震，并提示补建）
        fetch('/api/get/?title=' + encodeURIComponent('地震'))
            .then(res => res.json())
            .then(data => {
                EQ_PLAN.todo = (data && data.todo) ? data.todo : '';
                EQ_PLAN.custom = (data && data.custom) ? data.custom : '';
                eqStartCountdown();
            })
            .catch(() => eqStartCountdown());
    } else {
        chip.textContent = '🏢 我在公司';
        actChip.textContent = '🏢 公司 · 逃生预案';
        EQ_PLAN = { scene: 'company', title: '', address: '', todo: '', custom: '' };
        // 预案来自最新的公司档案（未建档则用通用避震，并提示去建）
        fetch('/api/list/')
            .then(res => res.json())
            .then(list => {
                const co = (Array.isArray(list) ? list : []).find(x => x.mtype === 'company');
                if (co) {
                    EQ_PLAN.title = co.title || '';
                    EQ_PLAN.address = co.address || '';
                    EQ_PLAN.todo = co.todo || '';
                    EQ_PLAN.custom = co.custom || '';
                }
                eqStartCountdown();
            })
            .catch(() => eqStartCountdown());
    }
}

// 倒计时开始（连续急促警报 + 视觉读秒；最后 3 秒鸣叫更急）
function eqStartCountdown() {
    EQ_LEFT = EQ_TOTAL_SEC;
    stopEqTimer();
    eqRenderSeconds();
    eqStartSiren();
    EQ_TIMER = setInterval(() => {
        if (EQ_LEFT <= 1) { eqToAct(); return; }
        EQ_LEFT -= 1;
        eqRenderSeconds();
    }, 1000);
}

function eqRenderSeconds() {
    const el = document.getElementById('eqSeconds');
    if (!el) return;
    el.textContent = EQ_LEFT;
    el.classList.remove('pop');
    void el.offsetWidth;   // 重新触发缩放动画
    el.classList.add('pop');
    document.title = '⚠️ 地震预警 ' + EQ_LEFT + ' 秒';
}

// ========== 预警警报音（WebAudio 合成，无需音频文件） ==========
// 用高频方波双音叠加做"嘀嘀"急促鸣叫：比普通提示音尖锐响亮得多，
// 模拟真实地震预警 App 的警笛，深夜也能把人叫醒（教室演示可点 🔊/🔇 关）。
function ensureEqAudio() {
    try {
        if (!EQ_AUDIO) {
            const Ctor = window.AudioContext || window.webkitAudioContext;
            if (!Ctor) return null;
            EQ_AUDIO = new Ctor();
        }
        if (EQ_AUDIO.state === 'suspended') EQ_AUDIO.resume();
        return EQ_AUDIO;
    } catch (e) { return null; }
}

// 在 t 时刻发一个短脉冲：1240Hz + 932Hz 两个方波叠加（尖锐、穿透力强）
function eqPulse(ctx, t, dur) {
    [[1240, 1], [932, 0.85]].forEach(([f, k]) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'square';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.45 * k, t + 0.012);   // 快速起音，更大音量
        g.gain.setValueAtTime(0.45 * k, t + dur - 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t);
        o.stop(t + dur + 0.02);
    });
}

// 一组急促鸣叫：常规 = "嘀嘀"两连；最后 3 秒 = "嘀嘀嘀嘀"四连，越近越急
function eqAlarmChirp() {
    if (EQ_MUTED) return;
    const ctx = ensureEqAudio();
    if (!ctx) return;
    const urgent = EQ_LEFT <= 3;
    const n = urgent ? 4 : 2;
    const gap = urgent ? 0.085 : 0.13;
    const t0 = ctx.currentTime + 0.02;
    for (let i = 0; i < n; i++) eqPulse(ctx, t0 + i * gap, 0.095);
    if (navigator.vibrate) {
        try {
            const pat = urgent ? [320, 90, 320, 90, 320] : [200, 90, 200];
            navigator.vibrate(pat);
        } catch (e) {}
    }
}

// 连续警报循环：倒计时全程持续鸣叫（不依赖读秒），直到进入行动页 / 静音 / 结束
function eqStartSiren() {
    eqStopSiren();
    eqAlarmChirp();
    EQ_SIREN = setInterval(eqAlarmChirp, 330);
}
function eqStopSiren() {
    if (EQ_SIREN) { clearInterval(EQ_SIREN); EQ_SIREN = null; }
    if (EQ_AUDIO && EQ_AUDIO.state === 'running') {
        try { EQ_AUDIO.suspend(); } catch (e) {}   // 立即止音，避免残留短脉冲
    }
}

// 倒计时归零 → 一声短促"叮叮"提示已进入行动阶段（随后安静，方便听预案讲解）
function eqActionChime() {
    if (EQ_MUTED) return;
    const ctx = ensureEqAudio();
    if (!ctx) return;
    const t = ctx.currentTime + 0.02;
    [[880, 0.4], [1175, 0.45]].forEach(([f, k], i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = f;
        const s = t + i * 0.12;
        g.gain.setValueAtTime(0.0001, s);
        g.gain.exponentialRampToValueAtTime(k, s + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.3);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(s);
        o.stop(s + 0.32);
    });
}

// 🔊 / 🔇：关闭预警提示音（同时停震动），教室演示不打扰别人
function eqToggleMute() {
    EQ_MUTED = !EQ_MUTED;
    const b = document.getElementById('eqMuteBtn');
    if (b) b.textContent = EQ_MUTED ? '🔇' : '🔊';
    if (EQ_MUTED) {
        eqStopSiren();
        if (navigator.vibrate) { try { navigator.vibrate(0); } catch (e) {} }
    } else {
        // 重新开声音：若还停在倒计时页，立即恢复连续警报
        const ph = document.getElementById('eqPhaseAlert');
        if (ph && ph.style.display !== 'none' && EQ_TIMER) eqStartSiren();
    }
}

function eqSkip() { eqToAct(); }

// 倒计时归零（或点跳过）→ 切换到行动预案阶段
function eqToAct() {
    stopEqTimer();               // 内部会停掉连续警报音
    if (navigator.vibrate) { try { navigator.vibrate(0); } catch (e) {} }
    eqActionChime();             // "叮叮"提示已进入行动阶段
    document.getElementById('eqPhaseAlert').style.display = 'none';
    const act = document.getElementById('eqPhaseAct');
    act.style.display = 'flex';
    document.title = '💪 快避险！';
    eqRenderPlan();
}

// 行动阶段：通用避震（伏地·遮挡·手抓牢）+ 该场景自己的预案
function eqRenderPlan() {
    const box = document.getElementById('eqPlanBox');
    const tip = document.getElementById('eqPlanTip');
    box.innerHTML = '';
    tip.innerHTML = '';

    if (EQ_PLAN.scene === 'home') {
        if (EQ_PLAN.todo) {
            let h = '<div class="eq-plan-box"><div class="epb-title">📋 你的「地震」预案备忘录</div><pre>' + escapeHtml(EQ_PLAN.todo) + '</pre>';
            if (EQ_PLAN.custom) h += '<pre style="margin-top:6px;border-top:1px solid rgba(255,255,255,.25);padding-top:6px;">✏️ ' + escapeHtml(EQ_PLAN.custom) + '</pre>';
            h += '</div>';
            box.innerHTML = h;
        } else {
            box.innerHTML = '<div class="eq-plan-box"><div class="epb-title">📋 还没建「地震」预案备忘录</div><pre>本次先按通用避震指引演示。补建一份后，倒计时结束就会读出你的内容。</pre></div>';
            tip.innerHTML = '<button class="eq-tip-btn" onclick="eqGoFill(\'home\')">✏️ 现在去建「地震」预案备忘录 →</button>';
        }
        return;
    }

    // 公司场景：展示公司档案的逃生预案
    if (EQ_PLAN.title) {
        let h = '<div class="eq-plan-box"><div class="epb-title">🏢 ' + escapeHtml(EQ_PLAN.title) + ' · 你的逃生预案</div>';
        if (EQ_PLAN.address) h += '<div style="font-size:12px;opacity:.85;margin:2px 0 6px;">📍 ' + escapeHtml(EQ_PLAN.address) + '</div>';
        h += '<pre>' + (EQ_PLAN.todo ? escapeHtml(EQ_PLAN.todo) : '（逃生预案未完善，暂按通用避震指引）') + '</pre>';
        if (EQ_PLAN.custom) h += '<pre style="margin-top:6px;border-top:1px solid rgba(255,255,255,.25);padding-top:6px;">📝 ' + escapeHtml(EQ_PLAN.custom) + '</pre>';
        h += '</div>';
        box.innerHTML = h;
        if (!EQ_PLAN.todo) {
            tip.innerHTML = '<button class="eq-tip-btn" onclick="eqGoFill(\'company\')">🏢 现在去完善「' + escapeHtml(EQ_PLAN.title) + '」的逃生预案 →</button>';
        }
    } else {
        box.innerHTML = '<div class="eq-plan-box"><div class="epb-title">🏢 未绑定公司档案</div><pre>在公司逃生，路线往往最不熟。现在填好公司档案，下次演练就会带出你的专属逃生路线。本次先按通用避震指引演示。</pre></div>';
        tip.innerHTML = '<button class="eq-tip-btn" onclick="eqGoFill(\'company\')">🏢 现在去填「公司档案」逃生预案 →</button>';
    }
}

// 从演练跳去补建（关闭演练 → 打开对应表单）
function eqGoFill(which) {
    eqCloseAll();
    if (which === 'company') {
        chooseType('company');
    } else {
        chooseType('memo');
        const t = document.getElementById('title');
        if (t) {
            t.value = '地震';
            getRecommend();
        }
    }
}

function stopEqTimer() {
    if (EQ_TIMER) { clearInterval(EQ_TIMER); EQ_TIMER = null; }
    eqStopSiren();
    document.title = '应急预案（备忘录）';
}

function eqCloseAll() {
    stopEqTimer();
    if (navigator.vibrate) { try { navigator.vibrate(0); } catch (e) {} }
    EQ_MUTED = false;
    const mb = document.getElementById('eqMuteBtn');
    if (mb) mb.textContent = '🔊';
    document.getElementById('eqAlertCard').classList.remove('active');
    document.getElementById('eqOverlay').classList.remove('active');
}

// ---------- 搜索 ----------
function openSearch() {
    document.getElementById("searchModal").style.display = "flex";
    document.getElementById("searchInput").value = "";
    document.getElementById("searchResult").innerHTML = "";
}

function closeSearch() {
    document.getElementById("searchModal").style.display = "none";
}

function searchMemo() {
    let keyword = document.getElementById("searchInput").value.trim();
    fetch(`/api/search/?keyword=${encodeURIComponent(keyword)}`)
        .then(res => res.json())
        .then(data => {
            let result = document.getElementById("searchResult");
            result.innerHTML = "";
            if (data.length === 0) {
                result.innerHTML = "<div style='text-align:center;color:#94a3b8'>无匹配结果</div>";
                return;
            }
            data.forEach(item => {
                let div = document.createElement("div");
                div.className = "memo-item";
                div.style.marginBottom = "8px";
                div.onclick = function () {
                    closeSearch();
                    openDetail(item.id);
                };
                const nm = item.mtype === 'profile'
                    ? (item.real_name || item.relation || '未命名') : item.title;
                const badge = item.mtype === 'profile'
                    ? '<span class="type-badge profile">👪 家人档案</span>'
                    : item.mtype === 'company'
                        ? '<span class="type-badge company">🏢 公司档案</span>'
                        : '<span class="type-badge memo">📋 备忘录</span>';
                div.innerHTML = `
<div style="flex:1;min-width:0;display:flex;align-items:center;gap:8px;">
    <div class="memo-item-title">${escapeHtml(nm)}</div>
    ${badge}
</div>
<div class="memo-item-arrow">→</div>`;
                result.appendChild(div);
            });
        });
}

// ====================== 应急清单（待办） ======================

// 加载全部清单并渲染右侧待办面板
function loadChecklists() {
    if (!isAuthed()) return;
    fetch("/api/checklist/list/")
        .then(res => res.json())
        .then(data => {
            checklists = data || [];
            renderTodoPanel();
            loadMemoList();   // 列表项 🧾 徽标同步
        })
        .catch(() => { checklists = []; renderTodoPanel(); });
}

function isAuthed() {
    return !!csrftoken;
}

// 统一 POST 请求：正确处理未登录(302→登录页HTML)与后端 JSON 401，
// 避免把「登录失效」误报成「网络错误」
function postForm(url, params) {
    if (!csrftoken) {
        alert("❌ 未检测到登录状态，请先登录！");
        window.location.href = '/login/';
        return Promise.resolve(null);
    }
    return fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "X-CSRFToken": csrftoken },
        body: params.toString()
    })
        .then(res => res.json().catch(() => {
            // 响应不是 JSON：登录失效(302→登录页) 或 后端旧服务/404/500
            if (res.redirected) return { __redirect__: true };
            throw { type: 'NOT_JSON', status: res.status };
        }))
        .then(data => {
            if (data && data.__redirect__) {
                alert("❌ 登录已失效，请重新登录");
                window.location.href = '/login/';
                return null;
            }
            return data;
        })
        .catch(e => {
            console.error('postForm 请求失败:', e);
            alert(e && e.type === 'NOT_JSON'
                ? `❌ 服务器未返回正常数据（HTTP ${e.status}）。若持续出现，请重启 Django 服务后重试`
                : "❌ 网络错误，请重试");
            return null;
        });
}

const CL_SRC_LABEL = { memo: '🧾 备忘', profile: '🪪 档案', manual: '✏️ 自建' };

function renderTodoPanel() {
    const body = document.getElementById("todoBody");
    if (!body) return;
    document.getElementById("todoCount").innerText = checklists.length;
    if (!checklists.length) {
        body.innerHTML = `<div class="todo-empty">暂无清单<br>在备忘录推荐里点「＋ 加入清单」，<br>或点下方「＋」自建</div>`;
        return;
    }
    body.innerHTML = checklists.map(cl => `
<div class="todo-item" onclick="openChecklist(${cl.id})">
    <div class="todo-title">${escapeHtml(cl.title)}</div>
    <div class="todo-meta">
        <span class="todo-src">${CL_SRC_LABEL[cl.source] || '📋'}</span>
        <span>${cl.done}/${cl.total}</span>
    </div>
    <button class="todo-del" title="叉掉该清单" onclick="event.stopPropagation();deleteChecklistById(${cl.id})">✕</button>
</div>`).join('');
}

// 手机端右侧面板抽屉 / 桌面收起展开
function toggleTodoPanel() {
    const p = document.getElementById("todoPanel");
    if (window.innerWidth <= 900) {
        p.classList.toggle('open');
    } else {
        p.style.display = p.style.display === 'none' ? 'flex' : 'none';
    }
}

// ---------- 清单弹窗（可勾选） ----------
function openChecklist(id) {
    const cl = checklists.find(x => String(x.id) === String(id));
    if (!cl) return;
    curChecklist = cl;
    document.getElementById("clTitle").innerText = '🧾 ' + cl.title;
    document.getElementById("clDelBtn").setAttribute('onclick', `deleteChecklistById(${cl.id})`);
    const pct = cl.total ? Math.round(cl.done / cl.total * 100) : 0;
    document.getElementById("clProgress").innerHTML =
        `完成 ${cl.done}/${cl.total}（${pct}%）<div class="bar"><div style="width:${pct}%"></div></div>`;
    document.getElementById("clBody").innerHTML = cl.items.length ? cl.items.map(it => `
<div class="cl-item${it.done ? ' done' : ''}">
    <input type="checkbox" ${it.done ? 'checked' : ''} onchange="toggleItem(${it.id}, this.checked)">
    <div class="cl-item-info">
        <div class="cl-item-name">${escapeHtml(it.name)}</div>
        <div class="cl-item-meta">
            ${it.qty ? `<span>数量建议：${escapeHtml(it.qty)}</span>` : ''}
            ${it.certified
                ? `<span class="cl-badge-ok">✅ ${escapeHtml(it.badge || '官方认证')}</span>`
                : `<span class="cl-badge-norm">🕸️ ${escapeHtml(it.badge || '网络综合评价')} · 仅供参考</span>`}
            ${it.brand ? `<span>参考：${escapeHtml(it.brand)}</span>` : ''}
            ${it.note ? `<span>${escapeHtml(it.note)}</span>` : ''}
        </div>
    </div>
    <button class="cl-item-del" onclick="deleteItem(${it.id})" title="删除该条目">✕</button>
</div>`).join('') : '<div style="text-align:center;color:#94a3b8;padding:20px;">清单为空，可删除或稍后补充</div>';
    document.getElementById("clOverlay").classList.add('active');
    document.getElementById("clModal").style.display = 'flex';
}

function closeChecklist() {
    document.getElementById("clOverlay").classList.remove('active');
    document.getElementById("clModal").style.display = 'none';
    curChecklist = null;
}

// 勾选 / 取消勾选
function toggleItem(itemId, checked) {
    if (!isAuthed()) return;
    const params = new URLSearchParams();
    params.append('id', itemId);
    params.append('done', checked ? '1' : '0');
    postForm("/api/checklist/toggle/", params).then(data => {
        if (!data) return;
        if (data.status === "ok") {
            loadChecklists();
            if (curChecklist) openChecklist(curChecklist.id);  // 刷新弹窗进度
        } else {
            alert("❌ " + (data.error || "操作失败"));
        }
    });
}

// ---------- 通用确认弹窗（支持"以后不再提醒"） ----------
let confirmCb = null;   // 确认后的回调
let confirmKey = '';    // localStorage 存储键

function confirmWithOpt(msg, cb, storageKey) {
    // 已勾选"以后不再提醒" → 直接执行，不再弹窗
    try {
        if (storageKey && localStorage.getItem(storageKey) === '1') { cb(true); return; }
    } catch (e) { /* localStorage 不可用时降级为每次都弹 */ }
    document.getElementById("confirmMsg").innerText = msg;
    document.getElementById("confirmNoRemind").checked = false;
    confirmKey = storageKey || '';
    confirmCb = cb;
    document.getElementById("confirmOverlay").classList.add('active');
    document.getElementById("confirmModal").style.display = 'flex';
}

function closeConfirm() {
    document.getElementById("confirmOverlay").classList.remove('active');
    document.getElementById("confirmModal").style.display = 'none';
    confirmCb = null;
    confirmKey = '';
}

function confirmOk() {
    const no = document.getElementById("confirmNoRemind").checked;
    if (no && confirmKey) {
        try { localStorage.setItem(confirmKey, '1'); } catch (e) {}
    }
    const cb = confirmCb;
    closeConfirm();
    if (cb) cb(true);
}

// 删除清单中的单个条目
function deleteItem(itemId) {
    if (!curChecklist) return;
    const it = (curChecklist.items || []).find(x => String(x.id) === String(itemId));
    if (!it) return;
    confirmWithOpt(`确定删除条目「${it.name}」吗？`, function (ok) {
        if (!ok) return;
        const params = new URLSearchParams();
        params.append('id', itemId);
        postForm("/api/checklist/item/delete/", params).then(data => {
            if (!data) return;
            if (data.status === "ok") {
                loadChecklists();
                if (curChecklist) openChecklist(curChecklist.id);  // 刷新弹窗
            } else {
                alert("❌ " + (data.error || "删除失败"));
            }
        });
    }, 'ep_cl_del_remind');
}

// 删除（叉掉）清单
function deleteChecklistById(id) {
    const cl = checklists.find(x => String(x.id) === String(id));
    if (!cl) return;
    if (!confirm(`确定删除清单「${cl.title}」及其全部条目吗？`)) return;
    const params = new URLSearchParams();
    params.append('id', id);
    postForm("/api/checklist/delete/", params).then(data => {
        if (!data) return;
        if (data.status === "ok") {
            closeChecklist();
            loadChecklists();
        } else {
            alert("❌ " + (data.error || "删除失败"));
        }
    });
}

// ---------- 右下角自建清单 ----------
function openCreateChecklist() {
    newItems = [{ name: '', qty: '' }];
    document.getElementById("clNewTitle").value = '';
    renderNewItems();
    document.getElementById("clCreateOverlay").classList.add('active');
    document.getElementById("clCreateModal").style.display = 'flex';
}

function closeCreateChecklist() {
    document.getElementById("clCreateOverlay").classList.remove('active');
    document.getElementById("clCreateModal").style.display = 'none';
}

function addNewItemRow() {
    newItems.push({ name: '', qty: '' });
    renderNewItems();
}

function updateNewItem(index, field, value) {
    if (newItems[index]) newItems[index][field] = value;
}

function removeNewItem(index) {
    newItems.splice(index, 1);
    renderNewItems();
}

function renderNewItems() {
    const box = document.getElementById("clNewItems");
    if (!box) return;
    if (!newItems.length) newItems = [{ name: '', qty: '' }];
    box.innerHTML = newItems.map((it, i) => `
<div class="cl-new-row">
    <input placeholder="物品名称" value="${escapeHtml(it.name)}" oninput="updateNewItem(${i},'name',this.value)">
    <input class="qty-inp" placeholder="数量" value="${escapeHtml(it.qty)}" oninput="updateNewItem(${i},'qty',this.value)">
    <button class="row-del" onclick="removeNewItem(${i})">✕</button>
</div>`).join('');
}

function saveNewChecklist() {
    const title = document.getElementById("clNewTitle").value.trim();
    const items = newItems
        .map(it => ({ name: it.name.trim(), qty: it.qty.trim() }))
        .filter(it => it.name);
    if (!title) return alert("请输入清单名称！");
    if (!items.length) return alert("请至少添加一个物品！");
    if (!isAuthed()) { alert("❌ 未登录"); return; }

    const params = new URLSearchParams();
    params.append('title', title);
    params.append('source', 'manual');
    params.append('items', JSON.stringify(items.map(it => ({
        name: it.name, qty: it.qty, note: '', certified: false, badge: '网络综合评价', brand: ''
    }))));
    postForm("/api/checklist/create/", params).then(data => {
        if (!data) return;
        if (data.status === "ok" || data.status === "exists") {
            closeCreateChecklist();
            loadChecklists();
        } else {
            alert("❌ " + (data.error || "保存失败"));
        }
    });
}
