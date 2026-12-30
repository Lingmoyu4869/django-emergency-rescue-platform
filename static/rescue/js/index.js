// ============================================
// 路人帮看看（/ai/）逻辑
// 上传 → AI 报“画面里大约有什么”（只报人/车数量，不定位、不画框）
//      → 分组抽屉式点选确认（AI 预选 = 黄色徽章，是猜测可点掉）
//      → 结构化建议 + 自愿跳卡
// ============================================

// ---- 小工具 ----
function getCSRFToken() {
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
        const [name, value] = cookie.trim().split('=');
        if (name === 'csrftoken') return value;
    }
    return '';
}

function esc(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ---- 状态 ----
let flowBusy = false; // 上传/分析互斥，防连点
let photoOffline = false; // 拍照侧识图模式：false=有网 VLM，true=离线本地 YOLO

// 步骤1 顶部状态条：加载 / 错误可见
function showFlow(msg, isErr) {
    const el = document.getElementById('flowStatus');
    if (!msg) { el.style.display = 'none'; return; }
    el.textContent = msg;
    el.style.display = 'block';
    el.style.color = isErr ? '#b91c1c' : '#475569';
    el.style.background = isErr ? '#fef2f2' : '#eff6ff';
    el.style.borderColor = isErr ? '#fecaca' : '#bfdbfe';
}

// 重开一轮流程（换图 / 重新上传时清空步骤2、3）
function resetFlow() {
    document.getElementById('selectCard').style.display = 'none';
    document.getElementById('resultCard').style.display = 'none';
    document.getElementById('emptyConfirm').style.display = 'none';
    document.getElementById('resErr').style.display = 'none';
    document.getElementById('tagGroups').innerHTML = '';
    document.getElementById('detail').value = '';
    document.getElementById('resultBox').innerHTML = '';
    document.getElementById('aiHint').style.display = 'none';
    document.getElementById('imgPreview').style.display = 'none';
}

// ---- 1. 选/拍图即识别；重新选图 = 覆盖上一张（无需刷新） ----
async function uploadNow() {
    const inp = document.getElementById('image');
    if (!inp.files || !inp.files.length || flowBusy) return;
    flowBusy = true;
    const label = document.querySelector('.file-btn');
    if (label) label.classList.add('busy');
    showFlow(photoOffline ? '📴 本地识别中（人和车）…' : '🤖 AI 正在看画面并判断场景，第一次会慢几秒…');

    const formData = new FormData();
    formData.append('image', inp.files[0]);
    formData.append('offline', photoOffline ? '1' : '0');

    try {
        const res = await fetch('/upload/', {
            method: 'POST',
            body: formData,
            headers: { 'X-CSRFToken': getCSRFToken() }
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();

        if (data.status === 'ok') {
            resetFlow();
            const img = document.getElementById('imgPreview');
            img.style.display = 'block';
            img.src = data.img_path + '?t=' + Date.now();

            // 场景结论：把「人+车 → 疑似车祸」这类场景判断单独醒目展示
            const sceneBanner = document.getElementById('sceneBanner');
            if (data.scene) {
                sceneBanner.innerHTML = '<span class="sb-label">' + (data.source === 'vlm' ? '🤖 AI 场景判断' : '📴 本地场景判断') + '</span>'
                    + '<div class="sb-text">' + esc(data.scene) + '</div>'
                    + (data.judgment ? '<span class="sb-reason">' + esc(data.judgment) + '</span>' : '');
                sceneBanner.style.display = 'block';
            } else {
                sceneBanner.style.display = 'none';
            }

            // 识别说明：AI 给出自己的场景判断 + 预选了哪些大致标签（用户可改）
            const aiHint = document.getElementById('aiHint');
            aiHint.innerHTML = (data.source === 'vlm' ? '🤖 <b>AI 的判断：</b>' : '📴 <b>本地识别：</b>')
                + esc(data.note || '');
            aiHint.style.display = 'block';

            // 分组徽章：AI 预选的 = 黄色（大致匹配，可点掉/补点），其余由用户补点
            renderTagPanel(data.panel || [], data.pre || [], {
                personCount: data.person_count || 0,
                hasCar: !!(data.car_count > 0),
                source: data.source || 'yolo',
                judgment: data.judgment || ''
            });

            document.getElementById('selectCard').style.display = 'block';
            showFlow('');
            inp.value = ''; // 允许下次再选同一张图来覆盖
            setTimeout(() => {
                document.getElementById('selectCard').scrollIntoView({ behavior: 'smooth' });
            }, 80);
        } else {
            showFlow('❌ ' + (data.msg || '上传失败'), true);
        }
    } catch (err) {
        console.error(err);
        showFlow('❌ 上传失败：网络 / 服务器异常，请重试。', true);
    } finally {
        flowBusy = false;
        if (label) label.classList.remove('busy');
    }
}
document.getElementById('image').addEventListener('change', uploadNow);

// 拍照侧「有网 AI 识图 / 离线本地识别」开关
(function bindPhotoNetSwitch() {
    const sw = document.getElementById('photoNetSwitch');
    if (!sw) return;
    sw.querySelectorAll('.rag-net-btn').forEach(b => {
        b.addEventListener('click', () => {
            photoOffline = b.dataset.offline === '1';
            sw.querySelectorAll('.rag-net-btn').forEach(x => x.classList.toggle('active', x === b));
        });
    });
})();

// ---- 2. 动态「识别 + 筛选」标签面板 ----
// 识别到哪组就默认展开哪组、预选匹配标签（黄色）；没识别到的组收成
// 「➕ 点开补充」入口，不把 24 个标签一次摊开。用户看见有火 / 画面里有人，
// 点开对应组即可补选，再选同组或别组其他项 —— 识别做筛选，人做最终确认。
function renderTagPanel(groups, preCodes, opts) {
    opts = opts || {};
    const wrap = document.getElementById('tagGroups');
    wrap.innerHTML = '';
    const selected = [];
    preCodes = preCodes || [];

    groups.forEach(group => {
        if (!group.tags || !group.tags.length) return;
        const groupPre = group.tags.filter(t => preCodes.indexOf(t.code) !== -1);
        const hasPre = groupPre.length > 0;
        // 命中判定：有预选标签即命中；离线时 YOLO 看到人也算命中「人的状态」组
        const hit = hasPre || (group.key === 'people' && opts.source === 'yolo' && opts.personCount > 0);
        const open = hit;

        const sec = document.createElement('div');
        sec.className = 'tag-group' + (hit ? ' has-pre' : ' is-optional');
        sec.dataset.open = open ? '1' : '0';

        // 组头（点击开合）
        const head = document.createElement('div');
        head.className = 'tg-head';
        head.setAttribute('role', 'button');
        head.tabIndex = 0;

        let sub;
        if (hit) {
            sub = (opts.source === 'vlm' ? 'AI 识别到 ' : '本地识别到 ')
                + groupPre.length + ' 项（黄色）· 可点掉，也可补选同组其他项';
        } else if (group.key === 'people') {
            sub = 'AI 没识别到明确的人 / 伤情 · 画面里有人？点开补充';
        } else if (group.key === 'scene') {
            sub = 'AI 没把握确定这类场景 · 看到了就点开补充';
        } else {
            sub = 'AI 未识别到这类环境 · 需要就点开补充';
        }
        head.innerHTML = `<span class="tg-name">${esc(group.name)}<small>${esc(sub)}</small></span>`;

        const tg = document.createElement('button');
        tg.type = 'button';
        tg.className = 'tg-toggle';
        tg.textContent = open ? '收起 ▴' : '➕ 点开补充 ▾';
        head.appendChild(tg);

        const body = document.createElement('div');
        body.className = 'tg-body';

        function toggle(forceOpen) {
            const next = typeof forceOpen === 'boolean' ? forceOpen : sec.dataset.open !== '1';
            sec.dataset.open = next ? '1' : '0';
            tg.textContent = next ? '收起 ▴' : '➕ 点开补充 ▾';
        }
        head.addEventListener('click', function (e) {
            if (e.target === tg) return;
            toggle();
        });
        tg.addEventListener('click', function (e) {
            e.stopPropagation();
            toggle();
        });
        head.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
        });

        // 徽章
        const chips = document.createElement('div');
        chips.className = 'tag-chips';
        group.tags.forEach(tag => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'tag-chip';
            b.dataset.code = tag.code;
            b.title = tag.name;
            b.textContent = tag.name;
            if (preCodes.indexOf(tag.code) !== -1) {
                b.classList.add('on', 'ai'); // 黄色 = AI 的预选
            }
            b.addEventListener('click', function () {
                const code = this.dataset.code;
                const idx = selected.indexOf(code);
                if (idx !== -1) {
                    selected.splice(idx, 1);
                    this.classList.remove('on');
                } else {
                    selected.push(code);
                    this.classList.add('on');
                }
                // 用户手动改过 → 不再强调“AI 预选”
                this.classList.remove('ai');
            });
            chips.appendChild(b);
        });
        body.appendChild(chips);

        sec.appendChild(head);
        sec.appendChild(body);
        wrap.appendChild(sec);
    });

    // 暴露给下方按钮读取
    window.__aiSelected = selected;
}

