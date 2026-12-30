// ============================================
// 手势密码组件（4×4 点阵画板）
// 场景1：专业救援页面（/pro/）进入解锁 / 首次设置
// 场景2：个人中心（/profile/）设置 / 重新设置 / 清除
// 安全：手势密码在后端比对（SHA256 加盐哈希），本文件只负责绘制与交互
// ============================================

(function () {
    'use strict';

    // ---------- 注入公共样式 ----------
    if (!document.getElementById('gesture-lock-style')) {
        var style = document.createElement('style');
        style.id = 'gesture-lock-style';
        style.textContent = [
            /* 通用弹窗遮罩 */
            '.gesture-overlay{position:fixed;inset:0;background:rgba(15,23,42,0.55);display:flex;align-items:center;justify-content:center;z-index:99999;backdrop-filter:blur(3px);}',
            '.gesture-modal{background:#fff;border-radius:18px;padding:28px 30px;width:92%;max-width:360px;position:relative;box-shadow:0 24px 70px rgba(0,0,0,.35);animation:gesturePop .25s ease;}',
            '@keyframes gesturePop{from{transform:scale(.92);opacity:0}to{transform:scale(1);opacity:1}}',
            '.gesture-modal h3{color:#1e293b;font-size:18px;text-align:center;margin-bottom:6px;font-weight:600;}',
            '.gesture-close{position:absolute;top:10px;right:12px;border:none;background:none;color:#94a3b8;font-size:16px;cursor:pointer;padding:4px;}',
            '.gesture-close:hover{color:#f5576c;}',
            '.gesture-tip{color:#64748b;font-size:13px;text-align:center;margin:0 0 14px;line-height:1.6;min-height:20px;}',
            '.gesture-tip-err{color:#dc2626;font-weight:600;}',
            '.gesture-tip-ok{color:#16a34a;font-weight:600;}',
            '.gesture-pad-box{margin:6px 0 16px;}',
            '.gesture-back-btn{display:block;margin:0 auto;padding:9px 22px;border:none;border-radius:9px;background:#f1f5f9;color:#475569;font-size:14px;cursor:pointer;font-family:inherit;}',
            '.gesture-back-btn:hover{background:#e2e8f0;}',
            '.gesture-forgot-link{display:block;text-align:center;margin:2px auto 0;border:none;background:none;color:#667eea;font-size:13px;cursor:pointer;padding:6px;font-family:inherit;}',
            '.gesture-forgot-link:hover{color:#4c5bd6;text-decoration:underline;}',
            '.gesture-pwd-box{padding:6px 0 10px;}',
            '.gesture-pwd-box input{width:100%;padding:11px 14px;border:2px solid #e2e8f0;border-radius:10px;font-size:15px;outline:none;margin-bottom:10px;font-family:inherit;box-sizing:border-box;}',
            '.gesture-pwd-box input:focus{border-color:#667eea;background:#fff;}',
            '.gesture-pwd-box button{width:100%;padding:11px;border:none;border-radius:10px;background:linear-gradient(135deg,#667eea,#764ba2);color:#fff;font-size:15px;font-weight:600;cursor:pointer;font-family:inherit;}',
            '.gesture-pwd-box button:disabled{opacity:.6;cursor:not-allowed;}',
            /* 专业救援页锁定遮罩 */
            '.pro-lock-overlay{position:fixed;inset:0;background:linear-gradient(135deg,#0f172a,#1e293b);z-index:9999;display:none;align-items:center;justify-content:center;flex-direction:column;padding:20px;}',
            '.pro-lock-overlay.active{display:flex;}',
            '.pro-lock-card{background:#0b1220;border:1px solid #334155;border-radius:20px;padding:30px 34px;width:92%;max-width:400px;text-align:center;}',
            '.pro-lock-card h2{color:#e2e8f0;font-size:20px;margin-bottom:6px;}',
            '.pro-lock-card .sub{color:#64748b;font-size:13px;margin-bottom:18px;line-height:1.6;}',
            '.pro-lock-tip{color:#94a3b8;font-size:14px;margin:0 0 16px;line-height:1.6;min-height:22px;}',
            '.pro-lock-tip.err{color:#f87171;}',
            '.pro-lock-tip.ok{color:#4ade80;}',
            '.pro-lock-wait{color:#fbbf24;font-size:16px;padding:40px 0;}',
            '.pro-lock-back{margin-top:18px;color:#64748b;font-size:14px;text-decoration:none;display:inline-block;padding:8px 20px;border:1px solid #334155;border-radius:9px;font-family:inherit;}',
            '.pro-lock-back:hover{color:#e2e8f0;border-color:#475569;}',
            '.pro-lock-forgot{margin-top:14px;color:#94a3b8;font-size:13px;text-decoration:none;display:inline-block;cursor:pointer;font-family:inherit;}',
            '.pro-lock-forgot:hover{color:#e2e8f0;text-decoration:underline;}',
            '.pro-lock-pwd{margin-top:6px;}',
            '.pro-lock-pwd input{width:100%;padding:12px 14px;border:1px solid #334155;border-radius:10px;background:#0b1220;color:#e2e8f0;font-size:15px;outline:none;margin-bottom:12px;box-sizing:border-box;font-family:inherit;}',
            '.pro-lock-pwd input:focus{border-color:#667eea;}',
            '.pro-lock-pwd button{width:100%;padding:12px;border:none;border-radius:10px;background:linear-gradient(135deg,#667eea,#764ba2);color:#fff;font-size:15px;font-weight:600;cursor:pointer;font-family:inherit;}',
            '.pro-lock-pwd button:disabled{opacity:.6;cursor:not-allowed;}',
            /* 专业页内容锁定时的模糊效果 */
            '.pro-blur{filter:blur(8px);pointer-events:none;user-select:none;}'
        ].join('\n');
        document.head.appendChild(style);
    }

    // ============================================
    // 4×4 手势画板组件
    // onComplete(pattern: "0,1,2,3"), onError(msg)
    // ============================================
    window.GesturePad = function (container, opts) {
        opts = opts || {};
        var size = opts.size || 260;
        var rows = 4, cols = 4, pad = 30;
        var cell = (size - pad * 2) / (cols - 1);
        var NS = 'http://www.w3.org/2000/svg';

        var pts = [];
        for (var r = 0; r < rows; r++) {
            for (var c = 0; c < cols; c++) {
                pts.push({ x: pad + c * cell, y: pad + r * cell });
            }
        }

        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 ' + size + ' ' + size);
        svg.style.width = size + 'px';
        svg.style.height = size + 'px';
        svg.style.touchAction = 'none';
        svg.style.cursor = 'crosshair';
        svg.style.background = '#f8fafc';
        svg.style.borderRadius = '16px';
        svg.style.border = '2px solid #e2e8f0';
        svg.style.display = 'block';
        svg.style.margin = '0 auto';
        svg.style.boxSizing = 'content-box';

        var line = document.createElementNS(NS, 'path');
        line.setAttribute('fill', 'none');
        line.setAttribute('stroke', '#667eea');
        line.setAttribute('stroke-width', 4);
        line.setAttribute('stroke-linecap', 'round');
        line.setAttribute('stroke-linejoin', 'round');

        var gDots = document.createElementNS(NS, 'g');
        pts.forEach(function (p) {
            var c = document.createElementNS(NS, 'circle');
            c.setAttribute('cx', p.x);
            c.setAttribute('cy', p.y);
            c.setAttribute('r', 10);
            c.setAttribute('fill', '#cbd5e1');
            c.setAttribute('stroke', '#94a3b8');
            c.setAttribute('stroke-width', 2);
            gDots.appendChild(c);
        });

        svg.appendChild(line);
        svg.appendChild(gDots);
        container.appendChild(svg);

        var seq = [];
        var drawing = false;
        var lastX = null, lastY = null;

        function loc(evt) {
            var rect = svg.getBoundingClientRect();
            var scale = size / rect.width;
            return { x: (evt.clientX - rect.left) * scale, y: (evt.clientY - rect.top) * scale };
        }

        function near(p) {
            var best = -1, bestD = 26;
            pts.forEach(function (q, i) {
                var d = Math.hypot(p.x - q.x, p.y - q.y);
                if (d < bestD) { bestD = d; best = i; }
            });
            return best;
        }

        function render() {
            Array.prototype.forEach.call(gDots.children, function (c, i) {
                var on = seq.indexOf(i) !== -1;
                c.setAttribute('fill', on ? '#667eea' : '#cbd5e1');
                c.setAttribute('r', on ? 12 : 10);
            });
            var d = '';
            if (seq.length) {
                d = 'M ' + pts[seq[0]].x + ' ' + pts[seq[0]].y;
                for (var i = 1; i < seq.length; i++) {
                    d += ' L ' + pts[seq[i]].x + ' ' + pts[seq[i]].y;
                }
            }
            if (drawing && seq.length && lastX !== null) {
                d += ' L ' + lastX + ' ' + lastY;
            }
            line.setAttribute('d', d);
        }

        function onDown(e) {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            drawing = true;
            seq = [];
            lastX = lastY = null;
            svg.setPointerCapture(e.pointerId);
            onMove(e);
        }

        function onMove(e) {
            if (!drawing) return;
            var p = loc(e);
            var idx = near(p);
            if (idx !== -1 && seq.indexOf(idx) === -1) {
                seq.push(idx);
                lastX = pts[idx].x;
                lastY = pts[idx].y;
            } else {
                lastX = p.x;
                lastY = p.y;
            }
            render();
        }

        function onUp() {
            if (!drawing) return;
            drawing = false;
            lastX = lastY = null;
            render();
            var s = seq.join(',');
            var ok = seq.length >= 4;
            setTimeout(function () { seq = []; render(); }, 350);
            if (ok) {
                if (opts.onComplete) opts.onComplete(s);
            } else {
                if (opts.onError) opts.onError('请连接至少 4 个点');
            }
        }

        svg.addEventListener('pointerdown', onDown);
        svg.addEventListener('pointermove', onMove);
        svg.addEventListener('pointerup', onUp);
        svg.addEventListener('pointercancel', onUp);

        this.clear = function () { seq = []; lastX = lastY = null; render(); };
        this.destroy = function () { container.innerHTML = ''; };
    };

    // ============================================
    // 通用手势弹窗（个人中心用）
    // opts: { title, tip, onComplete(pattern), onCancel }
    // 返回: { close(), setTip(text, cls) }
    // ============================================
    function openGestureModal(opts) {
        var overlay = document.createElement('div');
        overlay.className = 'gesture-overlay';
        overlay.innerHTML =
            '<div class="gesture-modal">' +
            '<button class="gesture-close" title="关闭">✕</button>' +
            '<h3></h3>' +
            '<p class="gesture-tip"></p>' +
            '<div class="gesture-pad-box"></div>' +
            '<button class="gesture-back-btn">取消</button>' +
            '</div>';
        document.body.appendChild(overlay);

        overlay.querySelector('h3').textContent = opts.title || '';
        var tipEl = overlay.querySelector('.gesture-tip');
        tipEl.textContent = opts.tip || '';

        var pad = new GesturePad(overlay.querySelector('.gesture-pad-box'), {
            size: opts.size || 250,
            onComplete: function (pattern) {
                if (opts.onComplete) opts.onComplete(pattern);
            },
            onError: function (msg) {
                tipEl.textContent = msg;
                tipEl.className = 'gesture-tip gesture-tip-err';
            }
        });

        function close() {
            pad.destroy();
            overlay.remove();
            if (opts.onCancel) opts.onCancel();
        }
        overlay.querySelector('.gesture-close').addEventListener('click', close);
        overlay.querySelector('.gesture-back-btn').addEventListener('click', close);
        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) close();
        });

        // 忘记手势密码入口（仅在需要验证原手势的弹窗中出现）
        if (opts.forgot) {
            var fl = document.createElement('a');
            fl.className = 'gesture-forgot-link';
            fl.textContent = '忘记手势密码？';
            fl.addEventListener('click', function () {
                close();
                if (opts.forgot) opts.forgot();
            });
            overlay.querySelector('.gesture-back-btn').after(fl);
        }

        return {
            close: close,
            setTip: function (t, cls) {
                tipEl.textContent = t;
                tipEl.className = 'gesture-tip' + (cls ? ' gesture-tip-' + cls : '');
            }
        };
    }

    // 忘记手势密码：调用后端验证账号密码并清除手势密码
    function submitForgotPassword(password, onOk, onErr) {
        var fd = new FormData();
        fd.append('password', password);
        fetch('/api/gesture/forgot/', { method: 'POST', body: fd })
            .then(function (r) { return r.json(); })
            .then(function (d) {
                if (d.status === 'ok') {
                    if (onOk) onOk();
                } else {
                    if (onErr) onErr(d.error || '验证失败，请重试');
                }
            })
            .catch(function () { if (onErr) onErr('网络错误，请重试'); });
    }

    // 忘记手势密码弹窗（个人中心用）：账号密码 → 清除手势 → 引导重新设置
    function openForgotModal(opts) {
        var overlay = document.createElement('div');
        overlay.className = 'gesture-overlay';
        overlay.innerHTML =
            '<div class="gesture-modal">' +
            '<button class="gesture-close" title="关闭">✕</button>' +
            '<h3>忘记手势密码</h3>' +
            '<p class="gesture-tip">请输入账号密码验证身份，验证通过后将清除手势密码</p>' +
            '<div class="gesture-pwd-box">' +
            '<input type="password" placeholder="请输入账号密码">' +
            '<button type="button">验证并重置</button>' +
            '</div>' +
            '<button class="gesture-back-btn">取 消</button>' +
            '</div>';
        document.body.appendChild(overlay);

        var tipEl = overlay.querySelector('.gesture-tip');
        var input = overlay.querySelector('input');
        var btn = overlay.querySelector('button[type="button"]');
        var closed = false;

        function close() {
            if (closed) return;
            closed = true;
            overlay.remove();
            if (opts.onCancel) opts.onCancel();
        }
        overlay.querySelector('.gesture-close').addEventListener('click', close);
        overlay.querySelector('.gesture-back-btn').addEventListener('click', close);
        overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });

        function doSubmit() {
            var pwd = input.value.trim();
            if (!pwd) {
                tipEl.textContent = '请输入账号密码';
                tipEl.className = 'gesture-tip gesture-tip-err';
                return;
            }
            btn.disabled = true;
            submitForgotPassword(pwd,
                function () {
                    tipEl.textContent = '✅ 验证成功，手势密码已清除';
                    tipEl.className = 'gesture-tip gesture-tip-ok';
                    setTimeout(function () {
                        close();
                        if (opts.onSuccess) opts.onSuccess();
                    }, 600);
                },
                function (msg) {
                    tipEl.textContent = msg;
                    tipEl.className = 'gesture-tip gesture-tip-err';
                    btn.disabled = false;
                    input.value = '';
                    input.focus();
                });
        }
        btn.addEventListener('click', doSubmit);
        input.addEventListener('keydown', function (e) { if (e.key === 'Enter') doSubmit(); });
        input.focus();

        return { close: close };
    }

    // ============================================
    // 场景1：专业救援页面（/pro/）
    // 首次进入 → 设置；已设置 → 解锁
    // ============================================
    window.initProGestureLock = function () {
        var page = document.getElementById('proPage');
        if (!page) return;

        // 创建锁定遮罩
        var overlay = document.createElement('div');
        overlay.className = 'pro-lock-overlay';
        overlay.id = 'proLockOverlay';
        overlay.innerHTML =
            '<div class="pro-lock-card">' +
            '<h2>🔐 手势解锁</h2>' +
            '<p class="sub">专业救援内容受手势密码保护</p>' +
            '<p class="pro-lock-tip" id="proLockTip">安全验证中…</p>' +
            '<div id="proLockPad"></div>' +
            '<div class="pro-lock-pwd" id="proLockPwd" style="display:none;">' +
            '<input type="password" id="proLockPwdInput" placeholder="请输入账号密码验证身份" autocomplete="current-password">' +
            '<button type="button" id="proLockPwdBtn">验证并重置手势</button>' +
            '<a class="pro-lock-back" id="proLockPwdBack" href="javascript:void(0)">← 返回手势解锁</a>' +
            '</div>' +
            '<a class="pro-lock-forgot" id="proLockForgot">忘记手势密码？</a>' +
            '<a class="pro-lock-back" href="/self-rescue/">← 返回自救模块</a>' +
            '</div>';
        document.body.appendChild(overlay);

        var tip = document.getElementById('proLockTip');
        var padBox = document.getElementById('proLockPad');
        var pwdBox = document.getElementById('proLockPwd');
        var pwdInput = document.getElementById('proLockPwdInput');
        var pwdBtn = document.getElementById('proLockPwdBtn');
        var pwdBack = document.getElementById('proLockPwdBack');
        var forgotLink = document.getElementById('proLockForgot');
        var mode = 'loading';
        var first = null;

        function setTip(t, cls) {
            tip.textContent = t;
            tip.className = 'pro-lock-tip' + (cls ? ' ' + cls : '');
        }

        function freshPad() {
            padBox.innerHTML = '';
            return new GesturePad(padBox, {
                size: 268,
                onComplete: onDraw,
                onError: function (msg) { setTip(msg, 'err'); }
            });
        }

        // ---------- 忘记手势密码：账号密码验证 → 清除 → 重新设置 ----------
        function showPwd() {
            padBox.innerHTML = '';
            mode = 'forgot';
            forgotLink.style.display = 'none';
            setTip('忘记手势密码？请输入账号密码验证身份，验证通过后重新设置', '');
            pwdBox.style.display = 'block';
            pwdInput.value = '';
            pwdInput.focus();
        }

        function hidePwd() {
            pwdBox.style.display = 'none';
        }

        function goUnlock() {
            hidePwd();
            mode = 'unlock';
            forgotLink.style.display = 'inline-block';
            setTip('请输入手势密码解锁专业救援指南');
            freshPad();
        }

        function submitPwd() {
            var pwd = pwdInput.value.trim();
            if (!pwd) { setTip('请输入账号密码', 'err'); return; }
            pwdBtn.disabled = true;
            submitForgotPassword(pwd,
                function () {
                    hidePwd();
                    setTip('✅ 验证成功，请设置新的手势密码（连接至少 4 个点）', 'ok');
                    mode = 'setup1';
                    first = null;
                    freshPad();
                    pwdBtn.disabled = false;
                },
                function (msg) {
                    setTip(msg, 'err');
                    pwdBtn.disabled = false;
                    pwdInput.value = '';
                    pwdInput.focus();
                });
        }
        forgotLink.addEventListener('click', showPwd);
        pwdBtn.addEventListener('click', submitPwd);
        pwdBack.addEventListener('click', function () { if (mode === 'forgot') goUnlock(); });
        pwdInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') submitPwd(); });

        function enter() {
            overlay.classList.remove('active');
            page.classList.remove('pro-blur');
            page.style.visibility = 'visible';
        }

        function onDraw(pattern) {
            if (mode === 'unlock') {
                var fd = new FormData();
                fd.append('pattern', pattern);
                fetch('/api/gesture/verify/', { method: 'POST', body: fd })
                    .then(function (r) { return r.json(); })
                    .then(function (d) {
                        if (d.status === 'ok') {
                            setTip('✅ 解锁成功，正在进入…', 'ok');
                            sessionStorage.setItem('ep_pro_unlocked', '1');
                            setTimeout(enter, 400);
                        } else if (d.status === 'locked') {
                            setTip('⏳ ' + (d.msg || '请稍后再试'), 'err');
                            padBox.innerHTML = '<div class="pro-lock-wait">请 ' + d.wait + ' 秒后再试</div>';
                            setTimeout(freshPad, (d.wait + 1) * 1000);
                        } else {
                            setTip(d.msg || '解锁失败，请重试', 'err');
                        }
                    })
                    .catch(function () { setTip('网络错误，请重试', 'err'); });
            } else if (mode === 'setup1') {
                first = pattern;
                mode = 'setup2';
                setTip('请再次绘制，确认手势密码');
            } else if (mode === 'setup2') {
                if (pattern === first) {
                    var fd2 = new FormData();
                    fd2.append('pattern', pattern);
                    fetch('/api/gesture/set/', { method: 'POST', body: fd2 })
                        .then(function (r) { return r.json(); })
                        .then(function (d) {
                            if (d.status === 'ok') {
                                setTip('✅ 手势密码设置成功，正在进入…', 'ok');
                                sessionStorage.setItem('ep_pro_unlocked', '1');
                                setTimeout(enter, 400);
                            } else {
                                setTip(d.error || '设置失败，请重试', 'err');
                            }
                        })
                        .catch(function () { setTip('网络错误，请重试', 'err'); });
                } else {
                    mode = 'setup1';
                    first = null;
                    setTip('❌ 两次绘制不一致，请重新绘制', 'err');
                }
            }
        }

        // 初始：隐藏内容避免闪烁
        page.style.visibility = 'hidden';
        page.classList.add('pro-blur');

        // 解锁状态跟随「标签页会话」：本次页面会话解锁过则直接进入（刷新保持），
        // 关闭页面/浏览器后重新进入需再次解锁。注意不依赖服务端 unlocked，
        // 否则 6 小时 TTL 内重开页面会跳过锁屏。
        fetch('/api/gesture/status/')
            .then(function (r) { return r.json(); })
            .then(function (d) {
                // 未设置手势密码：无论标签页是否解锁过都走设置流程（防止清除手势后残留标记被放行）
                if (!d.has_pattern) {
                    overlay.classList.add('active');
                    mode = 'setup1';
                    setTip('首次进入，请设置手势密码（连接至少 4 个点）');
                    freshPad();
                    return;
                }
                // 已设置且本次标签页会话已解锁 → 直接进入
                if (sessionStorage.getItem('ep_pro_unlocked')) { enter(); return; }
                overlay.classList.add('active');
                mode = 'unlock';
                setTip('请输入手势密码解锁专业救援指南');
                freshPad();
            })
            .catch(function () {
                // 接口异常时不拦截，避免用户被锁在门外
                enter();
            });
    };

    // ============================================
    // 场景2：个人中心（/profile/）
    // 设置 / 重新设置 / 清除
    // ============================================
    window.initProfileGesture = function () {
        var badge = document.getElementById('gesture-badge');
        var state = document.getElementById('gesture-state');
        var btnSet = document.getElementById('btn-gesture-set');
        var btnClear = document.getElementById('btn-gesture-clear');
        if (!badge || !btnSet) return;

        function load() {
            fetch('/api/gesture/status/')
                .then(function (r) { return r.json(); })
                .then(function (d) {
                    if (d.has_pattern) {
                        badge.textContent = '🔒 已设置';
                        badge.className = 'face-badge face-badge-ok';
                        state.textContent = '进入专业救援指南时需绘制手势解锁，可随时重新设置或清除';
                        btnSet.textContent = '✏️ 重新设置';
                        btnClear.style.display = 'inline-block';
                    } else {
                        badge.textContent = '🔓 未设置';
                        badge.className = 'face-badge face-badge-no';
                        state.textContent = '设置后，进入专业救援指南需先绘制手势解锁';
                        btnSet.textContent = '🔒 设置手势密码';
                        btnClear.style.display = 'none';
                    }
                })
                .catch(function () { /* 忽略网络错误 */ });
        }

        // 设置 / 重新设置：旧手势验证(如已设置) → 新手势 → 确认
        function startSetFlow() {
            fetch('/api/gesture/status/')
                .then(function (r) { return r.json(); })
                .then(function (st) {
                    var hasOld = !!st.has_pattern;
                    var steps = hasOld ? ['verify', 'set1', 'set2'] : ['set1', 'set2'];
                    var idx = 0, first = null, oldPattern = null;
                    run();

                    function run() {
                        var step = steps[idx];
                        if (step === 'verify') {
                            var vm = openGestureModal({
                                title: '验证原手势密码',
                                tip: '请绘制当前手势，验证身份后即可修改',
                                forgot: function () {
                                    openForgotModal({
                                        onSuccess: function () {
                                            alert('✅ 手势密码已清除，请设置新的手势密码');
                                            load();
                                            startSetFlow();
                                        }
                                    });
                                },
                                onComplete: function (pattern) {
                                    var fd = new FormData();
                                    fd.append('pattern', pattern);
                                    fetch('/api/gesture/verify/', { method: 'POST', body: fd })
                                        .then(function (r) { return r.json(); })
                                        .then(function (d) {
                                            if (d.status === 'ok') {
                                                oldPattern = pattern;
                                                vm.close();
                                                idx++;
                                                run();
                                            } else if (d.status === 'locked') {
                                                vm.setTip(d.msg || '请稍后再试', 'err');
                                            } else {
                                                vm.setTip(d.msg || '验证失败，请重试', 'err');
                                            }
                                        })
                                        .catch(function () { vm.setTip('网络错误，请重试', 'err'); });
                                }
                            });
                        } else if (step === 'set1') {
                            first = null;
                            var m1 = openGestureModal({
                                title: '设置新手势密码',
                                tip: '请绘制新手势（连接至少 4 个点）',
                                onComplete: function (pattern) {
                                    first = pattern;
                                    m1.close();
                                    idx++;
                                    run();
                                }
                            });
                        } else if (step === 'set2') {
                            var m2 = openGestureModal({
                                title: '确认手势密码',
                                tip: '请再次绘制相同的手势',
                                onComplete: function (pattern) {
                                    if (pattern !== first) {
                                        m2.setTip('❌ 两次不一致，请重新开始', 'err');
                                        m2.close();
                                        idx = steps.indexOf('set1');
                                        first = null;
                                        setTimeout(run, 300);
                                        return;
                                    }
                                    var fd = new FormData();
                                    fd.append('pattern', pattern);
                                    if (hasOld && oldPattern) fd.append('old_pattern', oldPattern);
                                    fetch('/api/gesture/set/', { method: 'POST', body: fd })
                                        .then(function (r) { return r.json(); })
                                        .then(function (d) {
                                            if (d.status === 'ok') {
                                                m2.close();
                                                load();
                                                alert('✅ 手势密码已更新');
                                            } else {
                                                m2.setTip(d.error || '设置失败，请重试', 'err');
                                            }
                                        })
                                        .catch(function () { m2.setTip('网络错误，请重试', 'err'); });
                                }
                            });
                        }
                    }
                });
        }

        // 设置 / 重新设置手势密码按钮
        btnSet.addEventListener('click', startSetFlow);

        // 清除手势密码
        btnClear.addEventListener('click', function () {
            var cm = openGestureModal({
                title: '清除手势密码',
                tip: '请绘制当前手势密码以确认清除',
                forgot: function () {
                    openForgotModal({
                        onSuccess: function () {
                            alert('✅ 手势密码已清除');
                            load();
                        }
                    });
                },
                onComplete: function (pattern) {
                    var fd = new FormData();
                    fd.append('pattern', pattern);
                    fetch('/api/gesture/clear/', { method: 'POST', body: fd })
                        .then(function (r) { return r.json(); })
                        .then(function (d) {
                            if (d.status === 'ok') {
                                cm.close();
                                load();
                                alert('已清除手势密码');
                            } else {
                                cm.setTip(d.error || '验证失败，请重试', 'err');
                            }
                        })
                        .catch(function () { cm.setTip('网络错误，请重试', 'err'); });
                }
            });
        });

        load();
    };
})();
