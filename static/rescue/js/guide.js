// ============================================
// 本页使用说明（全站共用浮标 + 弹窗）
// 文案按页面 key 配置；首次进入高亮 10 秒（localStorage 记已看过）
// 注意：类名 / ID 统一 pguide- 前缀，避免与各页面原有 guideModal 等冲突
// 改动文案后可把 STORAGE_VER 升级，让老用户再看一次
// ============================================
(function () {
    'use strict';

    var STORAGE_VER = 'v1';
    var HINT_MS = 10000;

    // ---------------- 各页面说明文案 ----------------
    var GUIDE_CONTENT = {
        self_rescue: {
            title: '🚨 急救·马上救',
            sub: '人在伤者 / 险情现场时用这一页，跟着引导卡一步步做',
            intro: '不用先看完整本手册：选场景 → 打开引导卡 → 屏幕上每一屏只告诉你现在该做什么。',
            steps: [
                { title: '找对应场景', text: '在「伤员急救 / 事故逃生」里点对应的卡片；上方「急救手册」是可以直接查的长文详解。' },
                { title: '跟着卡片做', text: '点开卡片后按屏幕提示一步步操作，每一步都有明确动作、别做的事和停止信号。' },
                { title: '让档案自动带出信息', text: '如果家人档案已填，播放弹窗顶部可选择「本次为谁施救」，会自动带出住址、血型、过敏史、用药和紧急联系人，打 120 时照着念就行。' },
                { title: '更多工具', text: '底部「更多工具」里看档案识别出的家庭风险卡片，也可以点「＋ 添加自定义模块」放自己的内容。' }
            ],
            tips: [
                '不填档案也能正常用，只是不会自动带出个人信息。',
                '情况危急时第一时间拨打 120 / 119，卡片是辅助指引，不要只盯着手机。',
                '不确定自己该不该靠近时，先去「路人帮看看」判断现场。'
            ]
        },
        ai: {
            title: '🤳 路人帮看看',
            sub: '你是路过 / 围观的群众，不确定要不要帮时，先判断现场',
            intro: '拍照只是给个初步参考，真正的现场情况以你亲眼看到为准，系统会告诉你「要不要靠近、现在最该做哪件对的事」。',
            steps: [
                { title: '拍现场照片', text: '点「拍现场 / 从相册选」上传一张现场图，选完会自动给一个初步猜测（识别可能不准，可忽略）。' },
                { title: '核对现场情况', text: '在黄色徽章里点选你亲眼看到的真实情况，认不准的可以点掉；也可以展开补充一句话描述（如：着火、有人倒地、有老人）。' },
                { title: '看该怎么做', text: '点「开始分析」，按结果决定要不要靠近、最该做哪件对的事；需要进一步操作时可跳转到对应急救引导卡。' }
            ],
            tips: [
                '不要为了拍照靠近火、电、车道等危险源，先保证自己安全。',
                '伤员就在眼前（家属 / 同伴）时不用拍照，直接去「急救·马上救」跟着卡片做。',
                '需要急救时及时拨打 120 / 119，别只依赖识别结果。'
            ]
        },
        knowledge: {
            title: '📚 知识库',
            sub: '搜关键词、按分类找急救资料，点条目直接阅读',
            intro: '这里是图文资料库，适合提前学习和随时查阅；真遇到险情请直接去「急救·马上救」跟着卡片操作。',
            steps: [
                { title: '搜索', text: '顶部输入关键词（如：心肺复苏 / 噎住 / 骨折 / AED）快速筛选相关内容。' },
                { title: '按分类浏览', text: '用快捷标签或分类标签查看全部条目，点条目在本页直接阅读详情。' },
                { title: '下载与官方内容库', text: '部分内容可点「⬇ 下载到账户」离线查看；右上角「📦 官方内容库」可浏览全部官方场景包。' }
            ],
            tips: [
                '真发生险情时别翻长文，直接回首页「急救·马上救」按卡片一步步做。',
                '交互式引导卡在「急救·马上救」播放，知识库里主要是文字 / 图鉴阅读。'
            ]
        },
        memo: {
            title: '📋 应急预案备忘录',
            sub: '备忘录、家人档案、公司档案、应急清单都在这里',
            intro: '提前把家人健康信息、公司逃生路线和个人备忘存好，紧急时急救卡片和地震 / 火灾演练会自动带出这些信息。',
            steps: [
                { title: '添加内容', text: '点右上角 ➕，选择「备忘录 / 家人档案 / 公司档案」开始填写；右上角 🔍 可以搜索已有内容。' },
                { title: '家人档案', text: '填姓名、与本人关系、年龄、血型、过敏史、慢性病史、日常用药、联系信息等。若为孕妇，「是否孕妇」选「是」并填孕周；还可以上传病历 / 检查报告图片。' },
                { title: '风险识别', text: '填写健康状况后，系统会自动识别风险卡片并推荐对应的急救器械和应急清单，可在提示区一键生成。' },
                { title: '公司档案', text: '填所在楼层、安全出口、逃生路线、集合点等；地震 / 火灾预警演练选「我在公司」时会读出这份逃生预案。' },
                { title: '应急清单', text: '点右上角 📋 打开待办清单：可从备忘录推荐或档案风险一键加入，也可以自己新建清单。' }
            ],
            tips: [
                '档案里的住址、血型、过敏史、联系人会在急救卡片中自动带出，120 报警时可直接照着说。',
                '右上角 🚨 可以模拟地震预警，体验「在家 / 在公司」两种场景演示。',
                '内容只有当前账号可见；删除档案会同时删掉相关记录，操作前请确认。'
            ]
        },
        profile: {
            title: '👤 个人中心',
            sub: '管理账号信息、权限等级、认证状态和安全验证',
            intro: '这里可以查看当前账号的权限等级和认证情况，也可以修改用户名、密码，设置手势密码和人脸登录。',
            steps: [
                { title: '查看权限与认证', text: '查看当前权限等级（4 级普通用户 / 1-3 级专业人员）和认证状态；专业版「详细步骤」需要 1-3 级权限，普通用户按提示到认证页认证。' },
                { title: '修改账号信息', text: '在「修改用户名」「修改密码」中更新登录信息，保存后下次登录生效。' },
                { title: '手势密码', text: '设置后进入「专业救援指南」需要先画手势解锁，主要用于专业用户保护专业内容。' },
                { title: '人脸识别', text: '录入人脸后，登录页可点「人脸」刷脸登录；需要浏览器授予摄像头权限（推荐 Chrome / Edge）。' }
            ],
            tips: [
                '普通用户（4 级）点专业版会被引导到认证页，输入有效证书编号即可升级为 3 级专业人员。',
                '忘记手势密码可在解锁界面用账号密码验证后重置。',
                '人脸与手势信息只保存在当前账号下，可随时清除。'
            ]
        },
        pro: {
            title: '🚑 专业救援指南',
            sub: '专业人员的详细处置流程（1-3 级权限可用）',
            intro: '这一页是给通过认证的专业人员使用的详细指南，和普通版内容分开存储；首次进入需要先完成手势解锁。',
            steps: [
                { title: '选择急救主题', text: '点上方按钮查看溺水、触电、车祸创伤、坍塌救援、烧伤、标准 CPR、多发伤评估、通用原则等详细内容。' },
                { title: '专业版自定义', text: '点「🧩 自定义」进入专业版内容区：可以查看「官方推荐（专业版）」，也可以管理「我的自定义」内容。' },
                { title: '返回普通版', text: '点页面上的「← 返回」按钮可以回到自救首页。' }
            ],
            tips: [
                '普通用户（4 级）无法直接进入，需要先在认证页完成专业人员认证。',
                '首次进入按页面提示设置手势密码；忘记密码可用账号密码验证重置。',
                '本页的指南和自定义内容仅专业人员可见，与普通版隔离。'
            ]
        }
    };

    // ---------------- DOM & 状态 ----------------
    var root = document.querySelector('.pguide-root');
    if (!root) return;

    var page = root.getAttribute('data-guide-page') || '';
    var content = GUIDE_CONTENT[page];
    if (!content) return;

    var fab = document.getElementById('pguideFab');
    var hint = document.getElementById('pguideHint');
    var hintClose = document.getElementById('pguideHintClose');
    var overlay = document.getElementById('pguideOverlay');
    var titleEl = document.getElementById('pguideTitle');
    var subEl = document.getElementById('pguideSub');
    var bodyEl = document.getElementById('pguideBody');
    var closeBtn = document.getElementById('pguideClose');
    var okBtn = document.getElementById('pguideOk');
    if (!fab || !overlay || !bodyEl) return;

    var storageKey = 'guide_seen_' + STORAGE_VER + '_' + page;

    function isSeen() {
        try {
            return localStorage.getItem(storageKey) === '1';
        } catch (e) {
            return true; // 无法读 localStorage 时不再反复提示
        }
    }
    function markSeen() {
        try { localStorage.setItem(storageKey, '1'); } catch (e) { /* ignore */ }
    }

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // ---------------- 渲染内容 ----------------
    function renderGuide() {
        titleEl.textContent = content.title || '本页说明';
        subEl.textContent = content.sub || '';
        var html = '';
        if (content.intro) {
            html += '<p class="pguide-intro">' + esc(content.intro) + '</p>';
        }
        if (content.steps && content.steps.length) {
            html += '<div class="pguide-steps">';
            content.steps.forEach(function (s, i) {
                html += '<div class="pguide-step">'
                    + '<div class="pguide-step-no">' + (i + 1) + '</div>'
                    + '<div class="pguide-step-main">'
                    + (s.title ? '<div class="pguide-step-title">' + esc(s.title) + '</div>' : '')
                    + '<div class="pguide-step-text">' + esc(s.text) + '</div>'
                    + '</div></div>';
            });
            html += '</div>';
        }
        if (content.tips && content.tips.length) {
            html += '<div class="pguide-tips"><div class="pguide-tips-title">💡 小提示</div><ul>';
            content.tips.forEach(function (t) {
                html += '<li>' + esc(t) + '</li>';
            });
            html += '</ul></div>';
        }
        bodyEl.innerHTML = html;
        bodyEl.scrollTop = 0;
    }

    // ---------------- 打开 / 关闭弹窗 ----------------
    var lastActive = null;

    function openGuide() {
        hideHint();
        markSeen();
        lastActive = document.activeElement;
        overlay.classList.add('open');
        overlay.setAttribute('aria-hidden', 'false');
        renderGuide();
        setTimeout(function () { try { closeBtn.focus(); } catch (e) { /* ignore */ } }, 30);
    }

    function closeGuide() {
        overlay.classList.remove('open');
        overlay.setAttribute('aria-hidden', 'true');
        if (lastActive && typeof lastActive.focus === 'function') {
            try { lastActive.focus(); } catch (e) { /* ignore */ }
        }
    }

    // ---------------- 首次提示 ----------------
    var hintTimer = null;

    function hideHint() {
        if (hint) hint.classList.remove('show');
        if (fab) fab.classList.remove('pguide-pulse');
        if (hintTimer) {
            clearTimeout(hintTimer);
            hintTimer = null;
        }
    }

    function showFirstHint() {
        if (!hint || isSeen()) return;
        fab.classList.add('pguide-pulse');
        hint.classList.add('show');
        hintTimer = setTimeout(function () {
            hideHint();
            markSeen(); // 自动收起也算已提示过，避免每次进入都闪
        }, HINT_MS);
    }

    // ---------------- 事件绑定 ----------------
    fab.addEventListener('click', function (e) {
        e.stopPropagation();
        openGuide();
    });

    if (hint) {
        hint.addEventListener('click', function (e) {
            if (e.target === hintClose) return;
            openGuide();
        });
        hint.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openGuide();
            }
        });
    }
    if (hintClose) {
        hintClose.addEventListener('click', function (e) {
            e.stopPropagation();
            hideHint();
            markSeen();
        });
    }

    closeBtn.addEventListener('click', closeGuide);
    okBtn.addEventListener('click', closeGuide);
    overlay.addEventListener('click', function (e) {
        if (e.target === overlay) closeGuide();
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && overlay.classList.contains('open')) closeGuide();
    });

    // 页面加载后稍等一下再亮提示，避免和页面首屏动画打架
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            setTimeout(showFirstHint, 400);
        });
    } else {
        setTimeout(showFirstHint, 400);
    }
})();