// ---- 3. 提交分析（多标签 + 可选补充文字） ----
function collectCodes() {
    const codes = [];
    document.querySelectorAll('#tagGroups .tag-chip.on').forEach(b => codes.push(b.dataset.code));
    return codes;
}

document.getElementById('analyzeBtn').addEventListener('click', function () {
    if (flowBusy) return;
    document.getElementById('resErr').style.display = 'none';
    if (!collectCodes().length) {
        // 什么都不勾：页面内确认条（不用原生 confirm，移动端更可靠）
        const ec = document.getElementById('emptyConfirm');
        ec.style.display = 'block';
        setTimeout(() => ec.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
        return;
    }
    goAnalyze(collectCodes());
});

document.getElementById('emptyGoBtn').addEventListener('click', function () {
    document.getElementById('emptyConfirm').style.display = 'none';
    goAnalyze(collectCodes()); // 确认前用户可能已补点，重新读一遍
});

document.getElementById('emptyBackBtn').addEventListener('click', function () {
    document.getElementById('emptyConfirm').style.display = 'none';
});

async function goAnalyze(codes) {
    if (flowBusy) return;
    flowBusy = true;
    const btn = document.getElementById('analyzeBtn');
    const oldText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳ 分析中…';
    const errEl = document.getElementById('resErr');
    errEl.style.display = 'none';

    const detail = document.getElementById('detail').value || '';
    const params = new URLSearchParams();
    codes.forEach(c => params.append('tags', c));
    if (detail) params.append('detail', detail);

    try {
        const res = await fetch('/analyze/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
                'X-CSRFToken': getCSRFToken()
            },
            body: params.toString()
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();

        document.getElementById('resultCard').style.display = 'block';
        if (data.status === 'ok') {
            renderResult(data);
            setTimeout(() => {
                document.getElementById('resultCard').scrollIntoView({ behavior: 'smooth' });
            }, 80);
        } else {
            errEl.textContent = '❌ ' + (data.msg || '分析失败，请重试');
            errEl.style.display = 'block';
            document.getElementById('resultCard').scrollIntoView({ behavior: 'smooth' });
        }
    } catch (err) {
        console.error(err);
        errEl.textContent = '❌ 分析请求失败（网络 / 服务器异常）。可点「返回上一步」改选后重试，或刷新页面。';
        errEl.style.display = 'block';
        document.getElementById('resultCard').style.display = 'block';
        document.getElementById('resultCard').scrollIntoView({ behavior: 'smooth' });
    } finally {
        flowBusy = false;
        btn.disabled = false;
        btn.textContent = oldText;
    }
}

// ---- 4. 渲染结构化结果 ----
function renderResult(data) {
    const box = document.getElementById('resultBox');
    document.getElementById('resErr').style.display = 'none';
    box.style.display = 'block'; // 结果容器默认可见
    const riskTag = data.risk >= 3 ? '🔴 高风险' : (data.risk === 2 ? '🟠 中高风险' : '🟢 低风险 / 待确认');
    let html = '';

    // AI 把握度条（证据 → 结论的可信度，证据不足时明确降级保守）
    if (data.confidence) {
        const confMap = {
            high: ['conf-high', '🔒', '高'],
            mid: ['conf-mid', '⚖️', '中'],
            low: ['conf-low', '🧩', '低（已按保守方式处理）']
        };
        const [cls, icon, zh] = confMap[data.confidence] || confMap.low;
        html += `<div class="conf-bar ${cls}">
            <div class="conf-line">${icon} AI 对这个判断的把握度：<b>${zh}</b></div>
            <div class="conf-ev">证据：${esc(data.conf_brief || '')}</div>
        </div>`;
    }

    // 多模态判断依据 + 冲突/信息不足提示（可解释性）
    if (data.conflict && data.conflict.length) {
        html += `<div class="evidence-conflict">
            <div class="ec-title">⚠️ 需要留意</div>
            ${data.conflict.map(c => `<div class="ec-line">${esc(c)}</div>`).join('')}
        </div>`;
    }
    if (data.evidence && data.evidence.length) {
        html += `<div class="evidence-box">
            <div class="ev-title">🔎 判断依据（多模态证据融合）</div>`;
        data.evidence.forEach(ev => {
            const src = ev.source || 'other';
            html += `<div class="ev-row">
                <span class="ev-source ev-${esc(src)}">${esc(ev.label || src)}</span>
                <span class="ev-text">${esc(ev.text || '')}</span>
            </div>`;
        });
        if (data.rationale && data.rationale.length) {
            html += `<div class="ev-rationale"><b>怎么得出的：</b>${data.rationale.map(esc).join(' ')}</div>`;
        }
        html += `</div>`;
    }

    // 判断
    html += `<div class="verdict-box">
        <div><span class="risk-tag">${riskTag}</span></div>
        <div style="font-size:15px;line-height:1.8;"><b>${esc(data.headline || '')}</b></div>
        <div style="font-size:13px;margin-top:6px;opacity:.92;">${esc(data.risk_text || '')}</div>
    </div>`;

    // 报警电话
    if (data.phone) {
        html += `<div class="res-phone">☎️ 现在就可以打：<span class="num">${esc(data.phone)}</span>
            <div style="font-size:12px;color:#64748b;margin-top:2px;">打通后报三件事：什么地方 · 几个人 · 现在什么情况（不熟悉地址就先报附近显眼建筑）</div></div>`;
    }

    // 该做（零接触）
    if (data.dos && data.dos.length) {
        html += `<div class="res-block res-do"><h4>✅ 现在最该做（都不用碰伤者）</h4><ol>`;
        data.dos.forEach(t => { html += `<li>${esc(t)}</li>`; });
        html += `</ol></div>`;
    }

    // 别做
    if (data.donts && data.donts.length) {
        html += `<div class="res-block res-dont"><h4>⛔ 千万别做</h4><ul>`;
        data.donts.forEach(t => { html += `<li>${esc(t)}</li>`; });
        html += `</ul></div>`;
    }

    // 自愿跳卡
    html += `<div class="res-links">🙋 <b>你愿意再进一步？</b>（完全自愿，没学过不做也完全正确——上面①②③就是最大的帮忙）`;
    if (data.links && data.links.length) {
        html += `<div class="links-row">`;
        data.links.forEach(lk => {
            const href = lk.type === 'guide' ? '/?guide=' + encodeURIComponent(lk.key)
                : '/?card=' + encodeURIComponent(lk.key);
            html += `<a class="jump-card" target="_blank" rel="noopener" href="${href}">${esc(lk.icon || '📋')} ${esc(lk.title || '打开引导卡')}</a>`;
        });
        html += `</div>`;
    } else {
        html += `<div style="margin-top:6px;">当前判断暂无可配的引导卡，需要的动作已写在上面 👆</div>`;
    }
    html += `</div>`;

    // 细节备注
    const extras = [];
    if (data.env_note) extras.push('环境：' + data.env_note);
    if (data.detail) extras.push('你补充：' + data.detail);
    if (extras.length) {
        html += `<div class="env-note">📝 ${extras.map(esc).join(' ｜ ')}</div>`;
    }

    box.innerHTML = html;
}

// ---- 返回上一步重选 ----
document.getElementById('backSelBtn').addEventListener('click', function () {
    document.getElementById('resultCard').style.display = 'none';
    document.getElementById('emptyConfirm').style.display = 'none';
    document.getElementById('resErr').style.display = 'none';
    document.getElementById('selectCard').scrollIntoView({ behavior: 'smooth' });
});

// ---- 5. 并排按钮切换：拍照判断 ↔ 智能回答 ----
function initModeSwitch() {
    const photoTab = document.getElementById('photoTab');
    const qaTab = document.getElementById('qaTab');
    const photoPanel = document.getElementById('offlinePanel');
    const qaPanel = document.getElementById('qaPanel');
    if (!photoTab || !qaTab || !photoPanel || !qaPanel) return;

    function switchTo(which) {
        const isPhoto = which === 'photo';
        photoTab.classList.toggle('active', isPhoto);
        qaTab.classList.toggle('active', !isPhoto);
        photoTab.setAttribute('aria-selected', isPhoto ? 'true' : 'false');
        qaTab.setAttribute('aria-selected', isPhoto ? 'false' : 'true');
        photoPanel.classList.toggle('active', isPhoto);
        qaPanel.classList.toggle('active', !isPhoto);
        // 切到问答时滚到顶部，避免停在拍照流程的下方位置
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    photoTab.addEventListener('click', () => switchTo('photo'));
    qaTab.addEventListener('click', () => switchTo('qa'));
}

// ---- 6. 智能回答（RAG 问答，调用 /api/kb/ask/） ----
function initRagQa() {
    const input = document.getElementById('ragQuestion');
    const btn = document.getElementById('ragAskBtn');
    const ansBox = document.getElementById('ragAnswer');
    const exBox = document.getElementById('ragExamples');
    const netSwitch = document.getElementById('ragNetSwitch');
    const subBox = document.getElementById('ragSub');
    if (!input || !btn || !ansBox) return;

    let offline = false;
    if (netSwitch) {
        netSwitch.querySelectorAll('.rag-net-btn').forEach(b => {
            b.addEventListener('click', () => {
                offline = b.dataset.offline === '1';
                netSwitch.querySelectorAll('.rag-net-btn').forEach(x => x.classList.toggle('active', x === b));
                if (subBox) {
                    subBox.innerHTML = offline
                        ? '📴 <strong>离线兜底模式：</strong>不调用外部大模型，直接用本机知识库检索并展示原文摘要与来源，断网也能回答。<br>'
                          + '⚠️ 仅作急救知识参考，不替代医生/急救人员；正在发生危险请先拨 120 / 119。'
                        : '只会依据本知识库已有资料回答，并标注引用来源；资料不足会直接说明。<br>'
                          + '⚠️ 仅作急救知识参考，不替代医生/急救人员；正在发生危险请先拨 120 / 119。';
                }
                ansBox.style.display = 'none';
            });
        });
    }

    const examples = [
        '老人噎住了还能咳嗽怎么办？',
        '心肺复苏按压要多深？',
        '流鼻血要仰头吗？',
        '被狗咬了怎么处理？',
        '有人触电能直接拉吗？'
    ];
    if (exBox) {
        exBox.innerHTML = '<span class="rx-label">试试问：</span>' + examples.map(q =>
            `<button type="button" class="rag-example" data-q="${esc(q)}">${esc(q)}</button>`
        ).join('');
        exBox.querySelectorAll('.rag-example').forEach(b => {
            b.addEventListener('click', () => {
                input.value = b.dataset.q;
                askRag(b.dataset.q);
            });
        });
    }

    let busy = false;
    async function askRag(rawQuestion) {
        const q = String(rawQuestion || '').trim();
        if (!q) {
            ansBox.style.display = 'block';
            ansBox.innerHTML = '<div class="rag-mode err">提示</div><div class="rag-text">请先输入问题。</div>';
            return;
        }
        if (busy) return;
        busy = true;
        btn.disabled = true;
        btn.textContent = '思考中…';
        ansBox.style.display = 'block';
        ansBox.innerHTML = '<div class="rag-loading">🤖 正在检索知识库并整理回答…</div>';

        try {
            const res = await fetch('/api/kb/ask/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCSRFToken()
                },
                body: JSON.stringify({ question: q, offline: offline })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || data.status !== 'ok') {
                throw new Error(data.msg || ('HTTP ' + res.status));
            }

            const modeMap = {
                llm: { cls: '', text: '🤖 大模型生成 · 已引用知识库' },
                retrieval_only: offline
                    ? { cls: 'warn', text: '📴 离线兜底 · 本机知识库检索原文' }
                    : { cls: 'warn', text: '📄 检索摘录模式（未配置大模型或生成失败）' },
                no_context: { cls: 'warn', text: '🛑 资料不足 · 已拒答' }
            };
            const mode = modeMap[data.mode] || { cls: '', text: '检索结果' };
            let html = `<div class="rag-mode ${mode.cls}">${mode.text}</div>`;
            html += `<div class="rag-text">${esc(data.answer || '')}</div>`;

            if (data.sources && data.sources.length) {
                html += '<div class="rag-sources"><div class="rag-sources-title">📌 引用来源（点击直接查看原文）</div><div class="rag-sources-list">';
                data.sources.forEach(src => {
                    const label = `${src.icon || '📄'} ${src.title || '资料'}`;
                    if (src.kind && src.id && ['card', 'guide', 'folder'].includes(src.kind)) {
                        const href = '/?' + src.kind + '=' + encodeURIComponent(src.id);
                        html += `<a class="rag-source" target="_blank" rel="noopener" href="${href}">${esc(label)}</a>`;
                    } else {
                        html += `<span class="rag-source">${esc(label)}</span>`;
                    }
                });
                html += '</div></div>';
            }
            html += '<div class="rag-foot">⚠️ 回答仅依据知识库资料生成，仅作急救知识参考，不替代医生/急救人员；危急情况请立即拨打 120 / 119。</div>';
            ansBox.innerHTML = html;
            setTimeout(() => ansBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
        } catch (err) {
            console.error(err);
            ansBox.innerHTML = `<div class="rag-mode err">出错了</div><div class="rag-text">${esc(err.message || '请求失败，请稍后重试')}</div>`;
        } finally {
            busy = false;
            btn.disabled = false;
            btn.textContent = '提问';
        }
    }

    btn.addEventListener('click', () => askRag(input.value));
    input.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            e.preventDefault();
            askRag(input.value);
        }
    });
}

// 页面加载
window.onload = function () {
    document.getElementById('resultCard').style.display = 'none';
    initModeSwitch();
    initRagQa();
};
