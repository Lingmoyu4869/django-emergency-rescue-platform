// ============================================
// 统一导航栏交互逻辑（全站共用）
// 修改此处 = 所有页面导航栏行为同时修改
// ============================================

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');
    const btn = document.getElementById('toggleBtn');

    sidebar.classList.toggle('open');
    overlay.classList.toggle('open');

    // 按钮图标切换
    if (sidebar.classList.contains('open')) {
        btn.innerText = "✕"; // 打开时显示叉号
    } else {
        btn.innerText = "☰"; // 关闭时显示汉堡
    }
}
