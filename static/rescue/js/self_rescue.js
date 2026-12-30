// ============================================
// 自救指南（self_rescue）逻辑
// 6 大主题主文字 + 文件夹弹窗交互
// 文件夹图文内容在 folderContents.js（folderConfig）中
// 用户自定义内容逻辑在 custom_rescue.js 中
// ============================================

// 内置模块配置（按钮列表）
const MODULES = [
    { key: 'forest', cls: 'forest', icon: '🌲', label: '山林迷路' },
    { key: 'fire', cls: 'fire', icon: '🔥', label: '火灾逃生' },
    { key: 'earthquake', cls: 'earthquake', icon: '🌍', label: '地震自救' },
    { key: 'drown', cls: 'drown', icon: '🌊', label: '溺水自救' },
    { key: 'electric', cls: 'electric', icon: '⚡', label: '触电自救' },
    { key: 'car', cls: 'car', icon: '🚗', label: '车祸自救' },
];

// 用户自定义内容数据（从后端加载）
let customData = { modules: [], folders_by_key: {} };
// 自定义数据是否已就绪（深链打开自定义文件夹时用于重试兜底）
let customDataReady = false;

// 当前用户是否已登录
function isLoggedIn() {
    const u = document.body.getAttribute('data-username');
    return !!(u && u !== 'None' && u !== '');
}

// 在自定义数据中按 id 查找文件夹
function findCustomFolder(folderId) {
    for (const m of customData.modules) {
        for (const f of m.folders) {
            if (String(f.id) === String(folderId)) return { folder: f, module: m };
        }
    }
    for (const key of Object.keys(customData.folders_by_key)) {
        for (const f of customData.folders_by_key[key]) {
            if (String(f.id) === String(folderId)) return { folder: f, module: null };
        }
    }
    return null;
}

// 加载当前用户的全部自定义内容
function loadCustomData(cb) {
    customData = { modules: [], folders_by_key: {} };
    customDataReady = true;
    if (!isLoggedIn()) {
        buildModuleList();
        renderMoreTools();
        if (cb) cb();
        return Promise.resolve();
    }
    customDataReady = false;
    return fetch('/api/custom/my/')
        .then(r => r.json())
        .then(data => {
            customData = data || { modules: [], folders_by_key: {} };
            window.customData = customData;
            customDataReady = true;
            buildModuleList();
            renderMoreTools();
            if (cb) cb();
        })
        .catch(() => {
            customDataReady = true;
            buildModuleList();
            renderMoreTools();
            if (cb) cb();
        });
}

// 是否为"风险卡片"模块（档案识别生成，由主页卡片区展示，不在自定义模块列表重复出现）
function isRiskModule(m) {
    return !!m && m.name === '风险卡片';
}

// 是否为「📦 官方内容」模块（官方单元下载专用容器，统一从「官方内容库」管理，避免在模块列表重复展示）
function isOfficialModule(m) {
    return !!m && m.name === '📦 官方内容';
}

// 渲染「自定义」面板：以文件夹形式展示用户全部自定义文件夹
function renderMoreTools() {
    const grid = document.getElementById('customFolderGrid');
    if (!grid) return;
    const cd = customData || { modules: [], folders_by_key: {} };
    const folders = [];
    (cd.modules || []).forEach(m => {
        if (isRiskModule(m) || isOfficialModule(m)) return;
        (m.folders || []).forEach(f => folders.push({ f, modName: m.name }));
    });
    Object.keys(cd.folders_by_key || {}).forEach(k => {
        (cd.folders_by_key[k] || []).forEach(f => folders.push({ f, modName: '' }));
    });
    if (!folders.length) {
        grid.innerHTML = `<div class="custom-empty">还没有自定义文件夹<br><span>点右上角「＋ 添加自定义模块」自己制作，或到「官方」页下载官方内容库</span></div>`;
    } else {
        grid.innerHTML = folders.map(({ f, modName }) => `
<div class="custom-folder-card" onclick="openFolderAny('${f.id}')">
    <button class="cfc-del" title="删除该文件夹" onclick="event.stopPropagation();CustomAdd.removeFolder(${f.id})">✕</button>
    <span class="cfc-icon">${f.icon || '📁'}</span>
    <div class="cfc-name">${escapeHtml(f.name || '未命名文件夹')}</div>
    <div class="cfc-sub">${modName ? '🗂 ' + escapeHtml(modName) + ' · ' : ''}${(f.entries || []).length} 张卡片</div>
</div>`).join('');
    }
    if (typeof applyFoldAll === 'function') applyFoldAll();
    if (typeof applyCardSearch === 'function') applyCardSearch();
}

