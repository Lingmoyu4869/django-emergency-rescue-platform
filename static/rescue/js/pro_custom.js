// ============================================
// 专业版自定义（pro_custom）
// 入口：pro.html 菜单「🧩 自定义」
// 结构：
//   ┌─ 官方推荐（专业版 proFolderConfig，与普通版 folderConfig 完全分离）
//   └─ 我的自定义（scope='pro'，与普通版 scope='normal' 存储隔离）
//       添加方式：卡片（逐张图鉴）/ 文档（长文可导入txt）/ 导入压缩包（按编号分组）
// ============================================

(function () {
    const CSS = `
<style>
/* ---- 专业版自定义（深色主题适配 pro 页） ---- */
.pc-home { color: #e2e8f0; }
.pc-home h3 { font-size: 20px; margin-bottom: 6px; }
.pc-home-sub { color: #94a3b8; font-size: 13px; margin-bottom: 22px; line-height: 1.7; }
.pc-options { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
.pc-option-btn {
    display: flex; align-items: center; gap: 14px; text-align: left;
    padding: 18px; border-radius: 12px; cursor: pointer;
    background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.15);
    color: #e2e8f0; font-size: 15px; transition: all .2s;
}
.pc-option-btn:hover { background: rgba(255,255,255,0.12); border-color: rgba(16,185,129,.6); transform: translateY(-2px); }
.pc-option-btn .pc-opt-icon { font-size: 28px; }
.pc-option-btn .pc-opt-title { font-weight: 600; margin-bottom: 2px; }
.pc-option-btn .pc-opt-desc { font-size: 12px; color: #94a3b8; }

.pc-topbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; gap: 10px; }
.pc-back {
    background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2);
    color: #e2e8f0; padding: 8px 14px; border-radius: 8px; cursor: pointer; font-size: 13px;
}
.pc-back:hover { background: rgba(255,255,255,0.2); }

.pc-mod-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 10px; margin-bottom: 20px; }
.pc-mod-grid button {
    padding: 12px 8px; border-radius: 10px; cursor: pointer; font-size: 14px;
    background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); color: #e2e8f0;
    transition: all .2s;
}
.pc-mod-grid button:hover { background: rgba(16,185,129,.2); border-color: rgba(16,185,129,.6); }

.pc-folder-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 12px; }
.pc-folder-box {
    position: relative; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.15);
    border-radius: 10px; padding: 16px 10px; cursor: pointer; text-align: center; transition: all .25s;
}
.pc-folder-box:hover { background: rgba(255,255,255,0.12); border-color: rgba(16,185,129,.5); transform: translateY(-2px); }
.pc-folder-box .pc-folder-icon { font-size: 34px; line-height: 1.2; margin-bottom: 8px; }
.pc-folder-box .pc-folder-name { font-size: 13px; color: #e2e8f0; word-break: break-all; }
.pc-folder-box .pc-del {
    position: absolute; top: -6px; right: -6px; width: 22px; height: 22px; border-radius: 50%;
    background: #f5576c; color: #fff; border: 2px solid #1e293b; font-size: 12px; line-height: 1;
    cursor: pointer; display: none; align-items: center; justify-content: center; padding: 0;
}
.pc-folder-box:hover .pc-del { display: flex; }
.pc-add-box {
    border-style: dashed !important; border-color: rgba(255,255,255,.25) !important;
    background: rgba(255,255,255,0.03) !important; color: #94a3b8;
}
.pc-add-box:hover { color: #10b981; }

.pc-empty { color: #64748b; text-align: center; padding: 30px 0; font-size: 14px; }
.pc-tipbar {
    background: rgba(245,158,11,0.12); border: 1px dashed #f59e0b; color: #fbbf24;
    padding: 12px 14px; border-radius: 10px; font-size: 13px; line-height: 1.7; margin-bottom: 16px;
}

/* ---- 深色弹窗 ---- */
.pc-overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,0.72); display: none;
    z-index: 99999; backdrop-filter: blur(2px); align-items: center; justify-content: center;
}
.pc-overlay.active { display: flex; }
.pc-modal {
    position: relative; background: #1e293b; border: 1px solid rgba(255,255,255,0.12);
    border-radius: 16px; padding: 28px; width: 92%; max-width: 640px; max-height: 86vh;
    overflow-y: auto; box-shadow: 0 20px 60px rgba(0,0,0,.5); color: #e2e8f0;
}
.pc-modal h3 { text-align: center; margin-bottom: 18px; font-size: 18px; }
.pc-modal h4 { font-size: 19px; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid rgba(255,255,255,0.12); }
.pc-close {
    position: absolute; top: 14px; right: 14px; width: 32px; height: 32px; border-radius: 50%;
    background: rgba(255,255,255,0.1); border: none; color: #94a3b8; font-size: 17px;
    cursor: pointer; display: flex; align-items: center; justify-content: center;
}
.pc-close:hover { background: rgba(255,255,255,0.2); color: #fff; }

.pc-input, .pc-textarea {
    width: 100%; padding: 11px 13px; border-radius: 10px; font-size: 14px;
    background: rgba(15,23,42,.8); border: 1px solid rgba(255,255,255,0.2); color: #e2e8f0;
    box-sizing: border-box; outline: none; font-family: inherit; margin-bottom: 14px;
}
.pc-textarea { min-height: 120px; resize: vertical; line-height: 1.7; }
.pc-input:focus, .pc-textarea:focus { border-color: #10b981; }

.pc-actions { display: flex; gap: 12px; margin-top: 8px; }
.pc-actions .pc-btn { flex: 1; padding: 12px; border: none; border-radius: 10px; font-size: 14px; cursor: pointer; transition: all .2s; }
.pc-btn-primary { background: linear-gradient(135deg, #10b981, #0d9488); color: #fff; }
.pc-btn-primary:hover { opacity: .9; }
.pc-btn-ghost { background: rgba(255,255,255,0.1); color: #cbd5e1; }
.pc-btn-ghost:hover { background: rgba(255,255,255,0.18); }
.pc-btn-danger { background: rgba(244,63,94,.2); color: #fda4af; }
.pc-btn-danger:hover { background: rgba(244,63,94,.32); }

.pc-step-info { text-align: center; color: #94a3b8; font-size: 13px; margin-bottom: 14px; }
.pc-img-btn {
    display: block; width: 100%; padding: 13px; border: 2px dashed rgba(255,255,255,0.25);
    border-radius: 10px; background: rgba(15,23,42,.6); color: #94a3b8; font-size: 14px;
    cursor: pointer; margin-bottom: 12px;
}
.pc-img-btn:hover { border-color: #10b981; color: #10b981; }
.pc-preview-img { display: none; margin: 0 auto 12px; border-radius: 10px; max-width: 100%; max-height: 220px; object-fit: contain; border: 1px solid rgba(255,255,255,0.15); }
.pc-tip { font-size: 12px; color: #64748b; margin-top: 8px; text-align: center; }

/* ---- 文件夹内容（弹窗内） ---- */
.pc-folder-body { line-height: 1.8; }
.pc-entry-card, .pc-entry-doc {
    background: rgba(15,23,42,.7); border: 1px solid rgba(255,255,255,0.1); border-radius: 10px;
    padding: 15px; margin-bottom: 12px;
}
.pc-entry-card h5, .pc-entry-doc h5 { color: #fbbf24; font-size: 14px; margin-bottom: 8px; font-weight: 600; }
.pc-entry-card img { max-width: 100%; max-height: 320px; border-radius: 8px; margin: 0 0 10px; display: block; }
.pc-entry-card p { color: #cbd5e1; font-size: 14px; white-space: pre-wrap; line-height: 1.8; }
.pc-entry-doc .pc-doc-body { color: #cbd5e1; font-size: 14px; white-space: pre-wrap; line-height: 1.9; }

/* ---- 官方推荐内容（弹窗内） ---- */
.pc-rc-card {
    background: rgba(15,23,42,.7); border: 1px solid rgba(255,255,255,0.1); border-radius: 10px;
    padding: 15px; margin-bottom: 12px;
}
.pc-rc-card h5 { color: #10b981; font-size: 15px; margin-bottom: 8px; font-weight: 600; }
.pc-rc-card p { color: #cbd5e1; font-size: 14px; line-height: 1.8; }
.pc-rc-card .pc-warn { color: #fbbf24; }

/* ---- 导入预览 ---- */
.pc-preview-item { background: rgba(15,23,42,.7); border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; padding: 14px; margin-bottom: 12px; }
.pc-preview-num { color: #10b981; font-weight: 600; font-size: 13px; margin-bottom: 8px; }
.pc-preview-item img { max-width: 100%; max-height: 260px; border-radius: 8px; margin: 0 0 10px; display: block; }
.pc-preview-item .pc-textarea { margin-bottom: 0; }
</style>`;
    const styleEl = document.createElement('style');
    styleEl.textContent = CSS.replace(/<\/?style>/g, '');
    document.head.appendChild(styleEl);
})();

