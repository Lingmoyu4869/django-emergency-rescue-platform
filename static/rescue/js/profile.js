// ============================================
// 个人中心页逻辑（人脸识别验证）
// 导航栏交互在 sidebar.js，摄像头组件在 face_camera.js
// ============================================
(function () {
    'use strict';

    function el(id) { return document.getElementById(id); }

    var enrolled = false;

    // 刷新人脸状态显示
    function loadStatus() {
        fetch('/api/face/status/')
            .then(function (r) { return r.json(); })
            .then(function (d) {
                if (d.error) return;
                enrolled = !!d.enrolled;

                var badge = el('face-badge');
                var state = el('face-state');
                if (enrolled) {
                    badge.textContent = '✅ 已录入';
                    badge.className = 'face-badge face-badge-ok';
                    state.textContent = d.enabled
                        ? '已开启人脸登录，可在登录页点击「人脸」刷脸登录'
                        : '尚未开启人脸登录，可在下方开启';
                    el('btn-face-enroll').textContent = '📷 重新录入';
                    el('face-switch-wrap').style.display = 'inline-flex';
                    el('face-switch').checked = !!d.enabled;
                    el('btn-face-delete').style.display = 'inline-block';
                } else {
                    badge.textContent = '❌ 未录入';
                    badge.className = 'face-badge face-badge-no';
                    state.textContent = '录入人脸后，即可在登录页选择人脸登录';
                    el('btn-face-enroll').textContent = '📷 录入人脸';
                    el('face-switch-wrap').style.display = 'none';
                    el('btn-face-delete').style.display = 'none';
                }
            })
            .catch(function () { /* 忽略网络错误 */ });
    }

    // 录入 / 重新录入人脸
    el('btn-face-enroll').addEventListener('click', function () {
        openFaceCamera(function (dataUrl) {
            var form = new FormData();
            form.append('image', dataUrl);

            fetch('/api/face/register/', { method: 'POST', body: form })
                .then(function (r) { return r.json(); })
                .then(function (d) {
                    if (d.status === 'ok') {
                        showFaceNotice('✅ ' + d.msg);
                        loadStatus();
                    } else {
                        showFaceNotice(d.msg || d.error || '录入失败，请重试');
                    }
                })
                .catch(function () { showFaceNotice('网络错误，请重试'); });
        });
    });

    // 开启 / 关闭人脸登录
    el('face-switch').addEventListener('change', function () {
        var self = this;
        var form = new FormData();
        form.append('enabled', self.checked ? 'true' : 'false');

        fetch('/api/face/toggle/', { method: 'POST', body: form })
            .then(function (r) { return r.json(); })
            .then(function (d) {
                if (d.status === 'ok') {
                    showFaceNotice(self.checked ? '已开启人脸登录' : '已关闭人脸登录');
                } else {
                    showFaceNotice(d.error || '操作失败，请重试');
                }
                loadStatus();
            })
            .catch(function () { showFaceNotice('网络错误，请重试'); loadStatus(); });
    });

    // 删除人脸数据
    el('btn-face-delete').addEventListener('click', function () {
        if (!confirm('确定删除人脸数据吗？删除后需重新录入才能使用人脸登录。')) return;

        fetch('/api/face/delete/', { method: 'POST', body: new FormData() })
            .then(function (r) { return r.json(); })
            .then(function (d) {
                if (d.status === 'ok') {
                    showFaceNotice('已删除人脸数据');
                    loadStatus();
                } else {
                    showFaceNotice(d.error || '删除失败，请重试');
                }
            })
            .catch(function () { showFaceNotice('网络错误，请重试'); });
    });

    // 初始化
    loadStatus();
})();