// 渲染左侧模块列表：内置模块(核心) + 🧰 更多工具(用户自定义模块，不占核心位)
function buildModuleList() {
    const list = document.getElementById('moduleList');
    if (!list) return;
    let html = '';
    // 内置模块（核心）
    MODULES.forEach(m => {
        html += `<button class="rescue-btn ${m.cls}" onclick="show('${m.key}')"><span class="icon">${m.icon}</span>${m.label}</button>`;
    });
    // 添加自定义模块按钮（核心区底部）
    html += `<button class="rescue-btn-add" onclick="CustomAdd.open('module')"><span>＋</span> 添加自定义模块</button>`;
    // 🧰 更多工具：官方内容库入口 + 用户自定义模块（收纳分组；风险卡片模块由主页卡片区展示）
    const mods = (customData.modules || []).filter(m => !isRiskModule(m) && !isOfficialModule(m));
    const hasOff = (customData.modules || []).some(isOfficialModule);
    if (mods.length || hasOff) {
        html += `<div class="module-group-title">🧰 更多工具 <span class="count">${mods.length + (hasOff ? 1 : 0)}</span></div>`;
        html += `
<div class="btn-wrap">
    <button class="rescue-btn custom" onclick="OfficialCatalog.openStore({mode:'lite'})">
        <span class="icon">📦</span>官方内容库
    </button>
</div>`;
        mods.forEach(m => {
            html += `
<div class="btn-wrap">
    <button class="rescue-btn custom" onclick="showCustomModule('${m.id}')">
        <span class="icon">${m.icon || '📁'}</span>${m.name}
    </button>
    <button class="del-btn" title="删除该模块" onclick="event.stopPropagation();CustomAdd.removeModule(${m.id})">✕</button>
</div>`;
        });
    }
    list.innerHTML = html;
}

// 打开自定义模块（右侧显示其文件夹面板）
function showCustomModule(moduleId) {
    const m = customData.modules.find(x => String(x.id) === String(moduleId));
    if (!m) return;
    const c = document.getElementById('content');
    let html = '<div class="content-layout">';
    html += `<div class="content-text" style="color:#64748b;font-style:italic;">自定义模块：「${m.name}」，点击右侧文件夹查看或添加内容</div>`;
    html += '<div class="folders-panel">';
    m.folders.forEach(f => {
        html += folderBoxHtml(f, `custom_${f.id}`, true);
    });
    html += addFolderBoxHtml(`folder:cm:${m.id}`);
    html += '</div>';
    html += '</div>';
    c.innerHTML = html;
    c.style.display = 'block';
}

// 文件夹图标盒子（isCustom=true 时显示删除按钮）
function folderBoxHtml(folder, fid, isCustom) {
    const del = isCustom
        ? `<button class="del-btn" title="删除该文件夹" onclick="event.stopPropagation();CustomAdd.removeFolder(${folder.id})">✕</button>`
        : '';
    return `
<div class="folder-icon-box" onclick="openFolder('${fid}', this)">
    <svg class="folder-svg" viewBox="0 0 24 24" fill="#fbbf24" stroke="#f59e0b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
    </svg>
    <div class="folder-label">${folder.icon || '📁'} ${folder.name}</div>
    ${del}
</div>`;
}

// "添加离线内容"（+号）盒子
function addFolderBoxHtml(ctxStr) {
    return `
<div class="folder-icon-box" style="border-style:dashed;border-color:#cbd5e1;background:#f8fafc;" onclick="CustomAdd.open('${ctxStr}')">
    <div style="font-size:34px;color:#94a3b8;line-height:1.2;">＋</div>
    <div class="folder-label" style="color:#94a3b8;">添加离线内容</div>
</div>`;
}