// HTML 转义（防止用户输入 XSS）
function escapeHtml(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// 是否已登录
function isLoggedInPro() {
    const u = document.body.getAttribute('data-username');
    return !!(u && u !== 'None' && u !== '');
}

// ============================================
// 官方推荐（专业版）—— 与普通版 folderConfig 完全分离的独立内容
// ============================================
const proFolderConfig = {
    drowning: [
        {
            id: 'p_drown_flow', label: '溺水抢救全流程', icon: '🫁',
            content: `<h4>🫁 溺水专业抢救全流程</h4>
<div class="pc-rc-card"><h5>1. 现场安全与防护</h5>
<p>• 确认水域安全，排除暗流、涡流、水下杂物<br>• 施救者穿戴救生衣或系安全绳，严禁盲目下水<br>• 至少两人协同，明确指挥与通讯方式</p></div>
<div class="pc-rc-card"><h5>2. ABCDE 快速评估</h5>
<p>A 气道：清除泥沙、呕吐物、假牙、水草<br>B 呼吸：观察胸廓起伏 ≤ 10 秒<br>C 循环：颈动脉 / 股动脉搏动<br>D 意识：GCS 评分、瞳孔对光反射<br>E 暴露：全身检查、颈椎固定（跳水/坠落必查）</p></div>
<div class="pc-rc-card"><h5>3. 重点排查与禁忌</h5>
<p><span class="pc-warn">⚠ 必查：</span>低体温、吸入性肺炎、肺水肿、ARDS、颈椎损伤<br><span class="pc-warn">🚫 禁忌：</span>严禁倒挂控水；不随意中断复苏；不盲目搬运颈椎</p></div>`
        }
    ],
    electric: [
        {
            id: 'p_elec_flow', label: '触电专业处置', icon: '⚡',
            content: `<h4>⚡ 触电专业处置流程</h4>
<div class="pc-rc-card"><h5>1. 断电与验电规范</h5>
<p>• 高压电保持 ≥ 10 米，先联系电力部门（95598）<br>• 低压电必须先断电，再验电确认<br>• 用干燥绝缘物（木棍/绝缘杆）分离电源，禁止徒手</p></div>
<div class="pc-rc-card"><h5>2. 全身重点排查</h5>
<p>• 电流入口 / 出口：深度烧伤、炭化创面<br>• 心律失常：房颤、室早、传导阻滞<br>• 心肌损伤：肌钙蛋白、心肌酶<br>• 横纹肌溶解：CK、肌红蛋白尿<br>• 筋膜室综合征：肢体肿胀、剧痛</p></div>
<div class="pc-rc-card"><h5>3. 高危预警</h5>
<p><span class="pc-warn">⚠ 表面轻伤 ≠ 内部损伤轻</span><br><span class="pc-warn">⚠ 触电后迟发心律失常可致死，必须持续心电监护</span></p></div>`
        }
    ],
    car: [
        {
            id: 'p_car_rescue', label: '车祸创伤救援', icon: '🚗',
            content: `<h4>🚗 车祸创伤专业救援</h4>
<div class="pc-rc-card"><h5>1. 现场管控</h5>
<p>• 熄火、拉手刹、防溜车，设立警戒区<br>• 漏油车辆严禁明火，关闭电源总开关<br>• 评估车辆稳定性，防止二次倾覆</p></div>
<div class="pc-rc-card"><h5>2. 重点排查部位</h5>
<p>• 头部：瞳孔、血肿、脑脊液漏<br>• 颈椎：压痛、活动受限、神经功能<br>• 胸部：反常呼吸、血气胸<br>• 腹部：压痛、肌紧张<br>• 骨盆：挤压试验<br>• 四肢：骨折、血管神经损伤</p></div>
<div class="pc-rc-card"><h5>3. 危及生命伤情</h5>
<p><span class="pc-warn">⚠ 气道梗阻 / 张力性气胸 / 大出血休克 / 心包填塞 / 连枷胸 / 颅内高压</span><br>• 破拆优先处理「困压 + 大出血」，边解救边止血</p></div>`
        }
    ],
    earthquake: [
        {
            id: 'p_quake_rescue', label: '坍塌搜救要点', icon: '🌍',
            content: `<h4>🌍 地震坍塌搜救要点</h4>
<div class="pc-rc-card"><h5>1. 结构安全评估</h5>
<p>• 评估二次坍塌风险，稳定构件防坠落<br>• 建立安全通道，设置支撑点<br>• 进入前检测燃气泄漏与危化品</p></div>
<div class="pc-rc-card"><h5>2. 被困人员处置</h5>
<p>• 声音 / 敲击定位（三短一长）<br>• 缓慢移除压迫物，<span class="pc-warn">不可突然减压</span>（防高钾骤停）<br>• 埋压 > 1 小时，解除压迫前建立静脉通路<br>• 防止挤压综合征：肌红蛋白尿、高钾血症</p></div>
<div class="pc-rc-card"><h5>3. 环境威胁</h5>
<p>• 低氧、低体温、脱水<br>• 余震时立即撤离至安全区<br>• 粉尘防护：湿毛巾捂口鼻</p></div>`
        }
    ],
    fire: [
        {
            id: 'p_burn_rescue', label: '烧伤专业处置', icon: '🔥',
            content: `<h4>🔥 烧伤专业处置</h4>
<div class="pc-rc-card"><h5>1. 烧伤面积与深度评估</h5>
<p>• 九分法估算面积（成人单侧肢体 9%）<br>• 深度：Ⅰ 度（红斑）/ Ⅱ 度（水疱）/ Ⅲ 度（焦痂）<br>• 吸入性损伤必查：面颈烧伤、声音嘶哑、鼻毛烧焦、痰黑</p></div>
<div class="pc-rc-card"><h5>2. 处置要点</h5>
<p>• 冷却创面 10–20 分钟（流动清水，避免冰水）<br>• 不涂牙膏、酱油、药膏；不挑破水疱<br>• 保留环形饰品摘除（防肿胀卡压）<br>• 气道高危者早期插管，警惕 CO 中毒</p></div>`
        }
    ],
    cpr: [
        {
            id: 'p_cpr_quality', label: 'CPR 质控与高级气道', icon: '❤️',
            content: `<h4>❤️ CPR 质控与高级气道</h4>
<div class="pc-rc-card"><h5>1. 按压质控指标</h5>
<p>• 深度 5–6 cm，频率 100–120 次/分<br>• 胸廓充分回弹，按压中断 < 10 秒<br>• 不间断率 ≥ 90%，轮换按压者 ≤ 10 秒</p></div>
<div class="pc-rc-card"><h5>2. 高级气道管理</h5>
<p>• 首选球囊面罩（2 人操作，C-E 手法）<br>• 置入声门上气道 / 气管插管后：持续按压不中断<br>• 每 6 秒通气 1 次（10 次/分），避免过度通气<br>• 呼气末 CO₂ 波形图确认插管位置</p></div>
<div class="pc-rc-card"><h5>3. 用药与除颤配合</h5>
<p>• 室颤/无脉室速：尽早除颤，每次按压周期后复评<br>• 肾上腺素 1mg 每 3–5 分钟静推<br>• 可逆病因排查：6H6T</p></div>`
        }
    ],
    trauma: [
        {
            id: 'p_trauma_bleed', label: '止血带与创伤评估', icon: '🩸',
            content: `<h4>🩸 止血带与多发伤评估</h4>
<div class="pc-rc-card"><h5>1. 止血带使用规范</h5>
<p>• 位置：伤口近心端 5–7 cm，避开关节<br>• 记录上止血带时间，<span class="pc-warn">≥ 2 小时需减压</span><br>• 加压包扎无效时才使用止血带<br>• 禁止覆盖已扎好的止血带</p></div>
<div class="pc-rc-card"><h5>2. 多发伤快速评估 ABCDE</h5>
<p>A 气道保护 + 颈椎固定<br>B 呼吸与通气（张力性气胸减压）<br>C 循环与出血控制（骨盆带/止血带）<br>D 神经功能（GCS、瞳孔）<br>E 暴露与环境控制（保温）</p></div>
<div class="pc-rc-card"><h5>3. 休克快速判断</h5>
<p>• 皮肤湿冷、心率快、血压下降、意识改变、尿量减少<br>• 活动性出血优先控制，警惕隐匿性出血（骨盆/股骨）</p></div>`
        }
    ],
    general: [
        {
            id: 'p_gen_gear', label: '专业装备清单', icon: '📋',
            content: `<h4>📋 专业救援随行装备清单</h4>
<div class="pc-rc-card"><h5>1. 个人防护</h5>
<p>• 高可视反光背心、救援手套、护目镜<br>• 头盔、防割护具、护膝护肘<br>• 消毒凝胶、备用口罩</p></div>
<div class="pc-rc-card"><h5>2. 急救器材</h5>
<p>• 止血带 ×2、加压包扎套件、三角巾<br>• 口咽通气管、球囊面罩、CPR 面罩<br>• 颈托、夹板（可塑型/充气式）、骨盆带<br>• 瞳孔笔灯、GCS 记录卡</p></div>
<div class="pc-rc-card"><h5>3. 通用</h5>
<p>• 对讲机（备用频道）、强光手电、哨子<br>• 救援绳、安全扣、切割工具<br>• 记录本 / 防水笔（时间、处置、交接记录）</p></div>`
        }
    ]
};

// ============================================
// 专业版用户自定义数据
// ============================================
let proCustomData = { modules: [] };

function loadProCustomData(cb) {
    if (!isLoggedInPro()) {
        proCustomData = { modules: [] };
        if (cb) cb();
        return;
    }
    fetch('/api/custom/pro/my/')
        .then(r => r.json())
        .then(data => {
            proCustomData = data || { modules: [] };
            if (cb) cb();
        })
        .catch(() => { if (cb) cb(); });
}

// ============================================
// 通用深色弹窗
// ============================================
function pcModal(html) {
    let ov = document.getElementById('pcOverlay');
    if (!ov) {
        ov = document.createElement('div');
        ov.id = 'pcOverlay';
        ov.className = 'pc-overlay';
        ov.addEventListener('click', e => { if (e.target === ov) pcCloseModal(); });
        document.body.appendChild(ov);
    }
    ov.innerHTML = `<div class="pc-modal"><button class="pc-close" onclick="pcCloseModal()">✕</button><div id="pcModalBody">${html}</div></div>`;
    ov.classList.add('active');
}
function pcCloseModal() {
    const ov = document.getElementById('pcOverlay');
    if (ov) ov.classList.remove('active');
}

// ============================================
// 视图：自定义主页（官方推荐 / 我的自定义）
// ============================================
function showCustom() {
    const c = document.getElementById('content');
    c.innerHTML = `
<div class="pc-home">
    <h3>🧩 专业自定义内容</h3>
    <p class="pc-home-sub">官方推荐为专业版专属离线数据包（与普通版内容独立）；「我的自定义」内容仅专业版可见，支持卡片、文档与压缩包导入。</p>
    <div class="pc-options">
        <button class="pc-option-btn" onclick="showProRecommended()">
            <span class="pc-opt-icon">📦</span>
            <span><div class="pc-opt-title">官方推荐（专业版）</div><div class="pc-opt-desc">专业级离线图鉴与处置清单</div></span>
        </button>
        <button class="pc-option-btn" onclick="showMyProCustom()">
            <span class="pc-opt-icon">✏️</span>
            <span><div class="pc-opt-title">我的自定义</div><div class="pc-opt-desc">卡片 / 文档 / 压缩包导入</div></span>
        </button>
    </div>
</div>`;
    c.style.display = 'block';
}

// ============================================
// 视图：官方推荐（专业版）
// ============================================
function showProRecommended() {
    const c = document.getElementById('content');
    let html = '<div class="pc-home">';
    html += '<div class="pc-topbar"><h3 style="font-size:18px;">📦 官方推荐（专业版）</h3><button class="pc-back" onclick="showCustom()">← 返回</button></div>';
    html += '<p class="pc-home-sub">专业级离线内容，点击模块查看推荐图鉴。</p>';
    html += '<div class="pc-mod-grid">';
    const labels = { drowning: '溺水', electric: '触电', car: '车祸', earthquake: '坍塌', fire: '烧伤', cpr: 'CPR', trauma: '创伤', general: '通用' };
    Object.keys(proFolderConfig).forEach(k => {
        html += `<button onclick="showProRecModule('${k}')">${labels[k] || k}</button>`;
    });
    html += '</div>';
    html += '<div id="pcRecFolders"></div>';
    html += '</div>';
    c.innerHTML = html;
    c.style.display = 'block';
    // 默认选中第一个模块
    const first = Object.keys(proFolderConfig)[0];
    if (first) showProRecModule(first);
}

function showProRecModule(key) {
    const folders = proFolderConfig[key] || [];
    const box = document.getElementById('pcRecFolders');
    if (!box) return;
    // 高亮当前模块
    document.querySelectorAll('.pc-mod-grid button').forEach(b => b.style.background = '');
    document.querySelectorAll('.pc-mod-grid button').forEach(b => {
        if (b.getAttribute('onclick') && b.getAttribute('onclick').includes("'" + key + "'")) b.style.background = 'rgba(16,185,129,.25)';
    });
    let html = '<div class="pc-folder-grid">';
    folders.forEach(f => {
        html += `
<div class="pc-folder-box" onclick="pcOpenBuiltinFolder('${f.id}')">
    <div class="pc-folder-icon">${f.icon}</div>
    <div class="pc-folder-name">${escapeHtml(f.label)}</div>
</div>`;
    });
    html += '</div>';
    box.innerHTML = html || '<div class="pc-empty">该模块暂无推荐内容</div>';
}

function pcOpenBuiltinFolder(fid) {
    let hit = null;
    Object.values(proFolderConfig).forEach(arr => arr.forEach(f => { if (f.id === fid) hit = f; }));
    if (!hit) return;
    pcModal(`<h4>${hit.icon} ${escapeHtml(hit.label)}</h4><div class="pc-folder-body">${hit.content}</div>`);
}

// ============================================
// 视图：我的自定义（专业版）
// ============================================
function showMyProCustom() {
    const c = document.getElementById('content');
    let html = '<div class="pc-home">';
    html += '<div class="pc-topbar"><h3 style="font-size:18px;">✏️ 我的自定义（专业版）</h3><button class="pc-back" onclick="showCustom()">← 返回</button></div>';
    html += '<p class="pc-home-sub">仅专业人员可见。支持卡片图鉴、长文文档、压缩包批量导入。</p>';
    if (!isLoggedInPro()) {
        html += '<div class="pc-tipbar">请先登录后使用自定义功能。</div>';
    } else if (!proCustomData.modules.length) {
        html += '<div class="pc-empty">还没有自定义模块，点击下方按钮开始创建</div>';
    } else {
        html += '<div class="pc-folder-grid">';
        proCustomData.modules.forEach(m => {
            html += `
<div class="pc-folder-box" onclick="showProModuleDetail(${m.id})">
    <div class="pc-folder-icon">${m.icon || '📁'}</div>
    <div class="pc-folder-name">${escapeHtml(m.name)}</div>
    <button class="pc-del" title="删除该模块" onclick="event.stopPropagation();ProCustomAdd.removeModule(${m.id})">✕</button>
</div>`;
        });
        html += '</div>';
    }
    html += `<div style="margin-top:18px;"><button class="pc-option-btn" style="width:100%;justify-content:center;" onclick="ProCustomAdd.open('module')"><span class="pc-opt-icon">＋</span> 添加自定义模块（卡片 / 文档 / 导入）</button></div>`;
    html += '</div>';
    c.innerHTML = html;
    c.style.display = 'block';
}

// 模块详情：文件夹网格 + 添加内容
function showProModuleDetail(moduleId) {
    const m = proCustomData.modules.find(x => String(x.id) === String(moduleId));
    if (!m) return;
    const c = document.getElementById('content');
    let html = '<div class="pc-home">';
    html += `<div class="pc-topbar"><h3 style="font-size:18px;">${m.icon || '📁'} ${escapeHtml(m.name)}</h3><button class="pc-back" onclick="showMyProCustom()">← 返回</button></div>`;
    if (!m.folders.length) {
        html += '<div class="pc-empty">该模块还没有内容，点击下方按钮添加</div>';
    } else {
        html += '<div class="pc-folder-grid">';
        m.folders.forEach(f => {
            html += `
<div class="pc-folder-box" onclick="pcOpenCustomFolder(${f.id})">
    <div class="pc-folder-icon">${f.icon || '📁'}</div>
    <div class="pc-folder-name">${escapeHtml(f.name)}</div>
    <button class="pc-del" title="删除该文件夹" onclick="event.stopPropagation();ProCustomAdd.removeFolder(${f.id})">✕</button>
</div>`;
        });
        html += '</div>';
    }
    html += `<div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap;">`;
    html += `<button class="pc-option-btn" style="flex:1;justify-content:center;min-width:150px;" onclick="ProCustomAdd.open('folder:cm:${m.id}')"><span class="pc-opt-icon">＋</span> 添加内容</button>`;
    html += `</div>`;
    html += '</div>';
    c.innerHTML = html;
    c.style.display = 'block';
}

// 渲染专业版自定义文件夹内容（卡片 / 文档）
function renderProFolderContent(folder) {
    if (!folder.entries || !folder.entries.length) {
        return '<div class="pc-empty">这个文件夹还没有内容</div>';
    }
    return folder.entries
        .slice()
        .sort((a, b) => (a.sort || 0) - (b.sort || 0))
        .map((e, i) => {
            if (e.entry_type === 'doc') {
                const text = e.text ? `<div class="pc-doc-body">${escapeHtml(e.text)}</div>` : '';
                return `<div class="pc-entry-doc"><h5>${i + 1}. 📄 文档</h5>${text}</div>`;
            }
            const img = e.image ? `<img src="${e.image}" alt="图片">` : '';
            const text = e.text ? `<p>${escapeHtml(e.text)}</p>` : '';
            return `<div class="pc-entry-card"><h5>${i + 1}.</h5>${img}${text}</div>`;
        })
        .join('');
}

function pcOpenCustomFolder(folderId) {
    let hit = null;
    proCustomData.modules.forEach(m => m.folders.forEach(f => { if (String(f.id) === String(folderId)) hit = f; }));
    if (!hit) return;
    pcModal(`<h4>${hit.icon || '📁'} ${escapeHtml(hit.name)}</h4><div class="pc-folder-body">${renderProFolderContent(hit)}</div>`);
}

// ============================================
// 添加流程（卡片 / 文档 / 导入压缩包）
// ============================================
const ProCustomAdd = {
    context: null,       // {type:'module'} | {type:'folder', customModuleId}
    folderId: null,      // 卡片流程：当前编辑的文件夹
    entryNo: 1,          // 卡片流程：第几张
    _pendingImage: '',   // 卡片流程：暂存图片
    previewGroups: [],   // 导入流程：解析后的分组

    open(ctxStr) {
        if (!isLoggedInPro()) {
            alert('请先登录');
            return;
        }
        if (ctxStr === 'module') {
            this.context = { type: 'module' };
        } else if (ctxStr.startsWith('folder:cm:')) {
            this.context = { type: 'folder', customModuleId: ctxStr.replace('folder:cm:', '') };
        } else {
            return;
        }
        this._pendingImage = '';
        this.renderChoose();
    },

    renderChoose() {
        const body = `<h3>添加方式</h3>
<div class="pc-options" style="grid-template-columns:1fr;">
    <button class="pc-option-btn" onclick="ProCustomAdd.renderCardName()">
        <span class="pc-opt-icon">🃏</span>
        <span><div class="pc-opt-title">卡片图鉴</div><div class="pc-opt-desc">逐张上传图片 + 文字，适合图片为主的内容</div></span>
    </button>
    <button class="pc-option-btn" onclick="ProCustomAdd.renderDocForm()">
        <span class="pc-opt-icon">📄</span>
        <span><div class="pc-opt-title">文档</div><div class="pc-opt-desc">编写大量文字，可导入 .txt 文本文件</div></span>
    </button>
    <button class="pc-option-btn" onclick="ProCustomAdd.renderImportForm()">
        <span class="pc-opt-icon">📦</span>
        <span><div class="pc-opt-title">导入压缩包</div><div class="pc-opt-desc">上传 .zip，按文件名编号自动分组，图+文自动合并</div></span>
    </button>
</div>`;
        pcModal(body);
    },

    // ================= 卡片图鉴 =================
    renderCardName() {
        const isModule = this.context.type === 'module';
        pcModal(`
<h3>给${isModule ? '这个模块' : '这个文件夹'}取个名字</h3>
<input class="pc-input" id="pcNameInput" maxlength="50" placeholder="请输入名称，例如：城市搜救手册">
<div class="pc-actions">
    <button class="pc-btn pc-btn-ghost" onclick="ProCustomAdd.renderChoose()">上一步</button>
    <button class="pc-btn pc-btn-primary" onclick="ProCustomAdd.submitCardName()">下一步</button>
</div>`);
        setTimeout(() => document.getElementById('pcNameInput').focus(), 100);
    },

    submitCardName() {
        const name = document.getElementById('pcNameInput').value.trim();
        if (!name) { alert('名称不能为空'); return; }
        if (this.context.type === 'module') {
            const fd = new FormData();
            fd.append('name', name);
            fd.append('scope', 'pro');
            fetch('/api/custom/module/create/', { method: 'POST', body: fd })
                .then(r => r.json())
                .then(res => {
                    if (res.status !== 'ok') throw new Error(res.error || '创建失败');
                    const fd2 = new FormData();
                    fd2.append('name', name);
                    fd2.append('custom_module_id', String(res.id));
                    return fetch('/api/custom/folder/create/', { method: 'POST', body: fd2 });
                })
                .then(r => r.json())
                .then(res => {
                    if (res.status !== 'ok') throw new Error(res.error || '创建失败');
                    this.folderId = res.id;
                    this.entryNo = 1;
                    this._pendingImage = '';
                    this.renderEntry();
                })
                .catch(e => alert(e.message || '创建失败，请重试'));
        } else {
            const fd = new FormData();
            fd.append('name', name);
            fd.append('custom_module_id', this.context.customModuleId);
            fetch('/api/custom/folder/create/', { method: 'POST', body: fd })
                .then(r => r.json())
                .then(res => {
                    if (res.status !== 'ok') { alert(res.error || '创建失败'); return; }
                    this.folderId = res.id;
                    this.entryNo = 1;
                    this._pendingImage = '';
                    this.renderEntry();
                });
        }
    },

    renderEntry() {
        pcModal(`
<h3>添加第 ${this.entryNo} 张卡片</h3>
<div class="pc-step-info">每张卡片可上传图片、填写文字（至少填一项）</div>
<input type="file" accept="image/*" id="pcEntryImgInput" style="display:none;" onchange="ProCustomAdd.onPickImage(this)">
<button class="pc-img-btn" onclick="document.getElementById('pcEntryImgInput').click()">📷 上传图片（可选）</button>
<img class="pc-preview-img" id="pcEntryPreview" alt="预览">
<textarea class="pc-textarea" id="pcEntryText" placeholder="填写这段内容（可选），例如：处置要点、注意事项…"></textarea>
<div class="pc-tip">图片和文字至少填一项</div>
<div class="pc-actions">
    <button class="pc-btn pc-btn-ghost" onclick="ProCustomAdd.renderChoose()">返回</button>
    <button class="pc-btn pc-btn-ghost" onclick="ProCustomAdd.saveEntry(false)">下一张</button>
    <button class="pc-btn pc-btn-primary" onclick="ProCustomAdd.saveEntry(true)">完成</button>
</div>`);
    },

    onPickImage(input) {
        const file = input.files && input.files[0];
        if (!file) return;
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
            const maxSide = 800;
            const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
            const preview = document.getElementById('pcEntryPreview');
            preview.src = dataUrl;
            preview.style.display = 'block';
            this._pendingImage = dataUrl;
            URL.revokeObjectURL(url);
        };
        img.onerror = () => alert('图片读取失败，请换一张');
        img.src = url;
    },

    saveEntry(isFinish) {
        const text = (document.getElementById('pcEntryText').value || '').trim();
        const image = this._pendingImage || '';
        if (!text && !image) { alert('图片和文字至少填一项'); return; }
        const fd = new FormData();
        fd.append('folder_id', String(this.folderId));
        fd.append('text', text);
        if (image) fd.append('image', image);
        fetch('/api/custom/entry/add/', { method: 'POST', body: fd })
            .then(r => r.json())
            .then(res => {
                if (res.status !== 'ok') { alert(res.error || '保存失败'); return; }
                this._pendingImage = '';
                if (isFinish) {
                    pcCloseModal();
                    loadProCustomData(() => {
                        // 刷新并进入模块详情
                        if (this.context.type === 'module') {
                            const m = proCustomData.modules[proCustomData.modules.length - 1];
                            if (m) showProModuleDetail(m.id);
                        } else {
                            showMyProCustom();
                        }
                    });
                } else {
                    this.entryNo += 1;
                    this.renderEntry();
                }
            })
            .catch(() => alert('网络错误，请重试'));
    },

    // ================= 文档 =================
    renderDocForm() {
        const isModule = this.context.type === 'module';
        pcModal(`
<h3>📄 新建文档</h3>
${isModule ? '<input class="pc-input" id="pcDocModuleName" maxlength="50" placeholder="文档所属模块名，例如：专业处置手册">' : ''}
<input class="pc-input" id="pcDocTitle" maxlength="50" placeholder="文档标题，例如：化学灼伤处置规范">
<textarea class="pc-textarea" id="pcDocBody" style="min-height:220px;" placeholder="在这里编写文档内容…"></textarea>
<input type="file" accept=".txt,.md" id="pcDocFile" style="display:none;" onchange="ProCustomAdd.pickDocTxt(this)">
<button class="pc-img-btn" onclick="document.getElementById('pcDocFile').click()">📄 导入 .txt 文本（覆盖文档内容）</button>
<div class="pc-actions">
    <button class="pc-btn pc-btn-ghost" onclick="ProCustomAdd.renderChoose()">返回</button>
    <button class="pc-btn pc-btn-primary" onclick="ProCustomAdd.saveDoc()">保存文档</button>
</div>`);
    },

    pickDocTxt(input) {
        const file = input.files && input.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const ta = document.getElementById('pcDocBody');
            if (ta) ta.value = String(reader.result || '').slice(0, 20000);
        };
        reader.onerror = () => alert('文件读取失败');
        reader.readAsText(file, 'utf-8');
    },

    saveDoc() {
        const isModule = this.context.type === 'module';
        const moduleName = isModule ? (document.getElementById('pcDocModuleName').value || '').trim() : '';
        const title = (document.getElementById('pcDocTitle').value || '').trim();
        const body = (document.getElementById('pcDocBody').value || '').trim();
        if (isModule && !moduleName) { alert('请填写模块名'); return; }
        if (!title) { alert('请填写文档标题'); return; }
        if (!body) { alert('文档内容不能为空'); return; }

        const createModule = new Promise((resolve, reject) => {
            if (isModule) {
                const fd = new FormData();
                fd.append('name', moduleName);
                fd.append('scope', 'pro');
                fetch('/api/custom/module/create/', { method: 'POST', body: fd })
                    .then(r => r.json())
                    .then(res => res.status === 'ok' ? resolve(res.id) : reject(new Error(res.error || '创建失败')))
                    .catch(() => reject(new Error('网络错误')));
            } else {
                resolve(this.context.customModuleId);
            }
        });

        createModule.then(moduleId => {
            const fd = new FormData();
            fd.append('name', title);
            fd.append('custom_module_id', String(moduleId));
            return fetch('/api/custom/folder/create/', { method: 'POST', body: fd });
        })
        .then(r => r.json())
        .then(res => {
            if (res.status !== 'ok') throw new Error(res.error || '创建失败');
            const fd = new FormData();
            fd.append('folder_id', String(res.id));
            fd.append('entry_type', 'doc');
            fd.append('text', body);
            return fetch('/api/custom/entry/add/', { method: 'POST', body: fd });
        })
        .then(r => r.json())
        .then(res => {
            if (res.status !== 'ok') throw new Error(res.error || '保存失败');
            pcCloseModal();
            loadProCustomData(() => {
                if (isModule) {
                    const m = proCustomData.modules[proCustomData.modules.length - 1];
                    if (m) showProModuleDetail(m.id);
                } else {
                    showMyProCustom();
                }
            });
        })
        .catch(e => alert(e.message || '保存失败'));
    },

    // ================= 导入压缩包 =================
    renderImportForm() {
        pcModal(`
<h3>📦 导入压缩包</h3>
<div class="pc-tipbar">命名规则：图片文件名以数字开头即按编号排序；同名「编号.图片.jpg + 编号.文字.txt」自动合并为图+文卡片；未编号则每张图一张卡片。</div>
<input class="pc-input" id="pcImportName" maxlength="50" placeholder="导入后模块名，例如：坍塌救援图库">
<input type="file" accept=".zip" id="pcZipInput" style="display:none;" onchange="ProCustomAdd.parseZip(this)">
<button class="pc-img-btn" onclick="document.getElementById('pcZipInput').click()">📦 选择 .zip 压缩包</button>
<div id="pcImportStatus" style="display:none;" class="pc-tipbar"></div>
<div id="pcImportPreview"></div>
<div class="pc-actions" id="pcImportActions" style="display:none;">
    <button class="pc-btn pc-btn-ghost" onclick="ProCustomAdd.renderChoose()">返回</button>
    <button class="pc-btn pc-btn-primary" onclick="ProCustomAdd.confirmImport()">确认导入</button>
</div>`);
    },

    parseZip(input) {
        const file = input.files && input.files[0];
        if (!file) return;
        if (!/\.zip$/i.test(file.name)) { alert('仅支持 .zip 压缩包'); return; }
        const status = document.getElementById('pcImportStatus');
        status.style.display = 'block';
        status.textContent = '正在解析压缩包…';
        const fd = new FormData();
        fd.append('zip', file);
        fetch('/api/custom/pro/import/zip/', { method: 'POST', body: fd })
            .then(r => r.json())
            .then(res => {
                if (res.status !== 'ok') {
                    status.textContent = '❌ ' + (res.error || '解析失败');
                    status.style.background = 'rgba(244,63,94,.15)';
                    status.style.borderColor = '#f43f5e';
                    status.style.color = '#fda4af';
                    return;
                }
                this.previewGroups = res.groups || [];
                status.style.display = 'none';
                const box = document.getElementById('pcImportPreview');
                let html = `<div class="pc-tipbar" style="margin-top:14px;">已解析 ${res.total} 张卡片${res.tip ? '，<br>' + res.tip : ''}</div>`;
                html += '<div style="font-size:14px;color:#94a3b8;margin:10px 0 6px;">以下为导入预览，可修改每张卡片的文字说明：</div>';
                this.previewGroups.forEach((g, i) => {
                    html += `
<div class="pc-preview-item">
    <div class="pc-preview-num">卡片 ${i + 1}</div>
    ${g.image ? `<img src="${g.image}" alt="卡片${i + 1}" onerror="this.style.display='none'">` : ''}
    <textarea class="pc-textarea pc-preview-text" data-i="${i}" placeholder="填写/修改这张卡片的文字说明（可选）">${escapeHtml(g.text || '')}</textarea>
</div>`;
                });
                box.innerHTML = html;
                document.getElementById('pcImportActions').style.display = 'flex';
            })
            .catch(() => {
                status.style.display = 'block';
                status.textContent = '❌ 网络错误，请重试';
            });
    },

    confirmImport() {
        const name = (document.getElementById('pcImportName').value || '').trim();
        if (!name) { alert('请填写模块名'); return; }
        const groupsData = [];
        document.querySelectorAll('.pc-preview-text').forEach(ta => {
            const i = parseInt(ta.getAttribute('data-i'), 10);
            const g = this.previewGroups[i];
            if (!g) return;
            groupsData.push({ image: g.image || '', text: (ta.value || '').trim() });
        });
        if (!groupsData.length) { alert('没有可导入的内容'); return; }
        const fd = new FormData();
        fd.append('name', name);
        fd.append('groups', JSON.stringify(groupsData));
        fetch('/api/custom/pro/import/confirm/', { method: 'POST', body: fd })
            .then(r => r.json())
            .then(res => {
                if (res.status !== 'ok') { alert(res.error || '导入失败'); return; }
                pcCloseModal();
                loadProCustomData(() => {
                    const m = proCustomData.modules.find(x => String(x.id) === String(res.id));
                    if (m) showProModuleDetail(m.id);
                    else showMyProCustom();
                });
            })
            .catch(() => alert('网络错误，请重试'));
    },

    // ================= 删除 =================
    removeModule(id) {
        if (!confirm('确定删除该自定义模块及其全部内容吗？')) return;
        const fd = new FormData();
        fd.append('type', 'module');
        fd.append('id', String(id));
        fetch('/api/custom/delete/', { method: 'POST', body: fd })
            .then(r => r.json())
            .then(res => {
                if (res.status === 'ok') loadProCustomData(showMyProCustom);
                else alert(res.error || '删除失败');
            });
    },

    removeFolder(id) {
        if (!confirm('确定删除该自定义文件夹吗？')) return;
        const fd = new FormData();
        fd.append('type', 'folder');
        fd.append('id', String(id));
        fetch('/api/custom/delete/', { method: 'POST', body: fd })
            .then(r => r.json())
            .then(res => {
                if (res.status === 'ok') {
                    loadProCustomData(() => {
                        const m = proCustomData.modules.find(x => x.folders.some(f => String(f.id) === String(id)));
                        if (m) showProModuleDetail(m.id);
                        else showMyProCustom();
                    });
                } else alert(res.error || '删除失败');
            });
    },
};
