// ============================================
// 人脸识别摄像头组件（登录页 + 个人中心共用）
// openFaceCamera(onCapture) : 打开摄像头拍照，拍照后回调 base64 图片
// closeFaceCamera()         : 关闭摄像头
// showFaceNotice(msg)       : 半透明提示弹窗
// ============================================
(function () {
    'use strict';

    var _stream = null;
    var _modal = null;
    var _notice = null;

    // ---------- 摄像头模态框 ----------
    function ensureModal() {
        if (_modal) return;
        _modal = document.createElement('div');
        _modal.className = 'face-modal-mask';
        _modal.innerHTML =
            '<div class="face-modal">' +
            '<h3>人脸识别</h3>' +
            '<p class="face-modal-tip">请将面部正对摄像头，光线充足，保持清晰</p>' +
            '<div class="face-video-wrap">' +
            '<video autoplay playsinline muted></video>' +
            '<span class="face-video-empty">正在启动摄像头…</span>' +
            '</div>' +
            '<div class="face-modal-btns">' +
            '<button type="button" class="face-btn-photo">拍 照</button>' +
            '<button type="button" class="face-btn-cancel">取 消</button>' +
            '</div>' +
            '</div>';
        document.body.appendChild(_modal);
        _modal.querySelector('.face-btn-cancel').addEventListener('click', closeFaceCamera);
    }

    function stopStream() {
        if (_stream) {
            _stream.getTracks().forEach(function (t) { t.stop(); });
            _stream = null;
        }
    }

    function openFaceCamera(onCapture) {
        ensureModal();
        var video = _modal.querySelector('video');
        var empty = _modal.querySelector('.face-video-empty');
        _modal.style.display = 'flex';

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            closeFaceCamera();
            showFaceNotice('当前浏览器不支持摄像头，请使用 Chrome / Edge 并允许摄像头权限');
            return;
        }

        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
            .then(function (s) {
                _stream = s;
                video.srcObject = s;
                video.play().catch(function () {});
                if (empty) empty.style.display = 'none';
            })
            .catch(function () {
                closeFaceCamera();
                showFaceNotice('无法打开摄像头，请检查摄像头权限（地址栏）后重试');
            });

        // 拍照：截取当前画面并回调（限制尺寸，避免超出服务器上传大小限制）
        _modal.querySelector('.face-btn-photo').onclick = function () {
            var vw = video.videoWidth;
            var vh = video.videoHeight;
            if (!vw || !vh) {
                showFaceNotice('摄像头尚未就绪，请稍候再试');
                return;
            }
            var scale = Math.min(1, 800 / Math.max(vw, vh));
            var canvas = document.createElement('canvas');
            canvas.width = Math.round(vw * scale);
            canvas.height = Math.round(vh * scale);
            canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
            var dataUrl = canvas.toDataURL('image/jpeg', 0.85);
            closeFaceCamera();
            if (onCapture) onCapture(dataUrl);
        };
    }

    function closeFaceCamera() {
        stopStream();
        if (_modal) {
            _modal.style.display = 'none';
            var v = _modal.querySelector('video');
            if (v) v.srcObject = null;
        }
    }

    // ---------- 半透明提示弹窗 ----------
    function ensureNotice() {
        if (_notice) return;
        _notice = document.createElement('div');
        _notice.className = 'face-notice-mask';
        _notice.innerHTML =
            '<div class="face-notice-box">' +
            '<p></p>' +
            '<button type="button">我知道了</button>' +
            '</div>';
        document.body.appendChild(_notice);
        _notice.addEventListener('click', function (e) {
            if (e.target === _notice || e.target.tagName === 'BUTTON') {
                _notice.style.display = 'none';
            }
        });
    }

    function showFaceNotice(msg) {
        ensureNotice();
        _notice.querySelector('p').textContent = msg || '';
        _notice.style.display = 'flex';
    }

    // 页面卸载时释放摄像头
    window.addEventListener('beforeunload', stopStream);

    window.openFaceCamera = openFaceCamera;
    window.closeFaceCamera = closeFaceCamera;
    window.showFaceNotice = showFaceNotice;
})();