// HTML 转义（防止用户输入 XSS）
function escapeHtml(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// 判断是否为「用户自建、可编辑」的文件夹（排除官方下载模板与风险生成卡片）
function isEditableCustomFolder(folder) {
    if (!folder) return false;
    const tk = String(folder.template_key || '');
    if (/^off:/.test(tk) || /^risk:/.test(tk)) return false;
    return (folder.source || 'custom') === 'custom';
}

// 渲染自定义文件夹内容（图鉴卡片样式，自动编号 1、2、3…；自建文件夹支持编辑/删除/追加）
function renderCustomFolderContent(folder) {
    const editable = isEditableCustomFolder(folder);
    const fid = folder.id;
    const ops = e => editable
        ? `<div class="ce-ops">
<button class="ce-op" title="编辑这张卡片" onclick="CustomFolderEdit.open(${fid}, ${e.id})">✎ 编辑</button>
<button class="ce-op del" title="删除这张卡片" onclick="CustomFolderEdit.removeEntry(${fid}, ${e.id})">🗑 删除</button>
</div>`
        : '';
    let html = '';
    if (folder.entries && folder.entries.length) {
        html += folder.entries
            .slice()
            .sort((a, b) => (a.sort || 0) - (b.sort || 0))
            .map((e, i) => {
                const img = e.image ? `<img src="${e.image}" alt="图片">` : '';
                const head = e.title
                    ? `<h5>${i + 1}. ${e.icon || ''} ${escapeHtml(e.title)}${e.risk_level ? ` <span class="rgf-level">风险${escapeHtml(e.risk_level)}</span>` : ''}</h5>`
                    : `<h5>${i + 1}.</h5>`;
                const text = e.text ? `<p>${escapeHtml(e.text)}</p>` : '';
                return `<div class="custom-entry-card">${head}${img}${text}${ops(e)}</div>`;
            })
            .join('');
    } else {
        html += '<p style="color:#94a3b8;text-align:center;padding:20px 0;">这个文件夹还没有内容，点击下方按钮添加吧</p>';
    }
    if (editable) {
        html += `<button class="ce-add" onclick="CustomFolderEdit.open(${fid}, null)">＋ 追加一张卡片</button>`;
    }
    return html;
}

// 官方下载文件夹（template_key = off:<uid>）→ 走官方内容目录渲染（内容同源，编制中显示占位并自动更新）
function customFolderBody(folder) {
    if (folder && /^off:/.test(String(folder.template_key || ''))) {
        if (typeof OfficialCatalog !== 'undefined') {
            const body = OfficialCatalog.folderBodyHtml(folder);
            if (body) return body;
        }
        return '<p style="color:#94a3b8;text-align:center;padding:20px 0;">该官方内容正在编制中，稍后打开会自动更新。</p>';
    }
    return renderCustomFolderContent(folder);
}

const data = {
    forest:`【山林迷路自救指南】

📍 第一步：立即停止移动
• 发现自己迷路后，第一时间停下脚步，不要再盲目走动
• 深呼吸冷静下来，恐慌会导致判断失误
• 观察周围环境，记住来时的方向标记

🧭 第二步：辨别方向（实用方法）
【利用太阳】
• 早上6点：太阳在东方
• 中午12点：太阳在正南方（北半球）
• 下午6点：太阳在西方
• 面向太阳，右手指向是南方，左手指向是北方

【利用树木】
• 树冠茂密的一侧通常是南方（阳光充足）
• 树干上长苔藓的一侧通常是北方（阴暗潮湿）
• 树木年轮稀疏的一侧是南方，密集的一侧是北方

【利用地形】
• 水往低处流，顺着水流往下走通常能找到人烟
• 站在高处观察，寻找道路、房屋、电线等人类活动痕迹
• 夜晚寻找灯光，灯光处必有人居住

📢 第三步：发出求救信号
【声音信号】
• 吹哨子：三短声（嘟-嘟-嘟）是国际求救信号
• 敲击树干：用石头或树枝有节奏地敲击，三短一长
• 大声呼喊：间歇性呼喊"救命"，节省体力

【视觉信号】
• 白天：用镜子、手机屏幕反射阳光，闪烁三次
• 夜晚：用手电筒闪烁三次，或点燃篝火制造烟雾
• 在开阔地摆出"SOS"或"X"形状（用石头、树枝）

💧 第四步：生存要点
【水源】
• 收集露水：清晨用衣物擦拭草叶上的露水，拧到容器里
• 寻找水源：听水声、看植被（茂密处通常有水）
• 紧急时：竹子内部有水，某些藤蔓切断后会滴水
• ⚠️ 不要直接喝生水，尽量煮沸或用衣物过滤

【食物】
• 不要吃不认识的野果、蘑菇（中毒风险极高）
• 可食用的：松针可煮水补充维生素，某些树皮内层可食用
• 节省体力，减少不必要的活动

【保暖】
• 用树枝、树叶搭建简易庇护所，避开风口
• 收集干草、落叶铺在地上隔绝地面寒气
• 多人时靠在一起保暖

⏰ 第五步：等待救援
• 待在原地比乱走更容易被找到
• 选择开阔、显眼的位置等待
• 保持信号源（哨子、反光物）随时可用
• 保存体力，不要过度呼喊

⚠️ 重要提醒：
• 进山前务必告知他人你的行程和返回时间
• 携带哨子、打火机、小刀、充电宝等应急物品
• 手机保持开机，但减少使用以节省电量`,

    fire:`【火灾逃生自救指南】

🚨 发现火灾：黄金30秒
• 立即判断火势大小和烟雾方向
• 小火（垃圾桶、纸篓起火）：用灭火器、湿毛巾、沙子扑灭
• 大火（超过1米、蔓延快速）：立即逃生，不要尝试灭火
• 第一时间拨打119，说清地址、火情、是否有人被困

🏃 逃生路线选择
【楼梯 vs 电梯】
• ⚠️ 绝对不要乘坐电梯（可能断电困人）
• 走楼梯，靠右侧快速下楼
• 如果楼梯被烟火封锁，寻找其他出口或等待救援

【门把手测试法】
• 开门前，用手背触摸门把手和门缝
• 如果烫手，说明门外有大火，不要开门
• 如果不烫，缓慢开门，观察烟雾和火势

💨 防烟雾要点（火灾第一杀手是烟雾）
【低姿逃生】
• 烟雾向上飘，距地面30-60厘米处空气相对清洁
• 弯腰或匍匐前进，用湿毛巾捂住口鼻
• 湿毛巾叠8层可过滤60%烟雾

【湿毛巾制作】
• 用水浸湿毛巾，拧到不滴水状态
• 折叠3-4层捂住口鼻，呼吸要均匀
• 如果没水，用干毛巾、衣物代替也行

🔥 被困室内自救
【封闭房间】
• 关紧门窗，用湿毛巾、湿衣物塞住门缝
• 向门窗泼水降温，延缓火势蔓延
• 在窗边用鲜艳衣物、手电筒发出求救信号

【卫生间避难】
• 卫生间有水源，是较好的临时避难所
• 打开水龙头，用湿毛巾堵住门缝
• 向浴缸、地面放水，降低温度
• 不要躲在浴缸里（可能被困）

【高层逃生】
• 3层以下：可用床单、窗帘打结制成绳索逃生
• 打结方法：每30厘米打一个结，抓结下滑
• ⚠️ 4层以上不要盲目跳楼，等待消防云梯救援

👕 身上着火怎么办
• 不要奔跑（风会助燃）
• 立即"停、躺、滚"：
  - 停下脚步
  - 躺倒在地
  - 双手捂住脸部，左右滚动灭火
• 旁人用厚衣服、毯子覆盖灭火

🏠 不同场景逃生要点
【家庭火灾】
• 厨房起火：先关燃气阀门，再用灭火器
• 电器起火：先断电，再用干粉灭火器（不可用水）
• 油锅起火：盖上锅盖或用湿毛巾覆盖，不可用水

【商场/电影院】
• 进入时先观察安全出口位置
• 听从工作人员指挥，不要盲目跟随人群
• 避开人群拥挤处，防止踩踏

【酒店住宿】
• 入住时查看房间内的逃生路线图
• 记住安全出口和灭火器位置
• 睡觉前将房卡、手机放在床头

⚠️ 逃生禁忌：
• ❌ 不要贪恋财物，生命第一
• ❌ 不要返回火场取东西
• ❌ 不要在浓烟中直立行走
• ❌ 不要盲目跳楼（3层以上）
• ❌ 不要乘坐电梯`,

    earthquake:`【地震自救指南】

⚡ 地震发生：黄金12秒
• 地震预警时间极短，必须立即反应
• 记住口诀："伏地、遮挡、手抓牢"
• 不要惊慌乱跑，大部分伤亡是被掉落物砸伤

🏠 室内自救（不同位置）
【在卧室】
• 立即滚到床边（床旁有三角空间）
• 用枕头、被子保护头部
• 不要站在床底下（可能被压）
• 远离窗户、吊灯、书架、衣柜

【在客厅】
• 躲在坚固的桌子底下
• 双手抓牢桌腿，防止桌子移动
• 远离电视、玻璃茶几、高大家具
• 不要冲向门口（门框并不安全）

【在卫生间】
• 卫生间空间小、管道多，相对安全
• 躲在马桶旁边或浴缸旁
• 远离镜子、玻璃门
• 可用脸盆保护头部

【在厨房】
• 立即关闭燃气阀门（如果来得及）
• 远离橱柜、冰箱、微波炉等重物
• 躲在餐桌或坚固台面下
• 小心玻璃和刀具

【在高层】
• 不要跳楼、不要乘电梯
• 远离窗户和阳台
• 躲在卫生间或小房间（空间小更稳固）
• 晃动停止后再从楼梯撤离

🏢 公共场所自救
【在学校】
• 立即躲到课桌下，双手护头
• 不要拥挤冲向门口
• 听从老师指挥，有序撤离
• 撤离时用书包保护头部

【在商场/影院】
• 躲在坚固的柜台、柱子旁
• 远离货架、吊灯、玻璃幕墙
• 避开人流，防止踩踏
• 听从工作人员引导

【在电梯里】
• 按下所有楼层按钮
• 电梯停下后立即离开
• 如果被困，按紧急呼叫按钮
• 用鞋子敲击电梯门发出信号
• 不要强行扒门（可能坠入井道）

🚗 在车里怎么办
【行驶中】
• 立即减速，靠边停车
• 远离桥梁、隧道、高架、电线杆
• 留在车内，系好安全带
• 用手臂保护头部

【停车后】
• 不要停在建筑物旁、大树下
• 选择开阔地带停车
• 收听广播了解灾情
• 晃动停止后再行驶（注意道路损坏）

🌳 户外自救
【在街上】
• 远离建筑物、玻璃幕墙、广告牌
• 跑到空旷地带
• 用包或手保护头部
• 注意地面裂缝和塌陷

【在山区】
• 远离山体、悬崖，防止滑坡、落石
• 向高处跑，避开河谷（可能有泥石流）
• 如果被困，保存体力等待救援

【在海边】
• 地震后立即向高处转移（可能有海啸）
• 不要在海边观望
• 至少跑到离海岸线1公里、海拔10米以上

🕐 震后行动
【晃动停止后】
• 检查自己和周围人员伤情
• 小心余震，不要立即返回建筑
• 关闭燃气、电源总开关
• 穿上鞋子，防止扎伤

【撤离建筑】
• 走楼梯，不要乘电梯
• 用湿毛巾捂住口鼻（可能有灰尘）
• 带上应急包（水、食物、药品、手电筒）
• 到指定的安全集合点

【被困废墟】
• 保存体力，不要大喊大叫
• 用石头、管道敲击发出信号（三短一长）
• 用手帕、衣物捂住口鼻（防止灰尘）
• 寻找水源，不要喝不明液体
• 相信救援人员会来，保持希望

📦 家庭应急准备
【应急包物品】
• 饮用水（每人每天3升，备3天）
• 压缩饼干、罐头、能量棒
• 手电筒+备用电池
• 急救药品（创可贴、纱布、碘伏、止痛药）
• 哨子（求救用）
• 手套、口罩、湿巾
• 重要文件复印件、现金

⚠️ 地震误区：
• ❌ 躲在门框下（现代建筑门框不承重）
• ❌ 立即往外跑（容易被掉落物砸伤）
• ❌ 跳楼逃生（极其危险）
• ❌ 乘坐电梯（可能断电被困）
• ❌ 躲在床底下（可能被压）`,

    drown:`【溺水自救指南】

🌊 落水瞬间（关键60秒）
• 落水后不要慌乱挣扎（会加速下沉）
• 深吸一口气，放松身体
• 立即采取仰漂姿势（最省力）

🏊 仰漂自救法（最重要技能）
【步骤】
1. 身体后仰，头部后仰露出水面
2. 四肢展开呈"大"字型
3. 肺部充气（像气球一样浮起来）
4. 缓慢呼吸，口鼻露出水面时吸气
5. 身体下沉时，用手向下压水，帮助上浮

【要点】
• 放松是关键，紧张会导致肌肉僵硬下沉
• 不要试图游向岸边（体力消耗大）
• 保持口鼻露出水面呼吸即可
• 等待救援或漂浮到浅水区

🔄 其他漂浮姿势
【水母漂】
• 深吸气后，身体前倾，面部埋入水中
• 双手抱膝，双腿弯曲
• 需要呼吸时，双手向下压水，抬头吸气
• 适合体力不支时使用

【踩水】
• 身体直立，双腿交替踩水（像骑自行车）
• 双手在胸前水平划水
• 保持头部露出水面
• 消耗体力较大，不推荐长时间使用

🆘 如何求救
【有他人在场】
• 大声呼救："救命！我不会游泳！"
• 挥手引起注意
• 不要试图游向救援者（可能拖累对方）

【无人时】
• 保存体力，不要过度呼喊
• 用仰漂姿势等待救援
• 观察周围是否有漂浮物（木板、塑料瓶）

🚫 溺水禁忌
• ❌ 不要拼命挣扎（会快速消耗体力）
• ❌ 不要试图游回岸边（距离可能很远）
• ❌ 不要抱住救援者（会导致两人都溺水）
• ❌ 不要张嘴大喊（会呛水）
• ❌ 不要脱衣服（衣服有浮力）

🏖️ 预防溺水
【游泳安全】
• 只在有救生员的场所游泳
• 不要独自游泳
• 不要酒后游泳
• 不要在不熟悉的水域游泳

【儿童防护】
• 儿童必须有成人陪同
• 学习基本游泳技能
• 不要让孩子单独靠近水域

⚠️ 抽筋自救
【小腿抽筋】
• 仰漂姿势，用手抓住脚趾向身体方向拉
• 另一只手帮助按摩小腿肌肉
• 缓解后缓慢游向岸边

【大腿抽筋】
• 仰漂，弯曲膝盖，用手抱住大腿向胸部拉
• 保持姿势直到肌肉放松

⏰ 冷水溺水特别提示
• 冷水会导致肌肉痉挛，尽快脱离
• 采用仰漂减少热量流失
• 不要脱衣服（湿衣服也能保温）
• 获救后立即更换干衣服`,

    electric:`【触电自救指南】

⚡ 触电瞬间反应（关键5秒）
• 感觉触电时，肌肉会痉挛无法松开电源
• 第一反应：用全身力气向后跳/甩，试图脱离电源
• 不要试图用手去拉电线（会再次触电）

🏠 低压触电（家用220V）
【自救方法】
• 立即用脚踹开电源插座或电器
• 向后倒，利用重力脱离接触
• 如果手被吸住，用另一只手或脚踢开电线
• 脱离后立即远离电源，至少3米

【他人触电】
• ⚠️ 绝对不要徒手拉触电者
• 立即关闭电源总开关（最安全）
• 用干燥木棍、塑料管、橡胶棒挑开电线
• 站在干燥木板、橡胶垫上施救
• 用干衣服包裹手再去拉人

🏭 高压触电（户外电线、变压器）
【发现高压线落地】
• 立即单脚跳或双脚并拢跳离（防止跨步电压）
• 跳离至少10米远
• 不要奔跑（两脚之间电压差更大）
• 通知他人远离，设置警示

【车上触电】
• 如果车辆压到电线，留在车内不要出来
• 打电话求救（119+95598电力抢修）
• 如果必须离开，双脚并拢跳出车外
• 落地后双脚并拢跳离至少10米

🔥 触电后处理
【脱离电源后】
• 立即检查呼吸和心跳
• 无呼吸：立即进行心肺复苏（CPR）
• 有呼吸：侧卧位，保持呼吸道通畅
• 不要随意移动伤者（可能有骨折）

【烧伤处理】
• 触电会有入口和出口两处烧伤
• 用干净纱布或衣物覆盖伤口
• 不要涂抹牙膏、酱油、药膏
• 不要挑破水泡
• 立即拨打120

【休克预防】
• 让伤者平躺，抬高双腿15-30厘米
• 盖上衣物保暖
• 不要给水和食物（可能昏迷呕吐）
• 持续观察呼吸和意识

🛡️ 预防触电
【家庭用电】
• 湿手不要碰电器和开关
• 不用湿布擦拭带电设备
• 发现电线破损立即更换
• 不用铜丝、铁丝代替保险丝
• 电器使用完毕拔掉插头

【户外安全】
• 远离变压器、高压线（至少5米）
• 不在电线下放风筝、钓鱼
• 雷雨天不在大树下避雨
• 发现电线落地，远离并报警

【工地/工厂】
• 必须穿戴绝缘手套、绝缘鞋
• 操作前确认设备已断电
• 使用验电笔确认无电再操作
• 严禁违规操作电气设备

⚠️ 触电误区：
• ❌ 用手去拉触电者
• ❌ 用金属工具挑电线
• ❌ 站在潮湿地面施救
• ❌ 认为低压电不致命（220V足以致死）
• ❌ 触电后没事就不去医院（可能有内伤）`,

    car:`【车祸自救指南】

🚗 碰撞瞬间（黄金0.5秒）
【车辆碰撞前】
• 双手紧握方向盘（3点和9点位置）
• 身体紧贴座椅靠背
• 头部靠紧头枕（防止挥鞭伤）
• 双脚平放地板，不要交叉
• 咬紧牙关，保护下巴

【系安全带的重要性】
• 安全带能将死亡风险降低50%
• 正确系法：肩带过肩、腰带过髋部
• 孕妇腰带系在腹部下方
• ⚠️ 安全气囊必须配合安全带使用

🚪 碰撞后自救
【车辆停止后】
• 立即观察周围环境（是否起火、漏油）
• 如果安全，解开安全带
• 打开车门或车窗逃生
• 帮助周围人员逃生

【车门打不开】
• 车窗破拆：用安全锤敲击车窗四角
• 没有安全锤：用座椅头枕金属杆撬车窗
• 从后备箱逃生：
  - 放倒后排座椅
  - 爬入后备箱
  - 找到后备箱内侧的应急开关（发光标识）
  - 拉动开关打开后备箱

🔥 车辆起火
【起火判断】
• 闻到焦糊味、看到烟雾
• 引擎盖冒烟或起火
• 仪表盘报警灯亮起

【起火逃生】
• 立即停车熄火，拉起手刹
• 迅速解开安全带
• 打开车门逃生（如果打不开就破窗）
• 不要返回车内取物品
• 撤离到距离车辆50米以外

【灭火器使用】
• 引擎盖起火：不要完全打开（氧气助燃）
• 开一条缝，将灭火器喷嘴伸入喷射
• 对准火焰根部喷射
• 火势过大立即撤离，拨打119

💧 车辆落水
【落水初期（1-2分钟）】
• 保持冷静，不要惊慌
• 立即解开安全带
• 打开车门（水压不大时可以打开）
• 如果打不开，立即开窗或破窗
• 让水进入车内（平衡水压后容易开门）

【水中逃生】
• 深吸气，防止呛水
• 打开车门或车窗
• 游向水面
• 不会游泳者抓住漂浮物
• 到达水面后大声呼救

【注意事项】
• 电动车窗遇水可能失灵，立即手动破窗
• 天窗也可以作为逃生通道
• 不要等水淹没车窗再行动（水压太大）
• 逃出后立即远离车辆（可能下沉）

🚑 受伤后处理
【轻伤】
• 不要立即移动（可能有内伤）
• 拨打122（交警）和120（急救）
• 在安全位置等待救援
• 拍照取证（车辆位置、损伤情况）

【重伤】
• 不要移动伤者（可能造成二次伤害）
• 检查呼吸和出血情况
• 大出血：用干净衣物按压止血
• 保持伤者清醒，不要让其睡觉
• 注意保暖，防止休克

【颈椎受伤】
• 不要随意搬动头部
• 用衣物卷成卷固定颈部两侧
• 等待专业医护人员到场

⚠️ 车祸后注意事项
• 在事故车后方50-100米放置警示标志
• 打开双闪灯
• 人员撤离到护栏外或安全地带
• 不要站在车辆后方（防止追尾）
• 记录对方车牌号、驾驶证信息

🛡️ 预防车祸
【驾驶前】
• 系好安全带（包括后排）
• 调整座椅、后视镜
• 检查轮胎、刹车、灯光
• 不要疲劳驾驶、酒后驾驶

【驾驶中】
• 保持安全车距（时速100公里至少100米）
• 不超速、不闯红灯、不逆行
• 雨天减速，避免急刹车
• 注意盲区，变道前看后视镜

【乘车安全】
• 必须系安全带
• 儿童使用安全座椅
• 不要将头手伸出窗外
• 紧急刹车时抓紧扶手

⚠️ 车祸误区：
• ❌ 发生小剐蹭不报警（可能后续纠纷）
• ❌ 肇事逃逸（刑事责任更重）
• ❌ 私了重伤事故（可能隐瞒内伤）
• ❌ 不系安全带（安全气囊单独使用危险）
• ❌ 在高速公路上修车（极其危险）`
};

function show(key) {
    const c = document.getElementById('content');
    const folders = folderConfig[key] || [];
    const customFolders = customData.folders_by_key[key] || [];

    let html = '<div class="content-layout">';
    html += `<div class="content-text">${data[key]}</div>`;

    if (folders.length > 0 || customFolders.length > 0) {
        html += '<div class="folders-panel">';
        // 内置文件夹
        folders.forEach(folder => {
            html += folderBoxHtml(folder, folder.id, false);
        });
        // 该主题下的自定义文件夹
        customFolders.forEach(f => {
            html += folderBoxHtml(f, `custom_${f.id}`, true);
        });
        // 添加按钮
        html += addFolderBoxHtml(`folder:${key}`);
        html += '</div>';
    } else {
        html += `<div class="folders-panel">${addFolderBoxHtml(`folder:${key}`)}</div>`;
    }

    html += '</div>';

    c.innerHTML = html;
    c.style.display = 'block';
}

function openFolder(folderId, element) {
    document.querySelectorAll('.folder-icon-box').forEach(box => {
        box.classList.remove('active');
    });

    element.classList.add('active');

    // 先找内置文件夹
    const builtin = Object.values(folderConfig).flat().find(f => f.id === folderId);

    let title = '';
    let body = '';
    if (builtin) {
        title = `${builtin.icon} ${builtin.label}`;
        body = builtin.content;
    } else {
        // 再找用户自定义文件夹
        const hit = findCustomFolder(folderId.replace(/^custom_/, ''));
        if (hit) {
            const f = hit.folder;
            title = `${f.icon || '📁'} ${f.name}`;
            body = customFolderBody(f);
        } else {
            return;
        }
    }

    let contentArea = document.getElementById('folderContent');
    let modalOverlay = document.getElementById('modalOverlay');

    if (!contentArea) {
        contentArea = document.createElement('div');
        contentArea.id = 'folderContent';
        contentArea.className = 'folder-content-area';
        document.body.appendChild(contentArea);

        modalOverlay = document.createElement('div');
        modalOverlay.id = 'modalOverlay';
        modalOverlay.className = 'modal-overlay';
        modalOverlay.onclick = closeModal;
        document.body.appendChild(modalOverlay);
    }

    contentArea.innerHTML = `
<button class="close-modal" onclick="closeModal()">✕</button>
<h4>${title}</h4>
<div style="line-height:1.8;">
    ${body}
</div>`;

    contentArea.classList.add('active');
    modalOverlay.classList.add('active');
}

function closeModal() {
    const contentArea = document.getElementById('folderContent');
    const modalOverlay = document.getElementById('modalOverlay');

    if (contentArea) {
        contentArea.classList.remove('active');
    }
    if (modalOverlay) {
        modalOverlay.classList.remove('active');
    }

    document.querySelectorAll('.folder-icon-box').forEach(box => {
        box.classList.remove('active');
    });
}

// 深链打开：按文件夹 id 直接弹内容（内置图鉴 或 我的自定义文件夹）
// 供"知识库"页面 ?folder=xxx 使用（不依赖左侧文件夹列表选中态）
function openFolderAny(folderId) {
    const id = String(folderId).replace(/^custom_/, '');

    // 1. 先找内置图鉴（folderContents.js）
    let title = '';
    let body = '';
    const builtin = Object.values(folderConfig || {}).flat().find(f => String(f.id) === id);
    if (builtin) {
        title = `${builtin.icon} ${builtin.label}`;
        body = builtin.content;
    } else {
        // 2. 再找我的自定义文件夹（数据未就绪时稍等重试一次）
        const hit = findCustomFolder(id);
        if (!hit) {
            if (!customDataReady) setTimeout(() => openFolderAny(folderId), 500);
            return;
        }
        const f = hit.folder;
        title = `${f.icon || '📁'} ${f.name}`;
        body = customFolderBody(f);
    }

    // 3. 复用文件夹内容弹窗
    let contentArea = document.getElementById('folderContent');
    let modalOverlay = document.getElementById('modalOverlay');
    if (!contentArea) {
        contentArea = document.createElement('div');
        contentArea.id = 'folderContent';
        contentArea.className = 'folder-content-area';
        document.body.appendChild(contentArea);

        modalOverlay = document.createElement('div');
        modalOverlay.id = 'modalOverlay';
        modalOverlay.className = 'modal-overlay';
        modalOverlay.onclick = closeModal;
        document.body.appendChild(modalOverlay);
    }
    contentArea.innerHTML = `
<button class="close-modal" onclick="closeModal()">✕</button>
<h4>${title}</h4>
<div style="line-height:1.8;">
    ${body}
</div>`;
    contentArea.classList.add('active');
    modalOverlay.classList.add('active');
}

// ============================================
// 主页控件：官方 / 自定义切换、每类折叠（默认展示 4 个）、关键词查询
// ============================================
function switchMainTab(which) {
    // 切 tab 时退出全局搜索态，恢复正常切换
    const searchInput = document.getElementById('cardSearch');
    if (searchInput && searchInput.value) searchInput.value = '';
    const isOfficial = which !== 'custom';
    const oTab = document.getElementById('officialTab');
    const cTab = document.getElementById('customTab');
    const oPanel = document.getElementById('officialPanel');
    const cPanel = document.getElementById('customPanel');
    if (!oTab || !cTab || !oPanel || !cPanel) return;
    oTab.classList.toggle('active', isOfficial);
    cTab.classList.toggle('active', !isOfficial);
    oTab.setAttribute('aria-selected', isOfficial ? 'true' : 'false');
    cTab.setAttribute('aria-selected', isOfficial ? 'false' : 'true');
    oPanel.classList.toggle('active', isOfficial);
    cPanel.classList.toggle('active', !isOfficial);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    applyCardSearch();
}

// 单个卡片网格：超过 limit 个折叠，并显示下拉展开按钮
function applyFold(grid, limit = 4) {
    if (!grid) return;
    const items = Array.from(grid.children).filter(el =>
        el.classList.contains('card-item') ||
        el.classList.contains('custom-folder-card') ||
        el.classList.contains('btn-wrap'));
    let toggle = grid.nextElementSibling;
    if (!toggle || !toggle.classList || !toggle.classList.contains('fold-toggle')) {
        toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'fold-toggle';
        grid.parentNode.insertBefore(toggle, grid.nextSibling);
    }
    const setHidden = () => {
        items.forEach((el, i) => el.classList.toggle('fold-hidden', i >= limit));
    };
    const extra = items.length - limit;
    if (extra > 0) {
        const renderToggle = () => {
            const open = grid.classList.contains('expanded');
            toggle.classList.toggle('open', open);
            toggle.innerHTML = open
                ? '收起 <span class="fold-arrow">▴</span>'
                : `展开更多（${extra}） <span class="fold-arrow">▾</span>`;
        };
        toggle.style.display = '';
        renderToggle();
        toggle.onclick = () => {
            grid.classList.toggle('expanded');
            renderToggle();
        };
        setHidden();
    } else {
        toggle.style.display = 'none';
        grid.classList.remove('expanded');
        items.forEach(el => el.classList.remove('fold-hidden'));
    }
}

function applyFoldAll() {
    document.querySelectorAll('.card-grid').forEach(g => applyFold(g, 4));
}

// 关键词查询：跨「官方 + 自定义」全局搜索，自定义内容排在第一块；
// 搜索时忽略折叠、显示所有匹配项并隐藏无匹配的分区，清空后恢复 tab 切换与折叠
function applyCardSearch() {
    const input = document.getElementById('cardSearch');
    const clear = document.getElementById('cardSearchClear');
    const empty = document.getElementById('searchEmpty');
    if (!input) return;
    const kw = input.value.trim().toLowerCase();
    if (clear) clear.classList.toggle('show', !!kw);

    const oPanel = document.getElementById('officialPanel');
    const cPanel = document.getElementById('customPanel');
    const searching = !!kw;
    document.body.classList.toggle('searching', searching);

    if (searching) {
        // 两个面板同时展示，自定义面板排在最前（第一块）
        if (oPanel) oPanel.classList.add('search-show');
        if (cPanel) cPanel.classList.add('search-show');
        if (oPanel && cPanel && oPanel.parentNode) {
            oPanel.parentNode.insertBefore(cPanel, oPanel);
        }
    } else {
        if (oPanel) oPanel.classList.remove('search-show');
        if (cPanel) cPanel.classList.remove('search-show');
        // 恢复默认 DOM 顺序：官方在前、自定义在后
        if (oPanel && cPanel && oPanel.parentNode && oPanel.nextElementSibling !== cPanel) {
            oPanel.parentNode.insertBefore(oPanel, cPanel);
        }
    }

    let totalVisible = 0;
    document.querySelectorAll('.card-grid').forEach(grid => {
        const cards = Array.from(grid.children).filter(el =>
            el.classList.contains('card-item') ||
            el.classList.contains('custom-folder-card') ||
            el.classList.contains('btn-wrap'));
        const toggle = grid.nextElementSibling;
        if (searching) {
            grid.classList.add('expanded');
            if (toggle && toggle.classList && toggle.classList.contains('fold-toggle')) toggle.style.display = 'none';
            cards.forEach(el => el.classList.toggle('search-hidden', !el.textContent.toLowerCase().includes(kw)));
            // 隐藏没有任何匹配卡片的整个分区（含标题）
            const sec = grid.closest('.card-section');
            if (sec) sec.classList.toggle('search-empty-sec', !cards.some(el => !el.classList.contains('search-hidden')));
        } else {
            cards.forEach(el => el.classList.remove('search-hidden'));
            const sec = grid.closest('.card-section');
            if (sec) sec.classList.remove('search-empty-sec');
        }
        totalVisible += cards.filter(el => !el.classList.contains('search-hidden')).length;
    });

    if (empty) empty.style.display = (searching && !totalVisible) ? 'block' : 'none';
    if (!searching) {
        // 搜索时强制给所有网格加了 expanded，退出搜索需清除，
        // 否则 applyFold 会误认为是用户手动展开而保持全部显示
        document.querySelectorAll('.card-grid').forEach(g => g.classList.remove('expanded'));
        applyFoldAll();
    }
}

function initMainControls() {
    const oTab = document.getElementById('officialTab');
    const cTab = document.getElementById('customTab');
    if (oTab) oTab.addEventListener('click', () => switchMainTab('official'));
    if (cTab) cTab.addEventListener('click', () => switchMainTab('custom'));
    const input = document.getElementById('cardSearch');
    if (input) input.addEventListener('input', applyCardSearch);
    const clear = document.getElementById('cardSearchClear');
    if (clear) clear.addEventListener('click', () => {
        if (input) { input.value = ''; applyCardSearch(); input.focus(); }
    });
    applyFoldAll();
}

// 页面加载：渲染模块列表并加载用户自定义内容
document.addEventListener('DOMContentLoaded', loadCustomData);
