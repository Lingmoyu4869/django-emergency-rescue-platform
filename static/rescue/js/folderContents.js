// ============================================================
// folderContents.js —— 文件夹级资料库 + 页面级"急救手册"（内容单源之一）
// · forest / fire / earthquake / drown / electric / car：
//   主题图鉴，卡片资源的黄色按钮（folderKey+folderId）指向这里
// · guides：页面级长文资料（急救手册），紧急引导主页顶部展示，
//   全站各卡都可复用同一份（如 CPR 与 AED 被多张卡引用）
//
// 【新增内容归位 · 全站单源映射】
//   操作技能/长文手册（如漂浮技巧、山林迷路）→ 本文件 folderConfig.guides
//   识别类图鉴（如植物、动物、工具）        → 本文件 folderConfig.<主题key>
//   可播放的分步引导卡（如蛇咬伤、中暑）     → rescueCards.js RESCUE_CARDS
//   官方内容库单元/场景包目录索引           → official_catalog.js UNITS / PACKS
//   知识库「官方场景包」卡片                → knowledge.js KB_PACKS
//   新增内容后务必跑：python manage.py check_content
//   （自动核对断链、缺失绑定，并提示「新内容」该登记到哪；
//    再跑 python manage.py build_rag_index 同步 AI 问答语料）
// ============================================================
const folderConfig = {
    forest: [
        {
            id: 'plants',
            label: '可食用植物',
            icon: '🌿',
            content: `<h4>🌿 山林可食用植物图鉴</h4>
<img src="/media/bamboo.jpg" alt="竹笋" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<div class="plant-card">
<h5>1. 竹笋 <span class="safe-tag">可食用</span></h5>
<p>📍 分布：竹林、山地阴湿处</p>
<p>✅ 识别：从地下冒出的嫩芽，外层有褐色笋壳</p>
<p>🍳 食用：剥去外壳，煮食或炒食</p>
<p>⚠️ 注意：苦味重的需充分煮沸</p>
</div>

<img src="/media/kiwi.jpg" alt="猕猴桃" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<div class="plant-card">
<h5>2. 野猕猴桃（藤梨） <span class="safe-tag">可食用</span></h5>
<p>📍 分布：山坡、林缘、灌丛中</p>
<p>✅ 识别：藤本植物，果实椭圆形，表皮棕褐色带细毛</p>
<p>🍳 食用：成熟变软后直接剥皮吃</p>
<p>⚠️ 注意：未成熟极酸，不要空腹大量吃</p>
</div>

<img src="/media/crataegus.jpg" alt="野山楂" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<div class="plant-card">
<h5>3. 野山楂 <span class="safe-tag">可食用</span></h5>
<p>📍 分布：向阳山坡、灌木丛</p>
<p>✅ 识别：小乔木，果实红色小球状，表面有斑点，顶端有花萼残留</p>
<p>🍳 食用：成熟后直接吃，酸甜可充饥</p>
<p>⚠️ 注意：籽不能吃，胃酸多者少吃</p>
</div>

<img src="/media/mulberry.jpg" alt="桑葚" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<div class="plant-card">
<h5>4. 桑葚 <span class="safe-tag">可食用</span></h5>
<p>📍 分布：山林边缘、溪旁、旧村落附近</p>
<p>✅ 识别：桑树果穗，成熟紫黑色，成串生长</p>
<p>🍳 食用：直接采摘食用</p>
<p>⚠️ 注意：未成熟红色酸涩，染色正常无毒</p>
</div>

<img src="/media/strawberry.jpg" alt="野草莓" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<div class="plant-card">
<h5>5. 茅莓（树莓/野草莓） <span class="safe-tag">可食用</span></h5>
<p>📍 分布：路边、灌丛、向阳坡</p>
<p>✅ 识别：带刺小灌木，果实红色、聚合小颗粒状，像小草莓</p>
<p>🍳 食用：直接吃，酸甜多汁</p>
<p>⚠️ 注意：无明显毒伪品，很好分辨</p>
</div>

<img src="/media/mustard.jpg" alt="野韭菜" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<div class="plant-card">
<h5>6. 野苋菜 <span class="safe-tag">可食用</span></h5>
<p>📍 分布：林边、荒地、路旁</p>
<p>✅ 识别：茎直立，叶子卵形或菱形，绿色或带紫红色，叶脉明显</p>
<p>🍳 食用：嫩茎叶焯水后煮食</p>
<p>⚠️ 注意：无乳汁、无异味，不要采伞形科植物</p>
</div>

<img src="/media/dandelion.jpg" alt="蒲公英" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<div class="plant-card">
<h5>7. 蒲公英 <span class="safe-tag">可食用</span></h5>
<p>📍 分布：开阔草地、林缘</p>
<p>✅ 识别：基生叶呈锯齿状，开黄色小花，结果有白色绒球</p>
<p>🍳 食用：嫩叶可生吃或煮水</p>
<p>⚠️ 注意：味苦，应急可吃，不要大量</p>
</div>

<img src="/media/plantain.jpg" alt="车前草" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<div class="plant-card">
<h5>8. 车前草 <span class="safe-tag">可食用</span></h5>
<p>📍 分布：路边、溪旁、湿润草地</p>
<p>✅ 识别：叶片贴地生长，宽卵形，叶脉平行明显，花穗直立</p>
<p>🍳 食用：嫩苗焯水后煮食</p>
<p>⚠️ 注意：安全易认，几乎无相似毒草</p>
</div>

<img src="/media/fiddlehead.jpg" alt="蕨菜" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<div class="plant-card">
<h5>9. 蕨菜（龙头菜） <span class="safe-tag">可食用</span></h5>
<p>📍 分布：阴湿山坡、竹林下</p>
<p>✅ 识别：嫩芽卷曲如拳头，表面有细绒毛</p>
<p>🍳 食用：必须多次沸水焯烫后食用</p>
<p>⚠️ 注意：不可生吃，不可长期大量吃</p>
</div>

<img src="/media/prantt.jpg" alt="野葱" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<div class="plant-card">
<h5>10. 野葱（山葱） <span class="safe-tag">可食用</span></h5>
<p>📍 分布：山坡、草丛、林缘</p>
<p>✅ 识别：叶片细长中空，有明显葱蒜味，基部白色</p>
<p>🍳 食用：可生吃、煮食、调味</p>
<p>⚠️ 注意：有强烈葱香才是，无香味的不要吃</p>
</div>

<img src="/media/mulberry_fruit.jpg" alt="构树果" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<div class="plant-card">
<h5>11. 构树果 <span class="safe-tag">可食用</span></h5>
<p>📍 分布：山林、村落附近</p>
<p>✅ 识别：红色聚合果，像杨梅，果肉柔软</p>
<p>🍳 食用：成熟红色可直接吃</p>
<p>⚠️ 注意：易招虫，挑选干净的吃</p>
</div>

<img src="/media/chestnut.jpg" alt="板栗" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<div class="plant-card">
<h5>12. 板栗（野生栗子） <span class="safe-tag">可食用</span></h5>
<p>📍 分布：山地阔叶林</p>
<p>✅ 识别：带刺球苞，成熟开裂露出褐色坚果</p>
<p>🍳 食用：去壳生吃或烤熟</p>
<p>⚠️ 注意：必须确认是板栗，不要误食橡子（苦涩难消化）</p>
</div>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:20px;">
<h5 style="color:#991b1b; margin-bottom:12px;">⚠️ 简易保命辨别口诀（非常重要）</h5>
<p>❌ 有乳汁、有怪味、有泡沫 → 不吃</p>
<p>❌ 长得像芹菜、胡萝卜叶（伞形）→ 极危险，不吃</p>
<p>❌ 颜色鲜艳、不明菌类 → 一律不吃</p>
<p>❌ 苦涩、麻舌、刺喉 → 立即吐掉，不吞咽</p>
<p style="margin-top:12px; font-weight:bold; color:#991b1b;">🚫 不认识、记不清 → 宁可饿肚子也不吃！</p>
</div>`
        },
        {
            id: 'animals',
            label: '危险动物',
            icon: '🐍',
            content: `<h4>🐍 山林危险动物识别</h4>

<div class="animal-card">
<h5>1. 毒蛇（蝮蛇、竹叶青、五步蛇等） <span class="danger-tag">剧毒</span></h5>

<div style="display:flex; gap:12px; margin:12px 0; flex-wrap:wrap;">
    <img src="/media/snake1.jpg" alt="毒蛇1" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/snake2.jpg" alt="毒蛇2" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/snake3.jpg" alt="毒蛇3" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/snake4.jpg" alt="毒蛇4" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
</div>

<p>📍 分布：草丛、石缝、树荫、溪边、落叶堆</p>
<p>✅ 识别：身体细长有花纹，头部多呈三角形，爬行无声，常盘卧不动</p>
<p>🚫 应对：不靠近、不踩踏、不挑逗，穿长裤高帮鞋，打草惊蛇</p>
<p>🆘 危险：咬伤剧痛、肿胀、出血，严重可危及生命</p>
</div>

<div class="animal-card">
<h5>2. 野蜂、胡蜂（马蜂、虎头蜂） <span class="danger-tag">危险</span></h5>
<div style="display:flex; gap:12px; margin:12px 0; flex-wrap:wrap;">
    <img src="/media/bee1.jpg" alt="毒蜂1" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/bee2.jpg" alt="毒蜂2" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/bee3.jpg" alt="毒蜂3" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/bee4.jpg" alt="毒蜂4" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
</div>
<p>📍 分布：树枝、树洞、石缝、屋檐、灌木丛</p>
<p>✅ 识别：黄黑相间，飞行声音大，巢穴多为球状或纸质</p>
<p>🚫 应对：不捅蜂窝，不挥打，被追时原地蹲下或逆风慢走</p>
<p>🆘 危险：蜇伤红肿剧痛，多次蜇伤或过敏可休克致死</p>
</div>

<div class="animal-card">
<h5>3. 蜈蚣 <span class="danger-tag">有毒</span></h5>
<div style="display:flex; gap:12px; margin:12px 0; flex-wrap:wrap;">
    <img src="/media/wugong1.jpg" alt="蜈蚣1" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/wugong2.jpg" alt="蜈蚣2" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/wugong3.jpg" alt="蜈蚣3" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/wugong4.jpg" alt="蜈蚣4" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
</div>
<p>📍 分布：石块下、腐木中、落叶层、潮湿阴暗处</p>
<p>✅ 识别：长条多足，背黑褐或暗红，爬行快，受惊会攻击</p>
<p>🚫 应对：翻石头、搬木头时小心，夜间注意鞋袜</p>
<p>🆘 危险：咬伤剧痛、红肿、灼烧感，少数人出现严重过敏</p>
</div>

<div class="animal-card">
<h5>4. 蝎子 <span class="danger-tag">有毒</span></h5>
<div style="display:flex; gap:12px; margin:12px 0; flex-wrap:wrap;">
    <img src="/media/xiezi1.jpg" alt="蝎子1" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/xiezi2.jpg" alt="蝎子2" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
</div>
<p>📍 分布：干燥石缝、土洞、老墙、枯木下</p>
<p>✅ 识别：身体分节，尾部带弯钩毒刺，昼伏夜出</p>
<p>🚫 应对：不徒手摸石缝、树洞，休息前清理周围</p>
<p>🆘 危险：蜇伤剧烈疼痛、麻木，严重可头晕呕吐</p>
</div>

<div class="animal-card">
<h5>5. 野猪 <span class="danger-tag">危险</span></h5>
<div style="display:flex; gap:12px; margin:12px 0; flex-wrap:wrap;">
    <img src="/media/zhu1.jpg" alt="猪1" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/zhu2.jpg" alt="猪2" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
</div>
<p>📍 分布：阔叶林、灌丛、陡坡、近水源处</p>
<p>✅ 识别：体型粗壮，黑色或棕色，雄性有獠牙，常群体活动</p>
<p>🚫 应对：不靠近、不投喂，遇猪缓慢后退，不奔跑</p>
<p>🆘 危险：冲撞、撕咬、獠牙伤人，护崽时攻击性极强</p>
</div>

<div class="animal-card">
<h5>7. 黄鼠狼、鼬类 <span class="danger-tag">注意</span></h5>
<div style="display:flex; gap:12px; margin:12px 0; flex-wrap:wrap;">
    <img src="/media/huang1.jpg" alt="黄鼠狼1" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/you1.jpg" alt="鼬1" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
</div>
<p>📍 分布：灌丛、石堆、树洞、近人居处</p>
<p>✅ 识别：体型细长，黄棕色，动作敏捷</p>
<p>🚫 应对：不捕捉、不挑逗</p>
<p>🆘 危险：被逼急会咬人，可能携带病菌</p>
</div>

<div class="animal-card">
<h5>8. 蜱虫（草爬子） <span class="danger-tag">有害</span></h5>
<div style="display:flex; gap:12px; margin:12px 0; flex-wrap:wrap;">
    <img src="/media/chong.jpg" alt="虫1" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/chong1.jpg" alt="虫2" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
</div>
<p>📍 分布：高草丛、灌木、树叶、低矮枝条</p>
<p>✅ 识别：米粒至绿豆大小，棕黑色，会吸附皮肤吸血</p>
<p>🚫 应对：穿长袖扎紧裤脚，离开山林后全身检查</p>
<p>🆘 危险：传播森林脑炎、发热伴血小板减少综合征等疾病</p>
</div>

<div class="animal-card">
<h5>9. 蚂蟥（水） <span class="danger-tag">有害</span></h5>
<img src="/media/ma.jpg" alt="蚂蟥" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<p>📍 分布：溪边、水田、潮湿草丛、腐叶下</p>
<p>✅ 识别：软体细长，黑褐或墨绿色，吸附皮肤吸血</p>
<p>🚫 应对：涉水、坐卧前检查，发现后拍打脱落，不硬扯</p>
<p>🆘 危险：伤口易流血不止、感染，极少数传播疾病</p>
</div>

<div class="animal-card">
<h5>10. 毒蜘蛛 <span class="danger-tag">有毒</span></h5>
<div style="display:flex; gap:12px; margin:12px 0; flex-wrap:wrap;">
    <img src="/media/zhizhu1.jpg" alt="蜘蛛1" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/zhizhu2.jpg" alt="蜘蛛2" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/zhizhu3.jpg" alt="蜘蛛3" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/zhizhu4.jpg" alt="蜘蛛4" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
</div>
<p>📍 分布：树洞、石缝、枯叶、低矮灌木丛</p>
<p>✅ 识别：身体多毛，颜色较深，结不规则网</p>
<p>🚫 应对：不伸手进黑暗缝隙，不坐卧枯叶堆</p>
<p>🆘 危险：咬伤局部红肿坏死，部分种类毒性较强</p>
</div>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:20px;">
<h5 style="color:#991b1b; margin-bottom:12px;">⚠️ 山林遇危险动物通用保命原则</h5>
<p>🚫 不挑衅、不靠近、不投喂、不捕捉</p>
<p>🚫 不奔跑、不尖叫，缓慢后退离开</p>
<p>🚫 夜间不单独行动，不赤脚，不徒手摸暗处</p>
<p style="margin-top:12px; font-weight:bold; color:#991b1b;">🆘 受伤、咬伤立即简单处理，尽快求救就医！</p>
</div>`
        }
    ],

    fire: [
        {
            id: 'extinguisher',
            label: '灭火器使用',
            icon: '🧯',
            content: `<h4>🧯 灭火器使用指南</h4>

<p><strong>使用步骤（提、拔、握、压）：</strong></p>
<ul>
<li><strong>提</strong>：提起灭火器，摇晃使粉末松散</li>
<li><strong>拔</strong>：拔掉保险销（金属环）</li>
<li><strong>握</strong>：握住软管顶部喷嘴</li>
<li><strong>压</strong>：对准火源根部压下把手</li>
</ul>

<div style="display:flex; gap:12px; margin:12px 0; flex-wrap:wrap;">
    <img src="/media/huo1.jpg" alt="灭火1" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/huo2.jpg" alt="灭火2" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/huo3.jpg" alt="灭火3" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
    <img src="/media/huo4.jpg" alt="灭火4" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;">
</div>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:20px;">
<h5 style="color:#991b1b; margin-bottom:12px;">⚠️ 灭火器使用注意事项</h5>
<p>1️⃣ <strong>防止盖底弹出伤人</strong>：不要将灭火器的盖与底对着人体，防止盖、底弹出伤人。</p>
<p>2️⃣ <strong>避免与水混用</strong>：不要与水同时喷射在一起，以免影响灭火效果。</p>
<p>3️⃣ <strong>电器火灾先断电</strong>：扑灭电器火灾时，尽量先切断电源，防止人员触电。</p>
<p>4️⃣ <strong>站位与距离</strong>：灭火时，人员应站在上风处，离火源处约2-5米距离。</p>
<p>5️⃣ <strong>防冻伤</strong>：持喷筒的手应握在胶质喷管处，防止冻伤（二氧化碳类灭火器）。</p>
<p>6️⃣ <strong>加强通风</strong>：室内使用后，应加强通风。</p>
</div>

<p style="margin-top:16px; font-weight:bold; color:#991b1b;">🆘 如火势无法控制，立即撤离并拨打119！</p>`
        }
    ],

    drown: [],

    car: [
        {
            id: 'tools',
            label: '逃生工具',
            icon: '🔧',
            content: `<h4>🔧 车辆逃生工具</h4>

<p>💡 提示：在这里添加逃生工具内容...</p>`
        }
    ],

    // ================= 页面级资料 · 急救手册 =================
    // 长文详解，供"紧急引导"主页顶部《急救手册》栏目整页阅读；
    // 需要该技能的卡片（溺水、触电、昏迷、哽住、大出血、骨折等）
    // 通过 folderKey:'guides' + folderId 直接复用同一份内容。
    guides: [
        {
            id: 'cpr_aed',
            label: 'CPR 与 AED 急救指南（🧒 儿童版在文末）',
            icon: '❤️',
            content: `<h4>❤️ 心肺复苏（CPR）与 AED 急救指南（🧒 儿童 / 婴儿版在文末）</h4>

<p><strong>适用场景：</strong>成年人突然倒地，无意识、无正常呼吸（仅有喘息叹息样呼吸），疑似心脏骤停。</p>

<div style="background:#fff7ed; border:2px solid #f97316; border-radius:8px; padding:14px; margin:12px 0;">
    <p style="margin:0; font-weight:bold; color:#c2410c;">⚠️ 正在救的是 <span style="font-size:17px;">儿童 / 婴儿</span>？先别急着照抄成人的 30:2 和 5-6cm 深度！</p>
    <p style="margin:6px 0 0;">儿童 / 婴儿的<strong>按压位置、深度、频率、吹气次数都与成人完全不同</strong>，已单独放在<strong>本页最后「🧒 儿童与婴儿 CPR 要点」</strong>（含对比图）。请务必滚动到最后看完再动手，或边看边做。</p>
</div>

<p><strong>怎么做（成人CAB流程）</strong></p>
<ul>
    <li>1.评估现场环境，做好自我防护：确认现场安全，避免施救者自身受伤；戴好手套、纱布做防护。</li>
    <li>2.判断意识与呼吸（用时≤10秒）：轻拍患者双肩，两边耳边大声呼喊。
        <ul>
            <li>无反应：马上观察胸部，用听、看、感觉判断有没有正常呼吸；</li>
            <li>如果患者脸朝下，小心翻成仰卧平躺，放在坚硬平整地面；</li>
            <li>只有微弱叹息、喘气，等同于无呼吸，立即开始心肺复苏。</li>
        </ul>
    </li>
    <li>3.迅速呼救，安排取AED：大声呼喊找人帮忙：“快来人！拨打120！这里有人晕倒！请把附近AED拿过来！懂急救的过来帮忙！”
        <br/>多人在场：一人打120，一人取AED，一人立刻做胸外按压。
    </li>
</ul>

<p><strong>胸外按压（C）</strong></p>
<ul>
    <li>①按压位置：两乳头连线中点，胸骨下半部。</li>
    <li>②姿势：掌根贴胸，双手十指相扣重叠、手指翘起；胳膊伸直、身体前倾，以髋关节发力垂直向下按压。</li>
    <li>③参数：按压深度5‑6cm；频率100‑120次/分钟；按下去之后，必须让胸廓完全弹回原状；尽量不要中断按压。</li>
</ul>
<img src="/media/xin5.png" alt="胸外按压位置" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<p><strong>开放气道（A，仰头举颏法）</strong></p>
<p>清理口腔，看见口腔内有可见异物就取出；一手压额头，一手抬下巴，使头后仰约90°，下颌角与耳垂连线垂直地面。
    <br/>⚠️怀疑颈椎损伤，尽量避免大幅度仰头。</p>
<img src="/media/xin6.png" alt="胸外按压动作要点" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<p><strong>人工呼吸（B）</strong></p>
<p>捏住鼻子，施救者张大嘴包住伤者口唇，缓慢吹气1秒钟，看到胸廓微微隆起即可；吹完松开鼻子。2次吹气为一组。</p>
<img src="/media/xin8.png" alt="仰头举颏打开气道" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<p><strong>按压与呼吸循环</strong></p>
<p>按压：呼吸 = 30:2。反复循环，做完5组（约2分钟）检查一次伤者呼吸脉搏。</p>
<ul>
    <li>如果伤者恢复自主呼吸意识：摆复原体位（侧躺），密切观察，等待120；</li>
    <li>没有恢复，持续CPR，直到AED到场或者专业急救人员接手。</li>
</ul>
<img src="/media/xin9.png" alt="人工呼吸操作" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<img src="/media/xin11.png" alt="复原体位" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<p><strong>AED自动体外除颤器使用</strong></p>
<p>只要拿到AED，立刻开机，严格跟着语音提示操作。</p>
<ul>
    <li>1.开机，撕开电极片，按照机器图示贴在患者裸露胸部。</li>
    <li>2.AED自动分析心律，所有人不要触碰病人！</li>
    <li>3.如果提示建议除颤：再次确认无人接触患者，按下电击键。</li>
    <li>4.电击完成，立刻继续2分钟心肺复苏；之后AED会再次自动分析，循环操作，直到急救人员到场。</li>
</ul>
<img src="/media/AED2.png" alt="AED使用注意事项" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:20px;">
    <h5 style="color:#991b1b; margin-bottom:12px;">⚠️ 严禁操作</h5>
    <p>❌ <strong>不要在软床、沙发上按压</strong>，胸廓无法回弹，按压无效。</p>
    <p>❌ <strong>吹气不要用力过猛</strong>，避免过度通气，把气吹进胃里。</p>
    <p>❌ <strong>不要随意中断胸外按压</strong>。</p>
    <p>❌ <strong>患者尚有呼吸、有意识，不要做胸外按压</strong>。</p>
    <p>❌ <strong>AED分析、电击时，任何人不要触碰伤员</strong>。</p>
</div>

<p><strong>普通人实操小提示</strong></p>
<ul>
    <li>1.普通人就算不愿意做口对口人工呼吸，可以只做持续胸外按压，也比完全不施救要好。</li>
    <li>2.复原体位是侧躺姿势，用于人已经恢复呼吸意识，但还嗜睡昏迷，防止呕吐物呛入窒息。</li>
    <li>3.只要患者没有苏醒，CPR不要随便停下，交给120医护人员。</li>
</ul>

<div style="background:#fff7ed; border:2px solid #f97316; border-radius:8px; padding:16px; margin-top:20px;">
    <h5 style="color:#c2410c; margin-bottom:12px;">🧒 儿童与婴儿 CPR 要点（成人步骤请勿直接套用！）</h5>
    <p>儿童 / 婴儿的按压位置、深度、频率与成人不同；如果现场有两名施救者，儿童可改按 15:2（按压：吹气）。详细对比与参数见下图：</p>
</div>

<img src="/media/xin12.png" alt="儿童心肺复苏区别"
     style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<img src="/media/xin13.png" alt="婴儿心肺复苏区别"
     style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<img src="/media/xin14.png" alt="按压参数汇总" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<p style="margin-top:16px; font-weight:bold; color:#991b1b;">🆘 发生心脏骤停，立即开展CPR，同时呼叫120与取来AED！</p>`
        },
        {
            id: 'coma',
            label: '昏迷类型分辨（7类比对 · 按卡处理）',
            cardOnly: true,
            icon: '😵',
            content: `<h4>😵 昏迷类型分辨（先分清是哪种，再回卡片处理）</h4>

<p><strong>常见昏迷原因识别（照着症状一条条对）：</strong></p>
<ul>
    <li><strong>1.脑血管（脑出血 / 脑梗死）</strong>
        <br/>速度：几秒～几分钟突然昏迷；脑出血往往更急
        <br/>典型信号：一侧手脚不能动、嘴角歪、眼睛偏向一边；脑出血常伴剧烈头痛、喷射样呕吐
        <br/>病史：大多有高血压、动脉硬化
        <br/>提示：安静坐着 / 干活时突然倒地
    </li>
    <li><strong>2.心脏来源（心梗、恶性心律失常、心脏骤停）</strong>
        <br/>速度：瞬间倒地，一秒就昏，几乎没有前兆
        <br/>典型信号：倒地后呼吸异常（喘息、很快停止呼吸），面色苍白发紫；可能之前说胸闷心慌，也可以完全没有胸痛
        <br/>病史：心脏病、高血压
        <br/>提示：发病后很快脉搏摸不到，需要立刻 CPR+AED
    </li>
    <li><strong>3.低血糖昏迷</strong>
        <br/>速度：数分钟发展，先有前兆再昏迷
        <br/>典型信号：昏迷前出冷汗、手抖、心慌、浑身发软；皮肤湿冷出汗
        <br/>病史：糖尿病，打胰岛素 / 吃降糖药、没吃饭
        <br/>❗已经昏迷严禁喂糖水，会呛死
    </li>
    <li><strong>4.一氧化碳中毒</strong>
        <br/>速度：慢慢加重到昏迷，也可突发
        <br/>典型信号：同一空间多人头晕昏迷；口唇可呈樱桃红色；房间内有炭火、燃气热水器
        <br/>病史：无基础病也会中招
        <br/>提示：冬天密闭房间高发
    </li>
    <li><strong>5.癫痫昏迷（发作后昏睡）</strong>
        <br/>速度：先抽搐，抽搐结束后昏迷嗜睡
        <br/>典型信号：发病时有全身抽搐、双眼上翻、口吐白沫、咬舌头；抽搐完躺那唤不醒，过数分钟到半小时慢慢醒
        <br/>病史：有癫痫史
    </li>
    <li><strong>6.颅脑外伤颅内出血</strong>
        <br/>速度：撞头后，有的当时清醒，过十几分钟～几小时慢慢变昏迷（非常凶险）
        <br/>典型信号：头部有伤口、肿包；呕吐；人越来越嗜睡叫不醒
        <br/>提示：摔过、撞过头，哪怕当时没事也要警惕
    </li>
    <li><strong>7.酒精 / 药物中毒</strong>
        <br/>速度：逐渐昏睡转为昏迷
        <br/>典型信号：身上浓烈酒味；身边有空药瓶；呼吸有酒味，呼吸浅慢
        <br/>风险：呕吐极易窒息，一定要侧躺
    </li>
</ul>

<div style="background:#fffbeb; border:2px solid #d97706; border-radius:8px; padding:16px; margin-top:16px;">
    <h5 style="color:#92400e; margin-bottom:8px;">ℹ️ 使用说明（这里只分辨类型，不做急救展开）</h5>
    <p>上面这份对照表只用于<b>分辨昏迷最可能是哪种</b>。确定类型后，请<b>返回昏迷卡片</b>，按卡片里一步步的引导施救，不要把这里当作急救步骤照做，避免和卡片内容看混。</p>
    <p>实在拿不准：优先按卡片里「💔 瞬间倒地、没呼吸」处理，同时立即拨打 120。</p>
</div>`
        },
        {
            id: 'heimlich',
            label: '海姆立克急救法',
            icon: '🆘',
            content: `<h4>🆘 海姆立克气道异物梗阻急救指南</h4>

<p><strong>先判断梗阻程度，切勿直接上手施救！</strong></p>
<table>
    <tbody>
    <tr>
        <td>情况分类</td>
        <td>患者表现</td>
        <td>正确应对</td>
    </tr>
    <tr>
        <td>轻度梗阻</td>
        <td>能说话、能用力咳嗽，仅面色发红。</td>
        <td>不要干预！鼓励患者持续用力咳嗽，这是最有效的自然清除方式。密切观察即可。</td>
    </tr>
    <tr>
        <td>重度梗阻</td>
        <td>无法说话、无法咳嗽、无法呼吸，双手不自主抓住喉咙（“窒息征象”），面色口唇迅速青紫。</td>
        <td>立即启动“背5腹5”急救循环！同时让人拨打120。</td>
    </tr>
    </tbody>
</table>

<p><strong>一、适用于1岁以上儿童及成人（口诀：5背5腹，交替循环）</strong></p>
<p>步骤一：5次背部拍击：患者两腿打开，与肩同宽，身体前倾，用手掌根部大力拍击肩胛骨连线中点处5次，观察异物是否排出。</p>
<img src="/media/hai1.png" alt="1岁以上拍背急救" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<p>步骤二：5次腹部冲击（海姆立克法）：</p>
<p>若拍背无效，立即转换：使用“剪刀石头布”口诀进行定位。</p>
<ul>
    <li>剪刀：两指并拢，找到肚脐上方约两横指处；</li>
    <li>石头：握拳，拳眼对准该点；</li>
    <li>布：另一手包住拳头。</li>
</ul>
<p>冲击：施救者双脚前后分开，站稳。双臂环抱患者腰部，快速向内、向上冲击5次，发力方向与水平线呈45度角。</p>
<p>循环：重复“5次拍背 → 5次冲击”，直至异物排出或患者失去反应。</p>
<img src="/media/hai2.png" alt="1岁以上腹部冲击急救"
     style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<p>力度控制：给1‑8岁儿童施救时，手部力量宜控制在3‑5公斤（约相当于稳稳压下一根香蕉的力），避免损伤。</p>

<p><strong>二、适用于1岁以下婴儿（严禁腹部冲击！）</strong></p>
<p>婴儿腹壁薄弱、脏器娇嫩，必须采用“背部拍击5次+胸部冲击5次”循环。</p>
<p>步骤一：5次背部拍击：将婴儿面朝下放置于您的前臂上，用大腿支撑。保持婴儿头低脚高，用手稳固托住其下巴和头部。用另一只手的手掌根部，在婴儿两肩胛骨连线中点处，快速拍击5次。</p>
<p>步骤二：5次胸部冲击：将婴儿翻转成仰卧位，平放在您的大腿或坚固平面上。用两根手指（食指与中指）或单手掌根，按压婴儿胸骨下半段（两乳头连线中点下方）。快速向下按压5次，深度约为胸部前后径的1/3，按压后手指/手掌不离开。</p>
<img src="/media/hai3.png" alt="1岁以下婴儿急救" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<p><strong>三、适用于孕妇或肥胖者</strong></p>
<p>为避免压迫子宫或因腹部脂肪过厚影响效果，禁用腹部冲击，改为“胸部中央冲击”：施救者站于患者身后，双臂从其腋下环抱至胸前。一手握拳，拳眼置于患者胸骨下半部分（避开剑突）。另一手包住拳头，快速向内、向后冲击5次。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:20px;">
    <h5 style="color:#991b1b; margin-bottom:12px;">⚠️ 异物排出后处理要点</h5>
    <p>1️⃣ <strong>密切观察</strong>：让患者休息，并至少观察15分钟，警惕残留异物或黏膜损伤。</p>
    <p>2️⃣ <strong>及时就医</strong>：即使感觉良好，也建议就医检查，排除内脏损伤等潜在风险。</p>
    <p>3️⃣ <strong>处理呕吐</strong>：若患者呕吐，立即将其头部转向一侧，防止呕吐物反流引起二次窒息。</p>
</div>

<p style="margin-top:16px; font-weight:bold; color:#991b1b;">🆘
    急救同时安排他人拨打120，若患者失去反应立刻开始心肺复苏！</p>`
        },
        {
            id: 'bleeding',
            label: '伤口止血与绷带包扎',
            icon: '🩹',
            content: `<h4>🩹 伤口止血与绷带包扎急救指南</h4>

<p><strong>适用场景：</strong>体表开放性伤口出血；肢体、关节、指端/残端出血损伤；上肢骨折、关节损伤需要悬吊固定。</p>

<p><strong>一、直接加压止血操作</strong></p>
<ul>
    <li>1. 做好防护：佩戴医用手套；无手套时，选用干净纱布、毛巾、洁净衣物替代，覆盖伤口表面。</li>
    <li>2. 手掌持续用力按压伤口5‑15分钟，不要频繁掀开纱布查看出血，避免破坏已经形成的血凝块。</li>
    <li>3. 出血明显减缓后，根据受伤部位选择对应包扎方式。</li>
    <li>4. 四肢喷射性大出血：可在伤口近心端使用止血带，务必标记绑扎准确时间，立刻送医。</li>
    <li>5. 现场没有专用绷带，可用干净领带、围巾、布条做临时替代品。</li>
</ul>

<p><strong>包扎松紧判断标准：</strong>伤口不再渗血；肢体远端手指、脚趾不发紫、不麻木，能够触及脉搏；包扎后如果手脚发凉、发紫、麻木，需立刻松解绷带重新调整。
</p>

<p><strong>二、各类绷带包扎方法</strong></p>
<p><strong>1.环形包扎</strong></p>
<p>适用：肢体粗细均匀部位，包扎起始、末端固定。</p>
<ul>
    <li>敷料覆盖伤口并固定，绷带斜放于敷料处，环绕一圈；第二圈将斜出一角压入环圈内；重复加压环绕，最后固定绷带末端。</li>
</ul>

<p><strong>2.螺旋包扎</strong></p>
<p>适用：伤口较大、较长且粗细均等的肢体（上臂、大腿等）。</p>
<ul>
    <li>伤口远心端先环形包扎固定起始端；每一圈绷带压住上一圈绷带的 1/2~1/3；完成后在伤肢外侧固定绷带末端。</li>
</ul>
<img src="/media/baozha2.jpg" alt="环形包扎与螺旋包扎"
     style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<p><strong>3.“8”字包扎</strong></p>
<p>适用：手掌、手背、足背、踝部等关节位置。</p>
<ul>
    <li>1.敷料覆盖伤口固定；</li>
    <li>2.绷带在腕部环行两圈；</li>
    <li>3.第三圈斜行经手背至手指，在手指处环行一圈；</li>
    <li>4.斜向返回腕关节，经手、腕做 “8” 字形反复缠绕；</li>
    <li>5.包扎完成，于腕关节处固定绷带末端。</li>
</ul>
<p>足背部操作方法同手背。</p>
<img src="/media/baozha1.jpeg" alt="8字包扎" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<p><strong>4.回返包扎</strong></p>
<p>适用：指端、头部、截肢残端这类没有尖端的部位，实现完整全覆盖保护。</p>
<ul>
    <li>1.使用无菌 / 干净敷料完全覆盖伤口，稳固固定敷料；</li>
    <li>2.先做环形包扎环绕 2 圈，固定敷料作为包扎基底；</li>
    <li>3.右手将绷带向上反折，和环形包扎呈垂直角度；先盖住残端正中，再交替向左右两侧来回折返；左手按住绷带折返位置，每一圈覆盖上一圈的
        1/2‑1/3；
    </li>
    <li>4.全部创面覆盖完毕后，再次环形缠绕 2 圈收尾固定，保证敷料完全被绷带遮盖。</li>
</ul>
<img src="/media/baozha4.jpg" alt="回返包扎" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<p><strong>三、三角巾悬臂带（上肢悬吊固定）</strong></p>
<p><strong>大悬臂带</strong></p>
<p>适用：前臂、肘关节损伤。</p>
<ul>
    <li>1.将三角巾一个底角放在健康一侧肩部，顶角对准受伤一侧肘关节；</li>
    <li>2.伤肢放在三角巾中部，肢体末端适当抬高；</li>
    <li>3.另一底角向上翻折托住伤肢，两个底角绕到颈后侧方打结，结下垫衬垫；</li>
    <li>4.顶角拉紧拧转，塞入肘关节后方；三角巾需要超过掌指关节，露出小指末端，方便观察末梢血液循环。</li>
</ul>

<p><strong>小悬臂带</strong></p>
<p>适用：上臂骨折、上臂及肩关节损伤。</p>
<ul>
    <li>1.使用约 10cm 宽条带承托手腕、手掌；</li>
    <li>2.条带两端绕过颈部，于颈后侧方打结固定。</li>
</ul>
<img src="/media/baozha3.jpg" alt="三角巾悬臂带" style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<p>包扎目的：保护伤口、防止污染、减少出血、减轻疼痛，固定受伤肢体，便于伤员转运。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:20px;">
    <h5 style="color:#991b1b; margin-bottom:12px;">⚠️ 严禁操作</h5>
    <p>❌ <strong>禁止泥土、香灰、牙膏等涂抹伤口</strong>，极易造成严重感染。</p>
    <p>❌ <strong>伤口存在刺入异物，禁止自行拔出</strong>，防止引发二次大出血。</p>
    <p>❌ <strong>包扎不可过紧</strong>，避免完全阻断肢体血液循环，造成组织坏死。</p>
    <p>❌ <strong>悬吊包扎不可完全包裹手指脚趾</strong>，要留出末端，方便随时观察血运。</p>
</div>

<p style="margin-top:16px; font-weight:bold; color:#991b1b;">🆘
    大出血、骨折、异物刺入伤口等情况，完成现场急救后尽快送医！</p>`
        },
        {
            id: 'fracture',
            label: '骨折临时固定',
            icon: '🦴',
            content: `<h4>🦴 骨折临时固定急救指南</h4>

<p><strong>适用场景：</strong>摔伤、撞击后怀疑四肢骨折；受伤部位肿胀变形、剧烈疼痛、肢体无法正常活动。
    <br/>提示：只要摔伤后疼得厉害、不敢用力，哪怕外表看不出变形，也按疑似骨折处理。</p>

<p><strong>操作步骤</strong></p>
<ul>
    <li>1. 尽量不要挪动受伤肢体，只有现场有危险（如火、车流）时，才做必要转移；安抚伤者，不要让伤者尝试站立、走动。
        <br/><strong>⚠️ 如果怀疑脖子、后背脊柱受伤，严禁搬动、搀扶，原地等待 120。</strong></li>
    <li>2.
        就地找硬质固定物：硬夹板、硬纸板、书本、树枝、雨伞都可以；长度一定要盖住骨折位置的上下两个关节，防止关节晃动带动断骨移位。
    </li>
    <li>3. 夹板和皮肤之间垫毛巾、衣物软垫，不能硬夹板直接贴皮肤，防止压伤磨破皮肤。</li>
    <li>4.
        用布条、围巾、绷带分段轻柔捆绑夹板；松紧标准：绑好后手指能轻松伸进绑带下面；务必露出手指、脚趾，随时观察颜色、温度，判断血液循环是否正常。
    </li>
</ul>

<p><strong>特殊简易固定：</strong></p>
<ul>
    <li>✅上肢骨折：固定完成后，用三角巾 / 围巾把手臂悬吊在胸前。</li>
    <li>✅下肢没有夹板：把伤腿和健康好腿并拢，两腿缝隙垫上衣物软垫，直接把两条腿绑在一起做临时健肢固定，打结打在健康腿一侧，方便解开。</li>
    <li>✅如果伤口破皮出血：先止血包扎，再做骨折固定；立刻拨打 120 等待送医。</li>
</ul>

<img src="/media/guzhe1.jpg" alt="各类肢体夹板固定示意图"
     style="flex:1; min-width:180px; max-width:400px; border-radius:8px;"/>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:20px;">
    <h5 style="color:#991b1b; margin-bottom:12px;">⚠️ 严禁操作</h5>
    <p>❌ <strong>不要强行掰回变形骨头</strong>；骨头外露，严禁把骨头塞回伤口内，会引发严重感染。</p>
    <p>❌ <strong>没有完成固定就搬运、拖拽伤员</strong>，断骨可能划伤血管神经。</p>
    <p>❌ <strong>捆绑过紧压迫血管</strong>；如果手脚发紫、发凉、麻木，立刻松开重新调整松紧。</p>
    <p>❌ <strong>不要揉搓、热敷骨折肿胀部位</strong>，会加重内部出血肿胀。</p>
</div>

<p><strong>小提示（普通人快速判断）</strong></p>
<p>固定之后观察手指 / 脚趾： ✅正常：红润、温暖、有知觉； ❌危险：发白、发紫、冰凉、麻木，马上松绑重新固定。</p>

<p style="margin-top:16px; font-weight:bold; color:#991b1b;">🆘 高度怀疑骨折，做好临时固定后及时拨打120送医！</p>`
        },
        {
            id: 'stroke_fast',
            label: '脑卒中 FAST 识别急救',
            cardOnly: true,
            icon: '🧠',
            content: `<h4>🧠 脑卒中FAST识别与急救指南</h4>

<p><strong>FAST快速识别脑卒中</strong></p>
<ul>
    <li><strong>F(Face 面部下垂)</strong>：观察患者一侧面部是否麻木、口角歪斜。让患者做“微笑”动作，判断两侧面部表情是否不对称。
    </li>
    <li><strong>A(Arm 肢体无力)</strong>：让患者双臂平举，观察一侧手臂是否无法抬起或无力下垂。</li>
    <li><strong>S(Speech 言语障碍)</strong>：询问患者简单问题，观察是否说话含糊不清、无法理解语言或答非所问。</li>
    <li><strong>T(Time 立即就医)</strong>：出现上述任意症状，立即拨打120，同时记录症状出现时间，为医生治疗提供关键依据。</li>
</ul>
<p>补充：部分患者存在不典型症状，如突发视力模糊、平衡障碍、剧烈头痛，出现可疑表现也需按脑卒中处理。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:20px;">
    <h5 style="color:#991b1b; margin-bottom:12px;">⚠️ 现场急救‑避开三大致命误区</h5>
    <p>❌ <strong>错误1</strong>：摇晃患者或强行喂水、喂药</p>
    <p>❌ <strong>错误2</strong>：等待症状自行缓解</p>
    <p>❌ <strong>错误3</strong>：自驾送医，不呼叫120</p>
</div>

<p><strong>✅ 现场正确操作</strong></p>
<ul>
    <li>保持冷静，让患者平卧；意识清醒可抬高头部15°‑30°，意识不清则头偏向一侧；解开领口领带，保证呼吸通畅。</li>
    <li>患者昏迷时，及时清除口中异物，防止舌后坠堵塞气道。</li>
    <li>记录关键信息：症状发作时间、具体表现、既往病史、正在服用的药物，交给急救人员。</li>
    <li>除非处在马路等危险环境，否则不要随意搬动患者，原地等待急救人员。</li>
</ul>

<p><strong>送医途中注意事项</strong></p>
<ul>
    <li>优先选择具备<strong>卒中中心</strong>资质的医院，缩短救治时间。</li>
    <li>途中观察患者意识、呼吸、面色；发生抽搐用软物垫头保护，不要强行按压肢体。</li>
    <li>尽快完成头颅CT检查；溶栓治疗每提前15分钟，患者良好预后率提高6%。</li>
</ul>

<p><strong>黄金时间外的处理</strong></p>
<p>发病超过4.5小时，但处于6‑24小时内，部分患者经影像学评估后，仍可以接受血管内取栓治疗，切勿放弃就医。</p>

<p style="margin-top:16px; font-weight:bold; color:#991b1b;">🆘 只要怀疑脑卒中，立刻拨打120，争分夺秒抢占救治时机！</p>`
        },
        {
            id: 'pregnant_notice',
            label: '孕妇急救 · 通用禁制与要点',
            cardOnly: true,
            icon: '⚠️',
            content: `<h4>⚠️ 孕妇急救 · 通用禁制与要点</h4>

<p><strong>拨打 120 时优先说清楚这几项：</strong>是否怀孕、大概孕周、现在出现什么情况、准确地址、孕妇目前能不能正常说话。接线员会给电话实时指导，优先听接线员指令。</p>

<p><strong>不要随便给孕妇喂药、偏方、补品。</strong>如果孕妇意识清醒，只有医生或者急救人员允许才可以喝水。</p>

<p><strong>尽量减少不必要的搬动。</strong>孕妇本身重心特殊，盲目搬动、拖拽，有可能加重出血、破水、腹痛。</p>

<p><strong>陪同人员尽量稳定孕妇情绪。</strong>紧张、恐慌会加重不适。</p>

<p><strong>如果孕妇同时合并中暑、摔伤、外伤，</strong>优先以当前选择的急症流程为主，同步告知急救人员还有别的受伤情况。</p>

<p><strong>区分一个容易混淆点：漏尿和破水。</strong>尿液一般可以自主憋住；破水是不受控制一阵一阵流出，自己控制不住。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:16px;">
    <h5 style="color:#991b1b; margin-bottom:12px;">🚫 通用禁制（任何情况都不要做）</h5>
    <p>❌ <strong>不要冲洗私处、不要自行上药、不要塞东西止血。</strong></p>
    <p>❌ <strong>不要揉腹部、按压肚子、催促用力。</strong></p>
    <p>❌ <strong>不要掐人中、不要摇晃身体、昏迷状态喂水喂食物。</strong></p>
    <p>❌ <strong>不要自行剪断脐带、不要硬拽宝宝、不要倒提宝宝拍打脚底。</strong></p>
</div>

<p style="margin-top:16px; font-weight:bold; color:#991b1b;">🆘 只要拿不准，一律打 120，听接线员指令，绝不自行判断。</p>`
        },
        {
            id: 'side_lie',
            label: '孕妇侧卧安全姿势',
            cardOnly: true,
            icon: '🛏️',
            content: `<h4>🛏️ 孕妇侧卧安全姿势（辅助知识点）</h4>

<p>孕妇侧卧，<strong>优先往左侧躺</strong>。左侧卧可以减轻子宫压迫大血管，帮助供血。如果她左侧不舒服，右侧卧也可以，以她舒服为准。平躺时如果觉得胸闷头晕，立刻换成侧卧。</p>

<img src="/media/cewo.png" alt="孕妇左侧卧安全姿势" style="display:block; max-width:420px; width:100%; border-radius:8px; margin:14px 0;"/>

<div style="background:#fff7ed; border:2px solid #f97316; border-radius:8px; padding:14px; margin:12px 0;">
    <p style="margin:0; color:#c2410c;"><strong>要点：</strong>①垫高臀部用薄枕头或叠好的衣服即可；②左侧不舒服就换右侧，别强求；③昏迷者侧卧是为了防呕吐呛气管，不是为了让胎儿舒服。</p>
</div>`
        },
        {
            id: 'nosebleed',
            label: '鼻出血（流鼻血）处理',
            icon: '👃',
            content: `<h4>👃 鼻出血（流鼻血）处理</h4>

<p><strong>大多数鼻出血来自鼻腔前部，正确压迫多可止住。</strong>保持冷静，坐下并让身体略微前倾。</p>
<ul>
    <li>用手指捏住两侧鼻翼（鼻子下方软的部分），持续按压 <strong>10~15 分钟</strong>，中途不要松手反复查看。</li>
    <li>用嘴呼吸，嘴里有血就吐出来，不要吞咽（避免刺激胃部引起呕吐，也便于判断出血量）。</li>
    <li>可用冷毛巾或冰袋隔着布敷在鼻梁、前额处，帮助血管收缩。</li>
    <li>止血后 24 小时内避免抠鼻、用力擤鼻、剧烈运动和热水澡。</li>
</ul>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:16px;">
    <h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 不要这样做</h5>
    <p>❌ <strong>不要仰头</strong>（血会流入咽部，可能呛咳或吞入胃里）。</p>
    <p>❌ <strong>不要把纸巾、棉球反复塞进鼻腔乱捅</strong>，也不要平躺。</p>
    <p>❌ <strong>不要用“举手”“拍后颈”等偏方代替持续压迫。</strong></p>
</div>

<p><strong>出现以下情况请立即拨打 120 或尽快就医：</strong>按压超过 20 分钟仍止不住；出血量很大或伴头晕、心慌、面色苍白；鼻子受外伤后变形、流血不止；正在服用抗凝药（如华法林、阿司匹林等）；患者是儿童且反复出血、或出现呼吸困难。</p>

<p style="color:#64748b; font-size:13px;">⚠️ 本内容仅作急救知识参考，不替代医生诊断；反复鼻出血建议到耳鼻喉科查明原因。</p>`
        },
        {
            id: 'seizure',
            label: '癫痫 / 抽搐发作急救',
            icon: '🧠',
            content: `<h4>🧠 癫痫 / 抽搐发作急救</h4>

<p><strong>核心原则：保护患者不受伤，保持气道通畅，等待抽搐自行停止。</strong></p>
<ul>
    <li>移开患者身边硬物、尖锐物、桌角，在头下垫软衣物或枕头，防止磕碰。</li>
    <li>解开衣领、领带、腰带，保持周围通风，让围观人群散开。</li>
    <li><strong>记录发作开始时间</strong>，观察抽搐表现（哪侧肢体、有无意识、持续时间），供医生判断。</li>
    <li>抽搐停止后，若患者没有反应但有呼吸，将其摆成<strong>侧卧复原体位</strong>，头偏向一侧，防止呕吐物堵塞气道。</li>
    <li>不要离开患者，直到他完全清醒，或急救人员到场。</li>
</ul>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:16px;">
    <h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 千万不要做</h5>
    <p>❌ <strong>不要往嘴里塞任何东西</strong>（手指、勺子、毛巾、药片都不行），患者不会咬断舌头，强行塞物反而会堵住气道或造成牙齿损伤。</p>
    <p>❌ <strong>不要强行按压、按住抽搐的肢体</strong>，以免造成骨折或关节损伤。</p>
    <p>❌ <strong>不要掐人中、喂水、喂药、喷冷水</strong>。</p>
    <p>❌ 抽搐期间不要强行移动患者，除非现场有火灾、车辆等直接危险。</p>
</div>

<p><strong>出现以下情况立即拨打 120：</strong>抽搐持续超过 5 分钟；短时间内连续发作、发作间期意识没有恢复；第一次发作；患者是孕妇、儿童、老人或糖尿病患者；发作时受伤、掉入水中；出现呼吸困难、嘴唇发紫；发作停止后长时间叫不醒。</p>

<p style="color:#64748b; font-size:13px;">⚠️ 本内容仅作急救知识参考；已确诊癫痫患者的长期用药调整必须由医生决定。</p>`
        },
        {
            id: 'anaphylaxis',
            label: '严重过敏反应（过敏性休克）',
            icon: '🚨',
            content: `<h4>🚨 严重过敏反应（过敏性休克）</h4>

<p><strong>识别要点：</strong>接触食物、药物、蜂蜇、乳胶等过敏原后，短时间内出现以下<strong>任意一项</strong>，就要高度警惕严重过敏反应：</p>
<ul>
    <li>呼吸困难、喘不上气、喉咙发紧、声音嘶哑；</li>
    <li>嘴唇、舌头、面部或喉咙肿胀；</li>
    <li>全身大风团、皮肤潮红瘙痒，伴头晕、心慌、出冷汗；</li>
    <li>恶心、呕吐、腹痛、腹泻；</li>
    <li>头晕站立不稳、面色苍白、意识模糊甚至昏迷。</li>
</ul>

<p><strong>现场怎么做：</strong></p>
<ul>
    <li><strong>立即拨打 120</strong>，明确说“疑似严重过敏反应/过敏性休克”，报清地址和诱因。</li>
    <li>立刻停止接触可疑过敏原（如停止进食可疑食物、离开蜂群）。</li>
    <li>如患者随身带有<strong>肾上腺素自动注射笔</strong>且你受过使用指导，立即按说明大腿外侧肌注，并告知 120。</li>
    <li>让患者<strong>平躺并抬高双腿</strong>（呼吸困难时可半坐位，呕吐时侧卧），不要让他站立或走动。</li>
    <li>保持气道通畅，松开衣领；观察呼吸，若没有呼吸立即开始心肺复苏并取 AED。</li>
</ul>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:16px;">
    <h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 不要这样做</h5>
    <p>❌ 不要喂水、喂饭、喂口服抗过敏药（起效太慢，且可能呛入气道）。</p>
    <p>❌ 不要让患者自己走去医院或站立等候。</p>
    <p>❌ 不要用“憋气测试”“扎手指”等偏方。</p>
</div>

<p><strong>即使症状暂时缓解，也建议尽快就医观察：</strong>严重过敏反应可能在一段时间后再次加重（双相反应），不要自行回家。</p>

<p style="color:#64748b; font-size:13px;">⚠️ 本内容仅作急救知识参考；肾上腺素的使用请遵循当地急救规范与医嘱/说明。</p>`
        },
        {
            id: 'poisoning',
            label: '误服 / 中毒急救',
            icon: '☠️',
            content: `<h4>☠️ 误服 / 中毒急救</h4>

<p><strong>先保证自己安全，再判断接触途径。</strong>不要盲目催吐，很多情况下催吐会造成二次伤害。</p>
<ul>
    <li><strong>立即拨打 120</strong>（或联系当地急救/中毒咨询渠道），说清：误服了什么、大约多少、什么时候、患者现在意识如何。</li>
    <li>保留<strong>药瓶、包装、说明书、呕吐物或可疑食物</strong>，拍照或带去医院给医生看。</li>
    <li><strong>吸入气体/烟雾</strong>：立即撤离到空气新鲜处，开窗通风（如怀疑燃气泄漏，不要开关电器、不要用明火）。</li>
    <li><strong>皮肤或眼睛接触</strong>：脱去污染衣物，用大量流动清水冲洗至少 15 分钟；眼睛被化学物溅入时翻开眼睑持续冲洗，尽快就医。</li>
    <li>患者意识不清但还有呼吸时，让其<strong>侧卧</strong>，防止呕吐物呛入气道，并密切观察呼吸。</li>
</ul>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:16px;">
    <h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些情况不要催吐</h5>
    <p>❌ 吞下<strong>强酸、强碱、清洁剂、消毒液、汽油/煤油</strong>等腐蚀性或石油类物质；</p>
    <p>❌ 患者<strong>意识不清、抽搐、不能站立</strong>；</p>
    <p>❌ 吞下尖锐异物或大量药片；</p>
    <p>❌ 不要用手指抠喉咙、不要强行灌水/灌牛奶/喂药，除非 120 接线员明确指导。</p>
</div>

<p><strong>怀疑食物中毒：</strong>保留剩余食物样本，让患者休息；意识清醒且能吞咽时可少量多次补充淡盐水或口服补液盐；若多人同时出现呕吐腹泻、发热、血便或脱水明显，尽快就医并报告 120/疾控部门。</p>

<p><strong>立即拨打 120 的情况：</strong>意识不清、抽搐、呼吸困难、大量呕吐、面色青紫、儿童/老人/孕妇中毒，或不清楚误服了什么、剂量多少。</p>

<p style="color:#64748b; font-size:13px;">⚠️ 本内容仅作急救知识参考；具体解毒/洗胃等处理必须由医疗机构决定。</p>`
        },
        {
            id: 'chest_pain',
            label: '胸痛 / 疑似心梗急救',
            icon: '❤️‍🩹',
            content: `<h4>❤️‍🩹 胸痛 / 疑似心梗急救</h4>

<p><strong>警惕信号：</strong>胸部压榨感、紧缩感或沉重感，持续超过 15 分钟不缓解；可放射到左肩、手臂、下颌、背部或上腹部；常伴出冷汗、恶心、气短、头晕、濒死感。老年人、女性和糖尿病患者症状可能不典型（只表现为气短、乏力、上腹不适）。</p>
<ul>
    <li><strong>立即停止一切活动</strong>，让患者就地坐下或半卧休息，不要上下楼、不要自己走动。</li>
    <li><strong>马上拨打 120</strong>，说清“疑似心梗/胸痛”、地址、发作时间、既往病史；打开免提听接线员指导。</li>
    <li>解开衣领、腰带，保持通风，安抚患者情绪，不要让他独自待着。</li>
    <li>如果患者随身有医生开具的<strong>硝酸甘油</strong>且明确知道自己可以使用，可按医嘱舌下含服；不确定时不要乱喂药。</li>
    <li>若患者突然失去反应、没有正常呼吸，立即开始心肺复苏并取 AED。</li>
</ul>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:16px;">
    <h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 不要这样做</h5>
    <p>❌ <strong>不要自行开车/打车送医</strong>（途中可能发生心脏骤停，等 120 更安全）。</p>
    <p>❌ <strong>不要喂水、喂食物、擅自喂阿司匹林或其他药</strong>（除非 120 接线员明确让你这样做）。</p>
    <p>❌ 不要让患者用力咳嗽、捶胸、走动“试试看”。</p>
    <p>❌ 不要因为休息后缓解就取消急救——心梗可能反复加重。</p>
</div>

<p><strong>立即拨打 120：</strong>胸痛持续不缓解、伴大汗/呼吸困难/晕厥/面色苍白，或既往有冠心病、高血压、糖尿病史者出现上述症状。</p>

<p style="color:#64748b; font-size:13px;">⚠️ 本内容仅作急救知识参考；胸痛的病因很多，必须由医生检查判断。</p>`
        },
        {
            id: 'hypothermia',
            label: '失温与冻伤急救',
            icon: '🧊',
            content: `<h4>🧊 失温与冻伤急救</h4>

<div style="background:#eff6ff; border:2px solid #3b82f6; border-radius:8px; padding:12px 16px; margin:12px 0;">
<p style="margin:0;"><strong>一句话记住：</strong>换干、裹住、先暖躯干；不揉搓、不喝酒、不烤火。</p>
<p style="margin:6px 0 0;"><strong>什么时候用：</strong>冰面落水、暴风雪被困、长时间暴露于寒冷后；寒战、手脚麻木、反应变慢等。</p>
</div>

<h5 style="color:#334155;">跟着做</h5>
<p><strong>01　移到暖和安全处</strong>　避风、避雪、避湿，进入室内或车内；动作轻，不要让伤员自己走。</p>
<p><strong>02　脱湿换干并隔热</strong>　脱掉湿衣服，擦干身体，换上干衣；用毯子、被子、睡袋把头和身体包住，肩膀以下垫隔热物，不要直接躺雪地 / 冰面。</p>
<p><strong>03　先暖躯干</strong>　优先温暖胸部、颈部、头部和腹股沟等中心部位：干毯、体温、电热毯（清醒者、有监护时）、包毛巾的热水袋放在躯干附近。不要直接用火烤、电暖器近距离烤、热水袋直接贴皮肤。</p>
<p><strong>04　轻度失温</strong>　神志清楚、持续寒战、能吞咽者：可给少量温热含糖饮料；不要给酒精。随后继续保暖，换湿衣。</p>
<p><strong>05　重度失温</strong>　出现意识模糊、说话含糊、动作笨拙、嗜睡、寒战停止、呼吸慢 / 心跳弱：立即拨打 120，平卧、尽量少搬动，保暖躯干，等待急救。不要给吃喝。</p>
<p><strong>06　无正常呼吸时</strong>　立即按 CPR 与 AED 手册施救并拨打 120；失温者不要因为摸起来冷或脉搏难摸就放弃，持续按压直到急救接手。</p>
<p><strong>07　冻伤部位</strong>　手脚 / 耳鼻 / 面颊发白、灰黄、蜡样、坚硬、麻木：移到暖处，避风，脱掉紧的戒指 / 手套 / 鞋（如不卡住），可用体温暖（如把手放腋下）；更稳妥的是将患处浸入温水（约 37～39℃，手感觉温热不烫），直到复温，通常需要 20～30 分钟。不要用雪搓、火烤、烤灯、电热毯直接加热。复温后不要再次受冻；如果现场复温后还可能再次冻上，先不要复温，保暖并尽快转运。不要挑水疱。</p>
<p><strong>08　何时就医</strong>　任何冻伤、寒战持续或无法回暖、婴幼儿 / 老人 / 孕妇 / 心肺病患者受冻、意识或言语异常、胸部不适应尽快急诊；重症拨打 120。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些不要做</h5>
<p>• 不要喝酒"取暖"，酒精会加速散热并影响判断。</p>
<p>• 不要用力揉搓四肢、用雪擦身体，可能加重组织损伤或诱发心律失常。</p>
<p>• 不要用直接明火、炉子、吹风机热风近距离复温。</p>
<p>• 不要先暖四肢再暖躯干，不要给意识不清者喂热饮。</p>
<p>• 如果复温后仍可能再次受冻，不要在现场复温（复温后再冻伤更严重），先保暖并尽快转运。</p>
<p>• 复温过程中疼痛明显或起水疱是危险信号，不要自行处理。</p>
</div>`
        },
        {
            id: 'animal_bite',
            label: '动物咬伤 / 抓伤处理（狗咬、猫抓、鼠咬）',
            icon: '🐾',
            content: `<h4>🐾 动物咬伤 / 抓伤处理</h4>

<p><strong>常见动物：</strong>狗、猫、鼠、蝙蝠、猴子等。正确处理伤口并尽快就医，重点预防狂犬病、破伤风和细菌感染。</p>
<ul>
    <li>先与动物保持距离，避免再次被咬；<strong>不要追打动物</strong>，尽量记住动物外观、是否流浪、能否找到主人。</li>
    <li>用<strong>流动清水 + 肥皂水交替冲洗伤口至少 15 分钟</strong>，冲洗时轻轻挤出污血（不要用嘴吸吮伤口）。</li>
    <li>冲洗后用碘伏或医用酒精消毒伤口，用干净纱布覆盖。</li>
    <li>尽快前往医院/狂犬病暴露预防处置门诊，由医生评估是否需要<strong>狂犬病疫苗、狂犬病免疫球蛋白、破伤风疫苗或抗生素</strong>。</li>
    <li>出血较多时，用干净厚布直接压迫止血，并拨打 120。</li>
</ul>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:16px;">
    <h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 不要这样做</h5>
    <p>❌ 不要用嘴吸伤口、不要涂抹牙膏/香灰/偏方。</p>
    <p>❌ 不要因为伤口小、没出血就不处理——抓伤、舔舐破损皮肤同样需要评估。</p>
    <p>❌ 不要自行缝合伤口或包扎过紧，交给医生处理。</p>
    <p>❌ 被野生动物、蝙蝠、行为异常动物咬伤，或动物无法观察时，务必尽快就医并告知医生。</p>
</div>

<p><strong>立即拨打 120：</strong>伤口出血不止、深层撕裂伤、头面部/颈部/手部严重咬伤、出现呼吸困难、头晕、发热或伤口红肿快速扩散。</p>

<p style="color:#64748b; font-size:13px;">⚠️ 本内容仅作急救知识参考；狂犬病暴露后处置必须听从当地犬伤门诊医生意见。</p>`
        },
        {
            id: 'low_glucose',
            label: '低血糖 / 糖尿病急症',
            icon: '🍬',
            content: `<h4>🍬 低血糖 / 糖尿病急症</h4>

<p><strong>识别：</strong>糖尿病患者（尤其使用胰岛素或降糖药者）出现心慌、手抖、出冷汗、强烈饥饿感、头晕、乏力、烦躁、注意力不集中；严重时说话含糊、行为异常、抽搐、意识模糊或昏迷。</p>
<ul>
    <li><strong>意识清醒、能吞咽者：</strong>立即补充约 15 克快速吸收的糖，例如半杯果汁/含糖饮料（约 150ml）、3~4 块方糖、1 汤匙蜂蜜或葡萄糖片。</li>
    <li>等待 15 分钟左右观察症状是否缓解；未缓解可再补一次，并尽快联系医生/拨打 120。</li>
    <li>症状缓解后，若距下一餐还有一段时间，可再吃一点面包、饼干等含淀粉食物。</li>
    <li><strong>意识不清、抽搐或不能吞咽者：</strong>不要喂水喂食（会呛入气道），让其侧卧保持气道通畅，<strong>立即拨打 120</strong>；如身边有受过培训的人且备有胰高血糖素，可按规范使用。</li>
</ul>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:16px;">
    <h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 不要这样做</h5>
    <p>❌ 不要给<strong>昏迷/不能吞咽</strong>的患者喂糖水、塞食物或药片。</p>
    <p>❌ 不要给低血糖患者注射胰岛素或口服降糖药（会进一步降低血糖）。</p>
    <p>❌ 不要用“喝白酒”“掐人中”等偏方。</p>
</div>

<p><strong>立即拨打 120：</strong>患者意识不清、抽搐、无法吞咽；补充糖后症状不缓解；反复发生低血糖；或无法判断是低血糖还是其他昏迷原因。</p>

<p style="color:#64748b; font-size:13px;">⚠️ 本内容仅作急救知识参考；糖尿病患者用药调整必须由医生决定。</p>`
        },
        {
            id: 'forest_lost',
            label: '山林迷路自救指南',
            icon: '🧭',
            content: `<h4>🧭 山林迷路自救指南</h4>

<h5 style="color:#334155;">📍 第一步：立即停止移动</h5>
<p>• 发现自己迷路后，第一时间停下脚步，不要再盲目走动</p>
<p>• 深呼吸冷静下来，恐慌会导致判断失误</p>
<p>• 观察周围环境，记住来时的方向标记</p>

<h5 style="color:#334155;">🧭 第二步：辨别方向（实用方法）</h5>
<p><strong>【利用太阳】</strong></p>
<p>• 早上6点：太阳在东方；中午12点：太阳在正南方（北半球）；下午6点：太阳在西方</p>
<p>• 面向太阳，右手指向是南方，左手指向是北方</p>
<p><strong>【利用树木】</strong></p>
<p>• 树冠茂密的一侧通常是南方（阳光充足）；树干上长苔藓的一侧通常是北方（阴暗潮湿）</p>
<p>• 树木年轮稀疏的一侧是南方，密集的一侧是北方</p>
<p><strong>【利用地形】</strong></p>
<p>• 水往低处流，顺着水流往下走通常能找到人烟</p>
<p>• 站在高处观察，寻找道路、房屋、电线等人类活动痕迹；夜晚寻找灯光，灯光处必有人居住</p>

<h5 style="color:#334155;">📢 第三步：发出求救信号</h5>
<p><strong>【声音信号】</strong>吹哨子三短声（嘟-嘟-嘟）是国际求救信号；用石头或树枝有节奏敲击，三短一长；间歇性呼喊"救命"节省体力。</p>
<p><strong>【视觉信号】</strong>白天用镜子、手机屏幕反射阳光闪烁三次；夜晚用手电筒闪烁三次或点燃篝火制造烟雾；在开阔地摆出"SOS"或"X"形状。</p>

<h5 style="color:#334155;">💧 第四步：生存要点</h5>
<p><strong>【水源】</strong>收集清晨露水、听水声看植被找水源；紧急时竹子内部有水、某些藤蔓切断后会滴水。⚠️ 不要直接喝生水，尽量煮沸或用衣物过滤。</p>
<p><strong>【食物】</strong>不要吃不认识的野果、蘑菇（中毒风险极高）；松针可煮水补充维生素，某些树皮内层可食用；节省体力减少活动。</p>
<p><strong>【保暖】</strong>用树枝、树叶搭建简易庇护所避开风口；收集干草落叶隔绝地面寒气；多人靠在一起保暖。</p>

<h5 style="color:#334155;">⏰ 第五步：等待救援</h5>
<p>• 待在原地比乱走更容易被找到，选择开阔、显眼的位置等待</p>
<p>• 保持信号源（哨子、反光物）随时可用，保存体力不要过度呼喊</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 重要提醒</h5>
<p>• 进山前务必告知他人你的行程和返回时间</p>
<p>• 携带哨子、打火机、小刀、充电宝等应急物品</p>
<p>• 手机保持开机，但减少使用以节省电量</p>
</div>`
        },
        {
            id: 'floating',
            label: '水上漂浮自救技巧（仰漂 / 水母漂 / 岸上指挥）',
            icon: '🏊',
            content: `<h4>🏊 水上漂浮技巧详解</h4>

<h5 style="color:#334155;">一、落水后自救（先让自己浮起来，保存体力）</h5>
<p><strong>仰漂法（首选）</strong></p>
<p>① 身体后仰，<strong>头部后仰露出水面</strong></p>
<p>② 四肢展开呈"大"字，扩大浮力面</p>
<p>③ 深吸气让肺部充满气（像气球浮起来）</p>
<p>④ 缓慢呼吸，口鼻露出时吸气</p>
<p>⑤ 下沉时用手向下压水帮助上浮</p>
<p>⚠️ 放松是关键，越紧张越下沉</p>

<p><strong>水母漂法（体力不支时）</strong></p>
<p>① 深吸气后身体前倾，<strong>面部埋入水中</strong></p>
<p>② 双手抱膝，像水母一样浮着</p>
<p>③ 需要呼吸时，双手<strong>向下压水</strong>，抬头吸气</p>
<p>④ 适合体力不支时保存体力</p>

<h5 style="color:#334155;">二、岸上 / 船边：指挥落水者保持漂浮（喊给他听）</h5>
<p>① <strong>"别慌！别乱扑腾，越挣扎越往下沉！"</strong>——先稳住情绪</p>
<p>② <strong>"放松身体，往后仰，让脸朝上！"</strong>——引导仰漂</p>
<p>③ <strong>"手张开、脚展开，像大字一样漂着！"</strong>——加大浮力面</p>
<p>④ <strong>"深吸气，存住气，再慢慢呼！"</strong>——肺里有气就不会沉</p>
<p>⑤ 同时大声呼救、拨打 120，并抛救生圈、空瓶、木板等漂浮物给他</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:12px;">⚠️ 保命提醒</h5>
<p>❌ 不会游泳、水性不好，<strong>绝不盲目下水</strong>，优先抛漂浮物、用长杆拉</p>
<p>❌ 先别急着脱衣服——衣服缝隙里的空气能增加浮力</p>
<p>✅ 上岸后即使看着没事也要观察 24 小时，警惕"二次溺水"（迟发性肺水肿）</p>
</div>`
        },
        {
            id: 'wild_water',
            label: '野外取水与饮水净化',
            icon: '💧',
            content: `<h4>💧 野外取水与饮水净化</h4>

<div style="background:#eff6ff; border:2px solid #3b82f6; border-radius:8px; padding:12px 16px; margin:12px 0;">
<p style="margin:0;"><strong>一句话记住：</strong>水看起来清，不等于能喝。首选煮沸，其次才考虑过滤加消毒。</p>
<p style="margin:6px 0 0;"><strong>什么时候用：</strong>徒步、露营、受困山林时缺少安全饮用水；或洪涝后自来水可能受污染。</p>
</div>

<h5 style="color:#334155;">跟着做</h5>
<p><strong>01　先找"最不脏"的水，不渴也先规划</strong>　优先用密封完好的瓶装水、桶装水。没有时，选远离厕所、牲畜圈、垃圾、死动物、农田排水口的流动山溪或泉水；避开死水塘、积水、异味/油膜/泡沫/异常颜色的水。洪水、化学品泄漏附近的地表水不要喝，煮沸也去不掉化学毒物。</p>
<p><strong>02　把"浑"和"脏"分开处理</strong>　水浑：先静置沉淀，再用干净布、纸巾、咖啡滤纸或专用滤水器过滤掉泥沙。过滤只能让水变清，不等于杀死细菌、病毒和寄生虫。过滤材料要干净，用后清洗晾干。</p>
<p><strong>03　首选：烧到连续翻滚</strong>　把滤清的水烧开，看到连续翻滚的小泡后计时：沸腾 1 分钟。海拔超过约 2000 米（6500 英尺）时煮沸 3 分钟。盖上盖子放凉再喝，别喝滚烫的水；也不要"冒小泡就关火"。</p>
<p><strong>04　没有锅 / 火时：用正规净水产品</strong>　选标签明确、用于饮用水消毒的片剂、滴剂或净水器，严格按说明书的水量、等待时间操作。先过滤再消毒更稳妥；氯化和碘化消毒对某些寄生虫（如隐孢子虫、贾第虫）效果差，煮沸仍是首选。</p>
<p><strong>05　极端情况下才考虑家用含氯消毒剂</strong>　仅当水源没有化学污染、且你手上有浓度明确、"可用于饮用水消毒"的无添加含氯漂白剂时，按产品标签说明用滴管精确量取、搅匀、至少等 30 分钟。看不懂浓度、没有滴管、或产品含香料/染色/增稠剂：不要自己兑，继续找可靠水源。</p>
<p><strong>06　煮过 / 消毒过也要装对</strong>　用干净有盖的容器存水，先清洗容器；不要用装过农药、油、清洁剂的瓶子。处理好的水尽快喝，不要和生水混装；倒水时不要把脏手或生水瓢伸进储水容器。</p>
<p><strong>07　喝法</strong>　小口、多次喝，不要等渴得难受才喝。热天或出汗多时需要更多水；观察尿液，持续深黄、尿少、头晕乏力要警惕缺水。不要喝尿液、海水；不要直接吃雪或冰，先融化成水再煮沸。</p>
<p><strong>08　特殊人群与替代</strong>　婴儿用煮沸后冷却的水或规范制备的婴幼儿用水；孕妇、甲状腺疾病或碘过敏者不用碘消毒的水。糖尿病、心衰、肾病等需要限水的人，按医生平时嘱咐安排。不要用浴室散热器 / 锅炉水当饮用水。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些不要做</h5>
<p>• 不要直接喝看似清澈的山泉、溪水、井水、雨水或融雪水；清澈≠无菌。</p>
<p>• 不要用河水刷牙、漱口、洗切水果、制冰或给婴儿冲奶而不处理。</p>
<p>• 不要认为煮沸就能去掉农药、重金属、燃料或化工污染；有化学污染的水不能靠煮沸或消毒变安全。</p>
<p>• 不要用香味漂白剂、84 消毒液原液、泳池氯片或"凭感觉倒一点"来配饮用水。</p>
<p>• 不要把碘消毒水作为孕妇、甲状腺病、碘过敏者的饮水；任何人不要连续数周只喝碘消毒水。</p>
<p>• 出现腹泻、呕吐时不要自己乱吃止泻药或抗生素；注意补液，必要时就医。</p>
</div>`
        },
        {
            id: 'riptide',
            label: '离岸流识别与自救',
            icon: '🌪️',
            content: `<h4>🌪️ 离岸流识别与自救</h4>

<div style="background:#eff6ff; border:2px solid #3b82f6; border-radius:8px; padding:12px 16px; margin:12px 0;">
<p style="margin:0;"><strong>一句话记住：</strong>不逆流硬游：先浮起来、平行海岸游出去，再斜着回岸。</p>
<p style="margin:6px 0 0;"><strong>什么时候用：</strong>海边看到疑似离岸流的平静通道；自己或他人被水流迅速带离岸边。</p>
</div>

<h5 style="color:#334155;">跟着做</h5>
<p><strong>01　先在岸上认，不要下水试</strong>　从高处看：两条碎浪带之间有比较平静、颜色较深、泡沫或泥沙向海移动的狭窄水道，可能是离岸流。它看起来像"更好游"的空档，实际可能正把人往外海带。不确定时就在有救生员的正规浴场、指定泳区内游。</p>
<img src="/media/lian.png" alt="离岸流（裂流）与逃离方向示意图" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<p><strong>02　自己被困：马上呼救，别和它对冲</strong>　立刻挥手并向岸上 / 救生员大喊。不要直接朝岸逆流游，也不要一次次迎着大浪硬冲；那会很快耗光体力。离岸流主要把你带离岸边，不会把你拖入水底。</p>
<p><strong>03　先浮起来、稳住呼吸</strong>　仰面漂浮或踩水，头露出水面，尽量放松、深吸气、缓慢吐气；会仰漂就仰漂保存体力。恐慌挣扎更容易呛水和疲劳。</p>
<p><strong>04　沿平行海岸方向游出去</strong>　如果会游泳且体力够：朝与海岸线平行的方向游（左或右都行，选浪较小的一侧），持续游到感觉不再被往外推。不要直接往正对岸游。</p>
<p><strong>05　脱离后再斜着回岸</strong>　一旦不再被外推，朝与海岸成斜角的方向游回，借进来的浪推你一把。如果怎么都出不去、腿抽筋或没力气：停止对抗，继续仰漂 / 踩水、挥手等救生员；尽量抓住能漂浮的东西。</p>
<p><strong>06　看到别人被困：抛东西，不要跳下去</strong>　大声叫救生员；让人拨打 119/120/110，海上可拨 12395。把救生圈、泡沫箱、空密封塑料桶、球类等确定能漂的东西抛给落水者，告诉他"抓住，仰漂，往旁边游"。有长杆 / 树枝时趴稳在岸上递过去，自己不要探身入水。</p>
<p><strong>07　上岸后别急着说"没事"</strong>　让落水者坐下休息、脱湿衣保暖。观察呼吸、咳嗽、胸痛、呕吐、精神和走路状态；需要时参照溺水急救卡与水上漂浮自救技巧，出现红线立即 120。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些不要做</h5>
<p>• 不要逆流直接游回岸；不要为了证明自己能游而进入无救生员的水域。</p>
<p>• 不会游泳或体力不支时不要试图"游到旁边"，先漂浮、呼救、抓漂浮物。</p>
<p>• 不要让未成年人独自下海；不要饮酒后下水；雷雨、大风浪、红旗警示时不要下水。</p>
<p>• 旁观者不要贸然下水救人，不要手拉手组成"人链"；多人因此溺亡。</p>
<p>• 不建议用"等待流减弱再原地踩水"作为唯一方案；能否横向脱离取决于水道宽度、游泳能力和体力，优先漂浮保存体力并求助。</p>
</div>`
        },
        {
            id: 'jellyfish',
            label: '水母蜇伤处理',
            icon: '🪼',
            content: `<h4>🪼 水母蜇伤处理</h4>

<div style="background:#eff6ff; border:2px solid #3b82f6; border-radius:8px; padding:12px 16px; margin:12px 0;">
<p style="margin:0;"><strong>一句话记住：</strong>离水→去触手→不烫手的热水止痛；呼吸困难、全身过敏立即 120。</p>
<p style="margin:6px 0 0;"><strong>什么时候用：</strong>被水母蜇到，出现线状红疹、灼痛、瘙痒；或接触后出现全身过敏 / 呼吸困难。</p>
</div>

<h5 style="color:#334155;">跟着做</h5>
<p><strong>01　立刻离开水域，别让更多人碰到</strong>　离开有大量水母的水域；提醒同行者和孩子绕开，不要用手或脚去拨水母，包括被冲上岸的水母。</p>
<p><strong>02　保护双手，不要揉搓</strong>　不要用手赤手抓触手，不要抓挠、摩擦或拍打伤处。用毛巾、衣物垫着或戴手套保护自己。</p>
<p><strong>03　轻轻去除触手</strong>　用镊子或戴手套的手把可见触手轻轻提起 / 刷掉；用海水轻轻冲掉残留触手和黏液。不要用淡水、酒精、尿液、汽油、嫩肉粉等偏方冲洗或揉搓。</p>
<p><strong>04　醋要不要用？听当地急救指引</strong>　不同水母和地区处理不同，某些种类用醋可能反而促使刺丝囊释放毒素。除非现场救生员或当地急救明确要求，否则不要自行用醋；在澳大利亚等地遇箱水母等特殊情况，优先听从当地急救指南并立即呼救。</p>
<p><strong>05　热水止痛</strong>　去除触手后，把伤处浸入不烫手的热水（约 40～45℃，用未受伤皮肤或手肘试温，不要烫伤；儿童、感觉迟钝者最好用温度计确认）20～30 分钟，或用毛巾包住热水袋热敷，直到疼痛明显缓解。没有热水时可用能耐受的热敷，不要冰敷或直接烤火。</p>
<p><strong>06　观察全身反应</strong>　陪在伤者身边，持续看呼吸、脸色、说话声音和意识。疼痛剧烈，或出现呼吸困难、声音变哑、头晕、胸闷等任何全身不适，立即拨打 120；蜇伤范围大或在眼周 / 口周 / 颈部，即使暂无全身症状也要尽快急诊。不要等皮疹扩散。</p>
<p><strong>07　严重过敏的处理</strong>　出现呼吸困难、喉咙紧、声音嘶哑、舌头 / 嘴唇肿、全身大片风团、头晕 / 站不住：立即拨 120；如果伤者有自己的肾上腺素自动注射笔且你会用，按医嘱立即注射大腿外侧，让伤者平躺、抬高双腿（呼吸困难时取最舒服坐姿），不要站立走动；呕吐或叫不醒时侧卧，无正常呼吸按 CPR 与 AED 手册立即施救。</p>
<p><strong>08　后续护理</strong>　疼痛缓解后保持伤处清洁，不要抓挠；几天内红肿加重、起脓、发热或条索状红线要就医。眼周受伤、视力变化、眼痛流泪应尽快眼科急诊。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些不要做</h5>
<p>• 不要用淡水冲洗、不要用酒精、尿液、醋、嫩肉粉、汽油或牙膏自行处理（醋仅在当地急救明确要求时用）。</p>
<p>• 不要赤手去抓 / 刮触手，不要用毛巾来回擦；不要冰敷、热烤或抓挠。</p>
<p>• 不要因为伤处小就离开或让其独自休息；严重过敏可以很快进展。</p>
<p>• 不要试图用水母做标本；被冲上岸的死水母触手仍可能蜇人。</p>
<p>• 不要给意识不清、呕吐、吞咽困难者喂水喂药；不要让其自己开车去医院。</p>
</div>`
        },
        {
            id: 'reef_wound',
            label: '礁石/贝壳割伤与海洋伤口感染',
            icon: '🪸',
            content: `<h4>🪸 礁石 / 贝壳割伤与海洋伤口感染</h4>

<div style="background:#eff6ff; border:2px solid #3b82f6; border-radius:8px; padding:12px 16px; margin:12px 0;">
<p style="margin:0;"><strong>一句话记住：</strong>先压住血→清水冲净→覆盖；海洋小伤口也可能很快变严重，出现扩散红肿 / 剧痛 / 发热立刻就医。</p>
<p style="margin:6px 0 0;"><strong>什么时候用：</strong>被礁石、珊瑚、贝壳、礁石上的藤壶等划伤、割伤或扎伤；伤口接触海水、沙子。</p>
</div>

<h5 style="color:#334155;">跟着做</h5>
<p><strong>01　先离开礁石区和海浪</strong>　在安全处站稳 / 坐下，远离浪、船、礁石下滑处。不要为了看伤口站在水里或礁石边缘。</p>
<p><strong>02　第一步看有没有大出血</strong>　用干净布 / 无菌纱布直接压住伤口，持续用力 5～10 分钟。血浸透就加敷料继续压，不要拿开。四肢致命性喷涌大出血且压不住，参照止血包扎手册使用止血带并拨 120；其他出血一般不需要止血带。</p>
<p><strong>03　冲洗干净</strong>　出血控制后，用流动的自来水 / 瓶装清水冲洗伤口至少几分钟，把沙粒、贝壳碎屑、珊瑚渣冲走；有生理盐水更好。伤口周围皮肤可用温和肥皂和清水清洗，避免肥皂水大量灌进深伤口；不要用海水冲洗，不要用酒精、双氧水、醋或刺激性消毒液灌洗深伤口。</p>
<p><strong>04　处理看得见的碎屑</strong>　表面松动的小沙粒 / 碎片可用清水冲掉或用干净镊子轻轻取出；扎得很深、看不见、嵌在关节 / 骨 / 眼里的异物不要挖、不要拔，覆盖保护后立即急诊。</p>
<p><strong>05　覆盖伤口</strong>　用无菌纱布或最干净的布覆盖，胶布或绷带固定；不要包得太紧。较深、裂开大、仍在渗血或边缘不整齐的伤口，不要自己用胶水 / 创可贴硬拉合，去医院评估是否需要清创缝合。</p>
<p><strong>06　尽快判断要不要看医生</strong>　伤口深、被贝壳 / 珊瑚 / 鱼刺刺入、有沙粒等异物难以冲净、出血不止、伤在脸 / 手 / 关节 / 脚底、被海鲜或海洋动物咬伤，建议尽早就医。尤其如果有糖尿病、肝病、肾病、免疫低下、长期用激素 / 免疫抑制剂，或脾切除，哪怕小伤口也应尽快让医生看。</p>
<p><strong>07　问破伤风</strong>　被礁石 / 贝壳 / 海水污染的伤口属于"脏伤口"。如果记不清破伤风疫苗最后一针是什么时候，或已经超过 5 年，应告诉医生，由医生决定是否需要破伤风加强针 / 免疫球蛋白；不要自己判断"打过就没事"。</p>
<p><strong>08　后续观察</strong>　每天更换干净敷料，保持伤口清洁干燥；不要游泳、泡海水、泡澡或去温泉直到愈合。留意红肿、发热、跳痛、脓液、红线、红线向心脏方向延伸、淋巴结肿痛。</p>
<p><strong>09　警惕海洋特殊感染</strong>　海水 / 海鲜伤口后，如果几小时到一两天内出现剧烈疼痛远超伤口本身、红肿迅速扩大、皮肤发紫 / 青铜色、起血性水疱、流恶臭液体、发热寒战、头晕或意识改变，立即去急诊或拨 120；不要在家等"明天看看"。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些不要做</h5>
<p>• 不要用海水、尿液、酒、醋、牙膏、香灰、烟灰处理伤口；不要涂抹来源不明的草药 / 药膏。</p>
<p>• 不要反复擦洗伤口或用酒精 / 双氧水直接灌入深伤口，会损伤组织。</p>
<p>• 不要拔出嵌入伤口的大异物，不要用手挤脓包，不要反复抠结痂。</p>
<p>• 不要用普通创可贴紧紧包住深而脏的伤口；贴住是为了保护，不是为了闷住感染。</p>
<p>• 不要自行服用抗生素或激素药膏；是否用抗生素由医生判断。</p>
<p>• 不要因为伤口小就下海继续玩；海洋细菌感染可在短时间内快速进展。</p>
</div>`
        },
        {
            id: 'inner_flood',
            label: '城市内涝避险',
            icon: '🌧️',
            content: `<h4>🌧️ 城市内涝避险</h4>

<div style="background:#eff6ff; border:2px solid #3b82f6; border-radius:8px; padding:12px 16px; margin:12px 0;">
<p style="margin:0;"><strong>一句话记住：</strong>水不深也别趟：往高处、往坚固处、往有出口处；不碰水里的电。</p>
<p style="margin:6px 0 0;"><strong>什么时候用：</strong>暴雨、连续强降雨导致道路 / 地下空间 / 房屋进水，或收到内涝 / 洪水预警。</p>
</div>

<h5 style="color:#334155;">跟着做</h5>
<p><strong>01　先听预警、能早走就早走</strong>　关注应急、气象、社区通知；住在低洼地、地下 / 半地下室、地下车库旁、河道旁、老旧房屋、易积水立交 / 隧道 / 桥洞附近的人，按政府或社区安排提前转移。不要等水漫到门口才走。带好常用药、证件、手机充电宝、饮用水、手电，穿防滑防水的鞋，必要时穿救生衣。</p>
<p><strong>02　规划"干燥的高处"路线</strong>　提前确认附近地势较高的坚固建筑、社区安置点或亲友家；不要走地下通道、下穿隧道、地铁站、地下车库、桥洞、河边步道，不要开车冲过积水。电线杆、变压器、路灯、广告灯箱、积水中的配电箱附近都要绕开。</p>
<p><strong>03　在家进水：先保人，再断电断气</strong>　若水还没接触电器且你站在干燥处、可安全操作：关闭总电源、关燃气阀门；若插座 / 电器已泡水、手湿或脚下有水，不要碰开关，立即离开并提醒家人。把药品、证件、手机、饮用水移到高处；不要为搬家具 / 电器返回已被水淹的地下室。</p>
<p><strong>04　不趟水、不游泳、不捞物</strong>　积水可能带污水、粪便、化学物、玻璃、铁钉、漏电，水下井盖可能被冲开。哪怕只没过脚踝的流水也可能把人冲倒，汽车在不算深的积水中也可能熄火 / 漂浮。不要让孩子在水中玩，不要下水捞车 / 捞物。</p>
<p><strong>05　水势上涨、被困室内</strong>　往更高、坚固、有向外界出口 / 窗户的楼层转移；不要进入封闭阁楼或只会把你困住的地下室。若水已封住楼下，拨打 119/110 并说明：详细地址、楼栋单元、楼层、被困人数（儿童 / 老人 / 孕妇 / 病人 / 宠物）、水位和是否有电 / 燃气危险。保持手机省电，在窗口用手电或鲜艳衣物挥舞求救，不要喊到力竭，可敲击金属有节奏发声。</p>
<p><strong>06　在车里被水围困 / 车熄火</strong>　不要再次点火。先解开安全带，尝试打开车窗 / 车门；水还没高过车窗时能安全离开就立即离开，转移到高处；不要走入急流。若车门车窗打不开、水迅速上涨，用安全锤敲破侧窗角逃生；若外面水流湍急或水位已高，贸然开门可能被冲走 / 被门撞伤，立即拨 119，按调度员指导行动，必要时转移到车顶等待救援。</p>
<p><strong>07　看到有人被水困 / 落水</strong>　先呼救、拨打 119/110/120，抛给漂浮物、递长杆 / 绳，在稳固高点施救；不要手拉手下水；洪水中的电线、漏电、暗流对施救者同样致命。只有受训专业救援人员才做涉水 / 舟艇救援。</p>
<p><strong>08　水退之后</strong>　回家前等官方通知安全。不要喝自来水 / 井水 / 山泉水直到官方说安全；优先瓶装水或煮沸。被污水泡过的食物 / 药品不要食用；清理时戴厚手套、穿防水靴，避免被玻璃 / 铁丝 / 蛇虫伤。伤口接触污水后用清洁水和肥皂清洗，必要时就医评估破伤风。不要把手伸进泡水电器；发电机 / 燃油机只能在室外远离门窗处使用。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些不要做</h5>
<p>• 不要步行、游泳、驾车穿过积水；不要绕开路障 / 警戒带；不要进入地下车库、地下通道、地下室抢东西。</p>
<p>• 不要在湿手、湿地面上触碰开关、插座、电线或泡水电器；不要触碰倒下的电线、变电箱。</p>
<p>• 不要进入封闭阁楼躲避上涨洪水；不要在高处没有出口时把自己困死。</p>
<p>• 不要饮用看似没颜色变化的井水、雨水或洪水；不要用洪水做饭、刷牙、洗伤口。</p>
<p>• 不要在室内 / 车库使用发电机、炭火、燃气灶取暖或烘干；一氧化碳无色无味可致命。</p>
<p>• 不要让孩子参与洪水清污；免疫低下、哮喘者不要进入发霉建筑。</p>
</div>`
        },
        {
            id: 'elevator',
            label: '电梯困人处置',
            icon: '🛗',
            content: `<h4>🛗 电梯困人处置</h4>

<div style="background:#eff6ff; border:2px solid #3b82f6; border-radius:8px; padding:12px 16px; margin:12px 0;">
<p style="margin:0;"><strong>一句话记住：</strong>待在轿厢里最安全：按警铃、打电话、说清位置；不扒门、不爬出、不跳。</p>
<p style="margin:6px 0 0;"><strong>什么时候用：</strong>电梯突然停运、门不开、轿厢无人应答，或有人被困在电梯内。</p>
</div>

<h5 style="color:#334155;">跟着做</h5>
<p><strong>01　先稳住：不要扒门、不要爬出、不要跳</strong>　电梯突然停住时，轿厢通常不是"悬在空中马上会掉下去"。强行扒门、从半开的门缝钻出去、爬轿顶、跳跃或摇晃，反而有坠落、夹伤、触电风险。留在轿厢内，双脚站稳、背部可轻靠轿壁。</p>
<p><strong>02　按警铃 / 对讲，说清位置</strong>　按电梯控制面板上的警铃 / 紧急通话按钮，等待物业 / 值班人员回应。报：小区 / 楼栋、单元、电梯编号或位置、楼层显示、轿厢内人数、有无儿童 / 孕妇 / 老人 / 病人、有没有人受伤或不适、灯和通风是否正常。</p>
<p><strong>03　按不到人：打 119 和物业</strong>　如果对讲无人回应，用手机打 119（消防 / 救援）并联系物业、社区或电梯维保电话；保持手机电量，不要只发朋友圈 / 短视频求助。说清"有人被困电梯"，按调度员指示做。没有信号时，间断性按警铃、敲击轿门、向外呼叫，保存体力，不要一直喊到声嘶。</p>
<p><strong>04　安抚同乘者、减少耗氧和恐慌</strong>　告诉大家电梯轿厢不是完全密不透风的；不要抽烟、不要点火、不要乱按所有楼层按钮或强行掰门。有恐慌 / 幽闭恐惧者可引导其慢慢吸气、数数、坐下或靠壁，儿童由大人抱稳 / 牵手。长时间等待可坐下休息，但不要堵住门。</p>
<p><strong>05　有人身体不适：先打 120</strong>　如果有人胸痛、喘不上气、晕倒、抽搐、大出血、即将生产等：先打 120，再打 119 / 物业；告知电梯位置和楼层。不要尝试自行把人从两层之间抬出去。清醒者可用自己的常用药（如医生开的硝酸甘油 / 哮喘吸入剂），但不要给不认识的人乱喂药；叫不醒者不要喂水喂药。</p>
<p><strong>06　出现火、烟、进水怎么办</strong>　火灾时不要乘电梯逃生；如果已经在电梯里而外面起火 / 冒烟，立即按警铃并拨 119，告知电梯位置和有人被困；用湿布 / 干布捂住口鼻，蹲低，不要强行开门冲入浓烟。如果轿厢进水、漏电、冒烟、异常下坠感或被困者生命受威胁，立即拨 119/120 并听从调度员，不要自行爬出。</p>
<p><strong>07　救援到了怎么配合</strong>　只在电梯已平层、救援人员 / 维保人员明确指示可以出来时，从正常打开的层门有序走出；不要自己从轿厢顶或门缝跳。出来后在安全处等急救人员评估，有受伤 / 不适不要立刻走开。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些不要做</h5>
<p>• 不要撬 / 扒电梯门、不要从两层之间爬出、不要爬顶、不要跳下或攀爬缆绳。</p>
<p>• 不要摇晃轿厢、乱蹦、反复按所有按钮或吸烟点火。</p>
<p>• 不要自己试图救出被困者；非专业人员在井道内操作非常危险。</p>
<p>• 发生火灾、冒烟、轿厢进水或漏电时，不要留在里面等；拨 119 并听从指引。</p>
<p>• 不要给叫不醒 / 吞咽困难 / 抽搐者喂水喂药；不要让恐慌者独自站立。</p>
</div>`
        },
        {
            id: 'ice_fall',
            label: '冰面落水自救与救援',
            icon: '⛸️',
            content: `<h4>⛸️ 冰面落水自救与救援</h4>

<div style="background:#eff6ff; border:2px solid #3b82f6; border-radius:8px; padding:12px 16px; margin:12px 0;">
<p style="margin:0;"><strong>一句话记住：</strong>自己落水：扒住冰缘、横身滚爬；别人落水：岸上抛 / 递，绝不上冰。</p>
<p style="margin:6px 0 0;"><strong>什么时候用：</strong>自己踩破薄冰落入冷水，或看到有人 / 动物在冰窟窿中。</p>
</div>

<h5 style="color:#334155;">跟着做</h5>
<p><strong>01　一掉下去：先别乱扑腾，头露出水面</strong>　冷休克会让前几秒忍不住大口喘气、心跳很快；尽量闭紧嘴、稳住，别乱抓乱撞，让头保持在水面以上。大声喊"救命"，但要节省体力。</p>
<img src="/media/bingmian.jpg" alt="冰面落水自救示意图" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<p><strong>02　转向你走来的方向</strong>　通常落水点靠近你刚走过的冰，那侧冰相对更能承重；不要往河心 / 更远处游。双手 / 前臂张开扒住冰缘，不要用拳头砸冰。</p>
<p><strong>03　把身体横过来，踢腿爬上冰</strong>　双手扒住冰边，连续用力踢水让身体尽量水平、像游泳一样把一条腿 / 腹部搭上冰面；然后趴着向前滚 / 爬，把体重分散开。不要用手臂硬撑垂直往上爬，那会把冰缘压碎。</p>
<p><strong>04　冰上滚 / 爬，不要立刻站</strong>　一旦爬上冰面，保持趴 / 滚 / 跪爬，远离冰窟窿和冰面发黑的区域，沿原路向岸边移动，直到脚下是实土 / 厚雪覆盖的稳固地面再站起。如果冰又裂，回到冰缘扒住，保持漂浮并等人。</p>
<p><strong>05　上岸：立刻保暖并求助</strong>　进入温暖室内 / 车内，脱掉湿衣擦干，裹毯子、睡袋，先暖胸颈躯干和头。拨打 120（尤其出现寒战剧烈、说话含糊、嗜睡、胸闷或曾失去意识）；按失温与冻伤急救手册处理失温。不要喝酒、不要烤火、不要立刻热水澡。</p>
<p><strong>06　旁观者：先打 119/120，管住脚</strong>　不要跑上冰去拉人，不要手拉手组成人链！在岸上 / 稳固处保持视线，喊"别慌，抓住东西，仰漂，我帮你"。拨打 119/120/110，说明地点、落水人数、冰面情况。</p>
<p><strong>07　岸上救援：抛漂浮物、递长物、用绳</strong>　把救生圈、泡沫箱、保温箱、空密封塑料桶、绳包等抛到落水者手边 / 上游，让其抓住；用长杆、树枝、木板、梯子从稳固岸边伸过去，自己趴低 / 有保护，避免被拖入水。只有受过冰面 / 水域救援训练且装备齐全的人才能上冰或下水。</p>
<p><strong>08　救上岸后的急救</strong>　让落水者平卧 / 少动，脱湿衣、擦干、包住头身保暖，先暖躯干；不要让其自己走回家。叫不醒、无正常呼吸或只有倒抽气样喘息：立即按 CPR 与 AED 手册施救并拨 120。不要为"控水"浪费时间。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些不要做</h5>
<p>• 绝不上冰救援，不手拉手人链，不把车 / 船开上冰"试试看"；不靠近冰缘。</p>
<p>• 自己落水后不要往远处 / 河心游、不要乱扑腾、不要在冰还没稳时站起来跑。</p>
<p>• 不要喝酒取暖、不要火烤、不要用力搓四肢、不要给意识不清者热饮。</p>
<p>• 不要用"拖拽头发 / 让落水者自己爬上岸"等危险方式；救援者要先保证自己站稳在陆地 / 牢固位置。</p>
<p>• 不要认为冷水会让人"更容易活"，也不要因体温低、脉搏难摸就放弃 CPR；持续复苏直到急救接手。</p>
<p>• 即使落水者自己走上岸、看起来正常，也要尽快评估：冷水浸泡后心律失常、低体温、吸入水可在之后恶化。</p>
</div>`
        },
        {
            id: 'storm_shelter',
            label: '暴风雪被困保命（车/户外）',
            icon: '❄️',
            content: `<h4>❄️ 暴风雪被困保命（车 / 室内 / 户外）</h4>

<div style="background:#eff6ff; border:2px solid #3b82f6; border-radius:8px; padding:12px 16px; margin:12px 0;">
<p style="margin:0;"><strong>一句话记住：</strong>能见度差就别离开车 / 屋子；保暖、报位置、防一氧化碳。</p>
<p style="margin:6px 0 0;"><strong>什么时候用：</strong>暴风雪 / 严寒中被困在车内、家中或户外；道路封闭、断电、失温风险。</p>
</div>

<h5 style="color:#334155;">跟着做</h5>
<p><strong>01　暴风雪前 / 刚被困：停止冒险</strong>　关注预警，非必要不出行；必须出门带保暖衣、毯子、食物、水、手电、充电宝、铲子、拖车绳、砂子 / 猫砂。被困后若看不到附近明确可达的安全建筑，留在车内；在坚固室内就留室内，不要为赶路徒步穿越白茫茫的雪地。</p>
<p><strong>02　报位置、省电、保暖</strong>　拨打 119/120/122（视情况），说清：道路 / 地标 / 最近出口、车辆颜色牌号或房屋位置、人数、有无儿童 / 老人 / 孕妇 / 病人、油 / 电量、手机号。给家人发定位并约定报平安时间；手机省电，定时查看信号，不要不停刷新视频。</p>
<p><strong>03　在车内：短时开暖风，先保证排气管通</strong>　车内是挡风避雪的庇护所。只有确认排气管和车底周围没有被雪堵住时才可启动发动机；每小时开约 10 分钟取暖即可，车窗留小缝通风。不要在封闭车库或雪堆埋住排气管时长时间怠速；不要开着发动机睡觉。若车被雪埋、排气口堵塞、或有人出现头痛头晕恶心，立即熄火、下车到新鲜空气处（能安全做到时）并求助。</p>
<p><strong>04　车内保暖</strong>　戴帽子、手套、围巾，穿上所有干 / 保暖层，用毯子、睡袋、座椅加热垫（如安全）包裹身体；多人可挤坐互相借温。不时轻轻活动手指脚趾、脚踝、肩颈，别剧烈运动出汗。不要喝酒；不要为取暖烧炭 / 点蜡烛。每天 / 定时吃带来的零食和水，保持体力。</p>
<p><strong>05　让救援更容易找到你</strong>　在车窗系上鲜艳布条 / 反光物，夜晚可开危险警示灯 / 车内顶灯（确保电量、不阻碍救援）；按喇叭、闪灯发信号。铲雪时量力而行，不要抛铲过度，出现胸痛 / 气短立即停。若能见度好且附近有明确建筑，再考虑带齐保暖和手机集体转移，否则不要分开行动。</p>
<p><strong>06　在室内 / 其他人造庇护所</strong>　集中到一个最小、易保温的房间，关门窗，用毛巾 / 毯子堵门缝窗缝；穿多层衣、戴帽子手套，裹毯子，吃热食热饮（如果可得），别喝酒。用壁炉 / 木炉 / 取暖器按说明保持通风；绝对不要用烧烤炉、炭盆、燃气灶 / 烤箱取暖，发电机只能室外远离门窗。</p>
<p><strong>07　如果困在完全露天的户外</strong>　尽快找避风处：岩壁、树丛、雪坑背风侧、车辆背风侧；脚下垫背包 / 树枝隔热，不要直接坐卧雪地。把身体裹紧、戴帽护脸，和同伴抱团取暖；不要一直走，尤其不要走进无法辨认方向的白茫茫区域。只在安全且可能被看到时发信号。不要用酒精"取暖"。</p>
<p><strong>08　检查失温 / 冻伤 / 一氧化碳</strong>　看身边人：寒战、说话含糊、动作笨拙、犯困叫不醒；手指脚趾 / 耳鼻发白、灰黄、蜡样、麻木。按失温与冻伤急救手册保暖复温。若有人头痛、头晕、恶心、呕吐、反应迟钝，尤其多人 / 宠物同时出现且有人开过发动机 / 烧燃料：警惕一氧化碳中毒，立即转移到新鲜空气处，拨打 119/120；不要点火或开电器开关。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些不要做</h5>
<p>• 不要在暴风雪中贸然徒步离开车辆；不要独自去找救援 / 分开行动。</p>
<p>• 不要用炭盆、烧烤炉、燃气灶 / 烤箱在室内取暖；发电机、燃油取暖器不要放室内 / 车库；车辆排气管被雪堵时不要启动发动机。</p>
<p>• 不要喝酒；不要用雪搓身体、用火 / 电暖器直烤冻伤处、用热水袋直接贴皮肤；不要给意识不清者喂热饮。</p>
<p>• 不要过度铲雪或剧烈运动（心梗风险）；不要盲目自信"再开一段就到了"。</p>
</div>`
        },
        {
            id: 'car_escape',
            label: '车辆事故逃生',
            icon: '🚗',
            content: `<h4>🚗 车辆事故逃生</h4>

<div style="background:#eff6ff; border:2px solid #3b82f6; border-radius:8px; padding:12px 16px; margin:12px 0;">
<p style="margin:0;"><strong>一句话记住：</strong>先解安全带，再开门 / 破侧窗；先离开危险，别回车里拿东西。</p>
<p style="margin:6px 0 0;"><strong>什么时候用：</strong>车祸后车门打不开、车辆冒烟 / 漂浮 / 起火 / 有二次碰撞风险，或自己 / 他人被困车内。</p>
</div>

<h5 style="color:#334155;">跟着做</h5>
<p><strong>01　碰撞刚停：先判断环境</strong>　车还在马路中间？马上开双闪（如能安全操作），关发动机；能移动的轻伤者尽快撤到护栏外 / 安全岛等安全处，面向来车方向，拨 122/120/119。高速上车流危险，不要在车道内站着理论或捡东西；警示三角牌放到来车方向足够远处，确保自身安全。不要返回车内拿手机 / 包。</p>
<p><strong>02　没有火 / 烟 / 落水时：先别乱动伤员</strong>　如果车严重变形、有人被卡住或颈背剧痛，除非有火 / 烟 / 水等紧迫危险，不要硬拉硬拽或让人站起来走；拨 119/120，说明"车辆变形、有人被困、几人、有无出血 / 意识不清 / 孕妇"。旁人可帮忙保持其头颈不动、安抚、保暖。</p>
<p><strong>03　必须马上离车（火、烟、进水、漏油）：先解安全带</strong>　按下卡扣，肩带从颈部移开；穿高跟鞋先脱掉。帮儿童 / 老人解开，先带孩子离开。不要为了包、手机、证件返回；不要先打电话再下车。离开后走到上风、远离车流的高处 / 安全处。</p>
<p><strong>04　车门打不开：先试其他门和窗</strong>　解锁、开儿童锁、摇下 / 按下降窗；前排门变形卡住就试后排门。若车门全卡，优先破侧窗——侧窗通常是钢化玻璃，比前挡风（夹层玻璃，很难破）容易。</p>
<p><strong>05　用安全锤 / 破窗器破侧窗</strong>　拔安全锤，敲击侧窗四个角（尤其下角，不要敲正中间），用力、连续敲到出现裂纹，再用锤头或脚（穿鞋）向外踹开 / 推落。用衣物 / 手臂遮脸和眼睛，避免玻璃飞溅；侧窗贴膜可能挡住，需更用力或敲边缘。没有专用锤时，只有在确认可拆下且能握住的情况下用头枕金属杆；钥匙、手机、水杯不可靠。</p>
<img src="/media/qiaoji.png" alt="车窗敲击破窗位置示意图" style="width:100%; max-width:400px; border-radius:8px; margin:12px 0;">
<p><strong>06　安全带解不开</strong>　先按卡扣、拉带子理顺；有安全带切割器就贴着肩带 / 腰带切口割断，注意别伤到自己和旁边人。无工具而门能开：先想办法从车门 / 车窗出去再处理。</p>
<p><strong>07　车落水 / 将被水淹</strong>　时间很关键：立刻解开安全带；马上尝试打开车窗 / 车门。电动车窗可能失灵，所以不要等；能开窗就从窗出去，帮儿童 / 老人先出。门窗都打不开：用安全锤 / 破窗器击打侧窗角，从窗口爬出，向水面游并远离车辆；不要返回拿物，不要等车厢灌满才动。不会游泳也尽量抓住漂浮物并呼救。</p>
<p><strong>08　车落水但外面是湍急洪水</strong>　若车辆被急流冲走 / 水很深且车外流速快，贸然开车门可能被水冲到车外更危险。立即拨 119，按调度员指导；若水在车内上涨、无法留车内，转移到车顶等待，别徒步涉水。车门能开但外面是齐胸急流时不要跳入。</p>
<p><strong>09　车外有倒下的电线</strong>　如果电线压在车上：留在车内，别碰金属，别下车，拨 119 / 电力部门，按调度员指示。只有车内起火等必须离开时，尽量双脚并拢、身体不接触车身地跳到地面，再并脚小步 / 拖步离开至少 10 米，不要跨步。</p>
<p><strong>10　逃出后</strong>　走到护栏外 / 上风 / 安全高处，远离车流与车辆（起火 / 冒烟至少 30 米）；清点人数，包括儿童和宠物。检查呼吸、出血、意识，按 CPR 与 AED 手册、止血包扎手册施救。即使感觉没事，高速碰撞、翻车、被甩出 / 撞到、孕妇或老人，也应尽快急诊。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些不要做</h5>
<p>• 不要为了财物返回事故车；不要留在行车道内等拖车，先到护栏外。</p>
<p>• 不要用钥匙 / 手机 / 高跟鞋尖 / 茶杯砸侧窗；不要敲前挡风玻璃当第一选择。</p>
<p>• 不要在冒烟 / 起火 / 漏油的车旁抽烟、点火或继续坐在车里打电话。</p>
<p>• 不要随意拔出 / 移动可能伤及脊柱的人，除非火、烟、水立即威胁生命。</p>
<p>• 不要在车外急流中徒步或游泳；不要在水中等水灌满车厢才逃。</p>
<p>• 不要自己开车去医院：胸痛、头晕、视物模糊、肢体无力或叫不醒者必须拨 120。</p>
</div>`
        },
        {
            id: 'car_fire',
            label: '车辆起火逃生',
            icon: '🚒',
            content: `<h4>🚒 车辆起火逃生</h4>

<div style="background:#eff6ff; border:2px solid #3b82f6; border-radius:8px; padding:12px 16px; margin:12px 0;">
<p style="margin:0;"><strong>一句话记住：</strong>靠边、熄火、全下车、远离 30 米、打 119；不自己灭火，不回去拿东西。</p>
<p style="margin:6px 0 0;"><strong>什么时候用：</strong>车辆冒烟、焦味、引擎盖冒火、电池冒白烟 / 起火，或碰撞后起火。</p>
</div>

<h5 style="color:#334155;">跟着做</h5>
<p><strong>01　尽快安全靠边、熄火</strong>　看到烟雾 / 焦味 / 火苗 / 仪表报警：打右转向灯，尽快靠边停在远离车流、建筑、加油站的地方；停稳后熄火（若一键启动按一次 / 长按，按车型）。不要为了开到修理厂继续行驶。</p>
<p><strong>02　所有人立即下车</strong>　边解安全带边喊"快下车！"先帮儿童、老人、行动不便者；宠物也带下车。不要先拿包、手机、钱包、电子产品；不要管车。后排有儿童必须确认一起出来。</p>
<p><strong>03　远离车辆、上风处报警</strong>　远离到至少约 30 米（100 英尺），最好上风 / 上坡，远离车道、建筑、树下和加油站；让其他人也远离。拨打 119，说清：车辆类型（燃油 / 混动 / 纯电 / 燃气）、位置、是否有人被困、火 / 烟从哪里冒出、车牌。若有人受伤再拨 120；交通事故拨 122。</p>
<p><strong>04　不要打开引擎盖 / 后备箱</strong>　冒烟或有火时不要掀引擎盖 / 后备箱查看，空气涌入会让火突然变大，热气和火焰会扑向你的脸。USFA 明确建议：不要自行扑救，不要返回燃烧的车辆，立即报警并在安全距离等待。</p>
<p><strong>05　如果有人被卡 / 无法解开</strong>　先尝试解安全带、开其他车门 / 侧窗；用安全锤敲侧窗角（见车辆事故逃生手册），从远离火 / 烟的一侧或破窗逃生。叫孩子名字确认位置，不要回后排深处找物。同时持续向 119 报"有人被困"。若无法靠近，不要让自己被火 / 烟烧伤；到安全处等消防，并告诉救援人员准确位置。</p>
<p><strong>06　车内已有浓烟</strong>　尽量低姿贴近地面（热烟向上聚集），用衣物 / 湿布遮住口鼻，只为了穿过烟尽快到出口；湿布不能过滤一氧化碳，不要为找水 / 打湿毛巾耽误。不深呼吸、不回去。</p>
<p><strong>07　衣服着火</strong>　立即停下、倒地、用手护住脸，左右翻滚压灭火焰；旁人用厚外套 / 毯子包住压灭。不要跑，跑动会助燃。之后用流动凉水冲伤处至少 20 分钟，覆盖干净敷料，按烧烫伤处理，拨 120。</p>
<p><strong>08　离开后</strong>　到安全上风处，清点人数 / 宠物；有烟雾吸入或烧伤，即使看起来轻也要评估：声音嘶哑、咳嗽、口鼻黑灰、呼吸困难、胸痛、头晕、意识改变立即 120。不要让任何人回到车旁，电动车电池可能复燃 / 释放有毒气体；听消防指挥。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些不要做</h5>
<p>• 不要自行用灭火器扑救车辆火灾；不要返回取手机 / 钱包 / 孩子玩具（人先全部出来，孩子必须一起带出）。</p>
<p>• 不要打开冒烟 / 起火的引擎盖或后备箱；不要在车辆附近吸烟 / 点火；不要围观。</p>
<p>• 不要穿化纤衣物靠近火；人体着火不要奔跑；不要用冰、牙膏、油处理烧伤。</p>
<p>• 不要让儿童 / 老人 / 宠物单独留在车内或车旁；不要停在加油站 / 隧道附近后留在车里躲。</p>
<p>• 电动车 / 混动车电池火可能复燃并释放有毒气体：远离、告知 119 车型，不要触摸 / 拖拽破损线缆或用水浇电池。</p>
</div>`
        },
        {
            id: 'summer_car',
            label: '车内高温（儿童/宠物）处置',
            icon: '🥵',
            content: `<h4>🥵 车内高温（儿童 / 宠物）处置</h4>

<div style="background:#eff6ff; border:2px solid #3b82f6; border-radius:8px; padding:12px 16px; margin:12px 0;">
<p style="margin:0;"><strong>一句话记住：</strong>一分钟也别单独留；看到孩子 / 宠物独处车内，立刻救出并降温，同时打 120 / 兽医。</p>
<p style="margin:6px 0 0;"><strong>什么时候用：</strong>发现儿童或宠物被单独留在停放的车内；或担心 / 怀疑车内高温导致不适。</p>
</div>

<h5 style="color:#334155;">跟着做</h5>
<p><strong>01　预防：任何时候都不单独留</strong>　永远不要把孩子或宠物单独留在停放的车里，即使只离开一分钟、即使开着窗缝 / 遮阳挡 / 停在阴凉处。停车锁车，钥匙 / 遥控器放孩子拿不到的地方，告诉孩子车不是游乐场。带孩子下车时把包 / 手机放后排，养成回头检查后排的习惯；请托他人确认。宠物同理，不能留车内买菜 / 办事。</p>
<p><strong>02　看到孩子独处：马上行动，不围观</strong>　立即拨打 120/119 并说明"有孩子被锁在高温车内"，同时尝试打开车门；如果车没锁、孩子已经大汗淋漓、昏昏欲睡或叫不醒，立刻开门把孩子抱出来到阴凉通风处，不要等家长或警察先到。车门锁着、孩子痛苦或无法唤醒时，在保障自身安全的前提下用安全锤敲击离孩子最远的侧窗角破窗；可先请周围人一起找车主并报警。</p>
<p><strong>03　把孩子移到凉爽处、脱掉多余衣物</strong>　抱到阴凉 / 有空调处，或把空调开大；解开 / 脱掉外衣、尿布等束缚，但不要让孩子受凉发抖。不要抱着继续站在停车场晒太阳。</p>
<p><strong>04　快速降温</strong>　用凉 / 常温水打湿孩子的皮肤（毛巾擦拭、海绵蘸水、喷 / 浇在躯干四肢）；用扇子 / 风扇吹风；把冰袋 / 冷水毛巾用薄布包好放在脖子两侧、腋窝、腹股沟和胸腹等大血管经过处。不要自行用冰水浸泡或酒精擦浴；不要用退烧药代替降温。</p>
<p><strong>05　打 120、观察危险信号</strong>　即使孩子看起来好转，任何被留高温车内出现不适的孩子都应尽快由急救 / 急诊评估；出现叫不醒、胡言乱语、抽搐、呼吸异常、皮肤烫 / 无汗或大汗后突然停止出汗、心跳很快，立即 120。等待时持续看呼吸和意识；叫不醒且无正常呼吸按 CPR 与 AED 手册施救。</p>
<p><strong>06　喂水要谨慎</strong>　完全清醒、能自主吞咽的孩子可小口喝凉水 / 口服补液；嗜睡、抽搐、呕吐、叫不醒或吞咽差的孩子绝对不要灌水，头侧向一边防误吸。</p>
<p><strong>07　宠物被锁车内</strong>　先联系主人并立即拨打附近宠物急诊 / 急救兽医电话；若宠物已张口喘、流口水、站立不稳、牙龈暗红 / 发紫或叫不醒，马上找车主 / 开锁并把它移到阴凉空调处，必要时在安全前提下破窗。把宠物全身用常温凉水打湿（尤其颈背、腹股沟、腋下、脚垫），用风扇吹，提供少量水只限完全清醒时，尽快送宠物急诊。不要用冰水泡、不要强迫喝水、不要给人用退烧药。</p>
<p><strong>08　不要忘记其他乘客</strong>　停车场里也要检查后座、后备箱 / 宠物航空箱；儿童可能安静睡着，不哭不闹；宠物可能已瘫软无声。发现无反应者先按急症，同时报警。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些不要做</h5>
<p>• 不要认为开窗缝、遮阳挡、阴天、停在树下就安全；密闭车内升温很快，儿童体温调节差。</p>
<p>• 不要为了等家长回来、等开锁师傅或拍照取证而耽误救出；孩子生命优先。</p>
<p>• 破窗时选远离孩子 / 宠物的侧窗，遮住孩子头脸避免玻璃伤；不要砸前挡风玻璃（夹层玻璃难破且可能飞溅）。</p>
<p>• 不要给孩子或宠物用酒精擦浴、退烧药；不要自行把孩子浸入冰水，降温浸泡必须由急救人员指导并全程看护；不要给嗜睡 / 抽搐 / 呕吐者强行灌水。</p>
<p>• 不要只移出车却继续留在炎热停车场暴晒；要立刻降温并联系急救 / 兽医。</p>
<p>• 宠物降温不要用冰水，不要用人的退烧药（某些对猫毒性大）。</p>
</div>`
        },
        {
            id: 'winter_fall',
            label: '冰雪天防滑与跌倒判断',
            icon: '⛄',
            content: `<h4>⛄ 冰雪天防滑与跌倒判断</h4>

<div style="background:#eff6ff; border:2px solid #3b82f6; border-radius:8px; padding:12px 16px; margin:12px 0;">
<p style="margin:0;"><strong>一句话记住：</strong>小步慢走像企鹅；摔倒先别急着起，撞头、髋部痛、起不来就别硬撑。</p>
<p style="margin:6px 0 0;"><strong>什么时候用：</strong>雨雪、冻雨、结冰路面行走，或自己 / 他人滑倒后判断伤情。</p>
</div>

<h5 style="color:#334155;">跟着做</h5>
<p><strong>01　出门前：能不走就不走</strong>　看预警和路况，非必要不在结冰时段出门。必须出门：穿鞋底有深纹的防滑鞋 / 雪地靴，不穿光滑皮鞋；穿保暖分层衣物、戴手套帽子；手不要插兜，方便保持平衡；老人可用防滑手杖 / 冰爪，尽量有人陪同。</p>
<p><strong>02　选路：走"看得见、踩得实"的地方</strong>　走清扫过、撒了盐 / 砂子的路线，扶好栏杆 / 扶手；避开阴暗、背阴、桥面、大理石 / 瓷砖台阶、结霜的金属井盖和反光黑冰。上下楼一次扶稳，不边走边看手机；提物用手推车 / 背包，不双手抱满挡视线。</p>
<p><strong>03　企鹅步：短、慢、平</strong>　把步子缩小，脚掌尽量全脚掌着地，脚尖略向外，膝盖微屈，身体略向前，双臂自然张开保持平衡，速度放慢。上下台阶：一次一阶，先踩实再换脚。不要大步、不要急转身、不要跑着跨过结冰处。</p>
<p><strong>04　提前除冰</strong>　门前台阶、单元口、车库坡道撒融雪盐 / 防滑砂 / 猫砂；薄冰先敲碎再扫。不要往台阶泼水"冲干净"。</p>
<p><strong>05　自己快摔倒：保护头和躯干</strong>　别下意识伸手臂硬撑（容易手腕 / 前臂骨折）；尽量屈膝降低重心，收下巴、用手臂护住头脸，让屁股 / 大腿外侧等肉厚处先着地，顺势侧滚，不要直挺挺仰倒撞后脑。</p>
<p><strong>06　摔倒后：先停 10 秒，别马上爬起</strong>　先深呼吸，感觉有没有头晕、剧痛、出血、手脚麻木；轻轻动动手指脚趾，看四肢能不能动。若怀疑严重伤（见下条 / 红线），大声呼救，原地保暖，不要硬撑站起、不要让别人拉拽。</p>
<p><strong>07　没有红线时，慢慢起身</strong>　先翻到侧卧，再撑成手膝跪地；爬向稳固的椅子 / 台阶 / 墙；双手扶稳，把没受伤、力量好的脚踩平，慢慢蹬起，转身坐下。不要拉折叠椅 / 带轮椅子 / 护栏借力，先确认支撑物稳固。旁边有人时让其保护，不要猛拉手臂。</p>
<p><strong>08　起来后检查和处理</strong>　看看有没有肿胀、擦伤、活动受限；轻微软组织伤可休息、冷敷（用毛巾包冰袋 15～20 分钟，不要直接贴皮肤）、抬高，避免热敷和用力揉搓。仍不能正常走路、疼痛越来越重或肿胀明显：就医拍片。</p>
<p><strong>09　独居老人 / 独处者</strong>　出门带手机、告诉家人去向和预计返回时间；摔倒如果能动手机，立即联系家人 / 社区 / 120 并发送位置；不要怕麻烦而独自在家"躺一夜"。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些不要做</h5>
<p>• 不要为赶时间快走 / 跑；不要在结冰路面双手插兜、提重物、看手机。</p>
<p>• 不要用手掌硬撑地面（若已发生，检查手腕疼痛和肿胀）；不要仰面直摔撞后脑。</p>
<p>• 不要起来过猛或立刻热敷、揉药酒；不要让人拉拽受伤肢体。</p>
<p>• 老人跌倒后即使没有明显骨折，也不要忽视：头撞后、服药抗凝药、髋部 / 腹股沟痛、起不来、走路明显异常都要急诊。</p>
<p>• 不要自行判断"没骨折"；看不到的骨折、内出血可能需要 X 线 / CT。</p>
</div>`
        }
    ]
};
