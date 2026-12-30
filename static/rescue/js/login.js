// ============================================
// 登录页逻辑
// 依赖：face_camera.js（openFaceCamera / showFaceNotice）
// ============================================
(function () {
    'use strict';

    var btn = document.getElementById('btn-face-login');
    if (!btn) return;

    btn.addEventListener('click', function () {
        openFaceCamera(function (dataUrl) {
            var form = new FormData();
            form.append('image', dataUrl);

            fetch('/api/face/login/', { method: 'POST', body: form })
                .then(function (r) { return r.json(); })
                .then(function (d) {
                    if (d.status === 'ok') {
                        window.location.href = '/'; // 登录成功跳转首页
                    } else if (d.status === 'not_enrolled') {
                        // 没有任何用户录入过人脸 → 引导去个人中心录入
                        showFaceNotice('请登录后前往个人中心进行人脸识别验证');
                    } else {
                        showFaceNotice(d.msg || '人脸识别失败，请重试');
                    }
                })
                .catch(function () { showFaceNotice('网络错误，请重试'); });
        });
    });
})();
