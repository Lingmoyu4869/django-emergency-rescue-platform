// ============================================================
// 引导卡片数据文件（阶段1 v3 · 内容都在这一个文件里改）
// ------------------------------------------------------------
// 卡片结构说明：
//   group        : 分组（'rescue'=伤员急救 / 'evac'=事故逃生）
//   firstAction  : 第一件事（任何情况都要先做的）
//   steps        : 通用步骤（不管哪种情况都要做的）
//   choice       : 情况选择（可选）——出现"这种情况怎么办"的分岔口
//                   { question:'问题', options:[{id,label,icon}] }
//   branchSteps  : 每个选择对应的步骤（可选）{ [optionId]: [步骤...] }
//   resources    : 卡片级资料（可选）——整张卡通用的资料，显示在播放
//                   弹窗顶部，如"灭火器使用"这类逃生时不一定用得到的设施
//                    · 复用文件夹图鉴：
//                      { key:'extinguisher', btn:'🧯 灭火器使用',
//                        title:'灭火器使用', folderKey:'fire', folderId:'extinguisher' }
//                    · 自定义内容：
//                      { key:'my', btn:'📄 标题', title:'弹窗标题', html:'<p>…</p>' }
//                    · 占位待补充（html 留空显示"资料待补充"）：
//                      { key:'aed_guide', btn:'⚡ AED 使用图解', title:'AED 使用图解', html:'' }
//   callInfo     : 档案背书（可选）——用户选了应急档案后，第一步屏幕
//                   下方显示"120 报警"信息条。支持占位符：
//                     {{address}} 住址  {{contact}} 紧急联系人
//                     {{contactPhone}} 电话  {{bloodType}} 血型
//                     {{allergies}} 过敏史  {{age}} 年龄  {{name}} 姓名
//                   未选档案时不显示（第一步卡片主页文案不受影响）。
//   steps[].detail : 步骤级补充说明（可选）——步骤旁 ? 符号点击展开
//       · 复用文件夹图鉴 / · 自定义 html（同上格式，无 detail 显示"待补充"）
//   donts / stopSignal / source：禁忌、停手信号、内容来源
//
// 【⚠️ 待人工核对】所有 source 字段末尾都标注"待人工核对"。
//   涉及 CPR、海姆立克、止血带等高风险动作的内容，
//   请对照权威资料（AHA/红十字会等）逐条复核后再定稿。
//
// 【新增内容归位 · 全站单源映射】
//   可播放的分步引导卡（如蛇咬伤、中暑）     → 本文件 RESCUE_CARDS
//   操作技能/长文手册（如漂浮技巧、山林迷路） → folderContents.js folderConfig.guides
//   识别类图鉴（如植物、动物、工具）        → folderContents.js folderConfig.<主题key>
//   官方内容库单元/场景包目录索引           → official_catalog.js UNITS / PACKS
//   知识库「官方场景包」卡片                → knowledge.js KB_PACKS
//   卡片内 folderKey+folderId 指向 folderContents.js 的具体 id，改归类后要同步；
//   新增后跑 python manage.py check_content（自动核对断链并提示新内容归位）。
// ============================================================

const RESCUE_CARDS = {

    // ================= 1. 脑卒中（中风） =================
    stroke: {
        id: 'stroke',
        group: 'rescue',
        icon: '🧠',
        title: '脑卒中（中风）',
        subtitle: 'FAST 快速识别 · 越早送医效果越好',
        firstAction: '立即拨打 120（开免提），同时做 FAST 快速识别',
        // 档案背书：选了应急档案后，第一步屏幕自动带出住址和紧急联系人
        callInfo: '拨打 120 时报告：{{address}}；患者{{age}}，疑似脑卒中，需平卧转运；同时联系 {{contact}}（{{contactPhone}}）',
        // 卡片级资料位置（已预留：后期在 html 里填内容，或改用 folderKey/folderId 复用文件夹）
        resources: [
            {
                key: 'stroke_fast',
                btn: '🧠 FAST 识别 + 急救全文',
                title: '脑卒中 FAST 识别与急救指南',
                folderKey: 'guides',
                folderId: 'stroke_fast'
            }
        ],
        steps: [
            {
                title: 'F · 面部下垂',
                desc: '让患者笑一下，看嘴角是否歪斜、单侧脸是否麻木',
                detail: {
                    btn: '❓ FAST 是什么',
                    title: 'FAST 快速识别法',
                    html: `<p><strong>F（Face）面部：</strong>让患者笑一下，看嘴角是否歪斜、单侧脸是否麻木</p>
<p><strong>A（Arm）手臂：</strong>让患者平举双臂，看是否一侧手臂无力下垂</p>
<p><strong>S（Speech）言语：</strong>让患者说一句完整的话，看是否含糊不清、说不出来</p>
<p><strong>T（Time）时间：</strong>记录发病时间，立即拨打 120</p>
<p>⚠️ 三项中任何一项异常 = 高度怀疑中风，立即送医</p>`
                }
            },
            {
                title: 'A · 手臂无力',
                desc: '让患者平举双臂，看是否一侧手臂无力、往下掉'
            },
            {
                title: 'S · 言语不清',
                desc: '让患者说一句完整的话，看是否含糊不清或说不出'
            }
        ],
        choice: {
            question: 'FAST 识别结果怎么样？',
            options: [
                { id: 'fast_yes', label: '有异常，疑似中风', icon: '🚨' },
                { id: 'fast_no', label: '无异常，继续观察', icon: '👀' }
            ]
        },
        branchSteps: {
            fast_yes: [
                {
                    title: '记录发病时间',
                    desc: '问清 / 记下症状开始的时间，交给 120 医生决定治疗方案',
                    detail: {
                        btn: '❓ 为什么记时间',
                        title: '发病时间的重要性',
                        html: `<p>溶栓治疗有严格<strong>时间窗</strong>（通常发病后 4.5 小时内）</p>
<p>① 记下患者"最后正常"的时间点</p>
<p>② 无法确认的，按"被发现异常"的时间算</p>
<p>③ 发病时间直接决定能否溶栓 / 取栓</p>`
                    }
                },
                {
                    title: '平卧等待救援',
                    desc: '让患者平躺，头偏向一侧（防呕吐窒息），解开衣领',
                    detail: {
                        btn: '❓ 正确体位',
                        title: '等待救援体位',
                        html: `<p>① 患者平躺，<strong>头偏向一侧</strong>，防止呕吐物堵塞气道</p>
<p>② 解开衣领、腰带，保持呼吸通畅</p>
<p>③ 不要扶患者坐起、站立、行走（加重脑损伤）</p>
<p>④ 有假牙的取下假牙</p>`
                    }
                },
                {
                    title: '禁食禁药',
                    desc: '不要喂水、喂药（降压药、阿司匹林都可能加重病情）',
                    detail: {
                        btn: '❓ 为什么不能喂药',
                        title: '为什么禁食禁药',
                        html: `<p>① 脑卒中分<strong>出血性</strong>和<strong>缺血性</strong>两种，吃错药后果严重</p>
<p>② 盲目喂<strong>降压药</strong>可能使脑部供血更差</p>
<p>③ 盲目喂<strong>阿司匹林</strong>在脑出血时会加重出血</p>
<p>④ 吞咽困难时喂食喂水易呛入气管</p>
<p>✅ 交给医生判断，现场不喂任何东西</p>`
                    }
                }
            ],
            fast_no: [
                {
                    title: '继续观察',
                    desc: '让患者休息，若出现口齿不清、单侧无力等新异常，立即再拨打 120'
                }
            ]
        },
        donts: [
            '不要喂水、喂食物、喂任何药（阿司匹林、降压药可能加重病情）',
            '不要摇晃患者、掐人中',
            '不要用"扎手指放血"等偏方',
            '不要等"睡一觉看看"——疑似即送医',
            '不要扶患者站立行走'
        ],
        stopSignal: [
            '120 到场 / 已送医',
            '专业医务人员接手'
        ],
        source: '中国卒中学会；国家卫健委脑防委《脑卒中识别与救治》（待人工核对）'
    },

    // ================= 2. 气道梗阻（噎住） =================
    choking: {
        id: 'choking',
        group: 'rescue',
        icon: '🫁',
        title: '气道梗阻（噎住）',
        subtitle: '4分钟内解除 · 海姆立克急救法',
        firstAction: '先判断：能说话、能咳嗽吗？能 → 鼓励用力咳；不能 → 立即施救',
        resources: [
            {
                key: 'heimlich_guide',
                btn: '🤝 海姆立克手法图解',
                title: '气道异物梗阻（海姆立克）急救指南',
                folderKey: 'guides',
                folderId: 'heimlich'
            }
        ],
        choice: {
            question: '你现在的情况？',
            options: [
                { id: 'help_other', label: '我要救别人', icon: '🤝' },
                { id: 'self_choke', label: '我自己噎住了', icon: '🧍' }
            ]
        },
        branchSteps: {
            help_other: [
                {
                    title: '判断梗阻程度',
                    desc: '说不出话 / 无法咳嗽 / 呼吸费力 = 完全梗阻，立即施救',
                    detail: {
                        btn: '❓ 怎么判断',
                        title: '梗阻程度判断',
                        html: `<p><strong>部分梗阻：</strong>能说话、能咳嗽 → 鼓励患者用力咳嗽，不要拍背干扰</p>
<p><strong>完全梗阻：</strong>说不出话、无法咳嗽、面色发紫、双手掐脖子 → 立即用海姆立克法</p>`
                    }
                },
                {
                    title: '海姆立克冲击',
                    desc: '站背后环抱腰部，拳眼在肚脐上方两横指，快速向内上方冲击',
                    detail: {
                        btn: '❓ 正确手法',
                        title: '海姆立克手法',
                        html: `<p>① 站在患者背后，双脚分开站稳</p>
<p>② 双臂环抱其腰部，一手握拳，<strong>拳眼（拇指侧）对准肚脐上方两横指处</strong></p>
<p>③ 另一手包住拳头</p>
<p>④ <strong>快速向内、向上</strong>冲击腹部，像"要把人提起来"</p>
<p>⑤ 连续冲击 <strong>5 次</strong>，观察异物是否排出</p>`
                    }
                },
                {
                    title: '重复冲击',
                    desc: '异物未排出就继续冲击，直到排出或患者昏迷'
                },
                {
                    title: '孕妇 / 肥胖者',
                    desc: '改为冲击胸部（胸骨下半部），避开腹部',
                    detail: {
                        btn: '❓ 胸部冲击',
                        title: '孕妇/肥胖者施救',
                        html: `<p>① 站背后，拳头放在<strong>胸骨下半部</strong>（两乳头连线中点）</p>
<p>② 另一手包住拳头，<strong>快速向后</strong>冲击</p>
<p>③ 腹部受压对孕妇和肥胖者有风险，一律改用胸部冲击</p>`
                    }
                },
                {
                    title: '昏迷倒地处理',
                    desc: '放平在地 → 看口腔清理可见异物 → 立即开始心肺复苏',
                    detail: {
                        btn: '❓ 昏迷怎么做',
                        title: '昏迷后处理',
                        html: `<p>① 小心将患者平放地上</p>
<p>② 开放气道，检查口腔，<strong>只清理肉眼可见的异物</strong></p>
<p>③ 立即开始<strong>心肺复苏</strong>（按压 30 次 + 吹气 2 次）</p>
<p>④ 每次吹气前再检查口腔有无异物被顶出</p>`
                    }
                }
            ],
            self_choke: [
                {
                    title: '椅背 / 桌沿自救',
                    desc: '用椅背 / 桌沿顶住上腹部，身体快速向前下方用力压',
                    detail: {
                        btn: '❓ 自救方法',
                        title: '独自噎住自救',
                        html: `<p>① 找一把有靠背的椅子</p>
<p>② 把<strong>上腹部</strong>对准椅背顶部，用力快速向前下方冲击</p>
<p>③ 或自己握拳顶住上腹，另一手压在拳上用力向内上方冲击</p>
<p>④ 同时立即拨打 120（如果还能打电话）</p>`
                    }
                },
                {
                    title: '立即拨打120',
                    desc: '自救同时拨打 120 开免提，说明噎住情况和地址'
                }
            ]
        },
        donts: [
            '不要用手伸进喉咙掏（会把异物推得更深）',
            '不要喂水、喂食物',
            '清醒且能咳嗽时，不要反复用力拍背干扰咳嗽',
            '不要倒立（无效且危险）'
        ],
        stopSignal: [
            '异物排出，患者能说话、正常呼吸',
            '患者昏迷（立即转为心肺复苏）'
        ],
        source: 'AHA 2020 气道异物急救；中国红十字会（待人工核对）'
    },

    // ================= 3. 大出血（止血） =================
    bleeding: {
        id: 'bleeding',
        group: 'rescue',
        icon: '🩸',
        title: '大出血（止血）',
        subtitle: '严重出血数分钟可致命 · 先按压后包扎',
        firstAction: '立即拨打120，同时用干净布料（衣服/毛巾）用力压住伤口',
        // 档案背书：120 报警时自动带出住址和紧急联系人
        callInfo: '拨打 120 时报告：{{address}}；并联系 {{contact}}（{{contactPhone}}）',
        resources: [
            {
                key: 'bandage_guide',
                btn: '🩹 包扎止血图解',
                title: '伤口止血与绷带包扎急救指南',
                folderKey: 'guides',
                folderId: 'bleeding'
            }
        ],
        steps: [
            {
                title: '直接用力按压',
                desc: '干净布或衣物垫在伤口上，双手用力持续压，不要频繁揭开看',
                detail: {
                    btn: '❓ 按压要点',
                    title: '直接按压止血',
                    html: `<p>① 用干净布料（衣服、毛巾、纱布）<strong>直接盖住伤口</strong></p>
<p>② <strong>双手用力持续按压</strong>出血点</p>
<p>③ 不要频繁揭开查看（会破坏刚形成的血凝块）</p>
<p>④ 没有布就用<strong>手掌直接压</strong>，比不压好</p>`
                }
            },
            {
                title: '加压包扎',
                desc: '布料缠绕包扎伤口，若血渗出，在上面加布继续压，不要拆开'
            },
            {
                title: '刺入物不拔出',
                desc: '刀、玻璃、树枝扎入体内 → 不要拔出，用布固定周围',
                detail: {
                    btn: '❓ 为什么不拔',
                    title: '刺入物处理',
                    html: `<p>刺入物在体内有<strong>堵塞伤口的作用</strong>，拔出会导致瞬间大出血</p>
<p>① 不要拔出、不要移动刺入物</p>
<p>② 用布卷 / 衣物在<strong>周围垫高固定</strong>，防止晃动</p>
<p>③ 尽快送医由专业处理</p>`
                }
            }
        ],
        choice: {
            question: '伤口在哪里？',
            options: [
                { id: 'limb', label: '四肢出血', icon: '💪' },
                { id: 'torso', label: '躯干 / 头部出血', icon: '🫀' }
            ]
        },
        branchSteps: {
            limb: [
                {
                    title: '抬高伤肢',
                    desc: '无骨折时，把受伤肢体抬高到高于心脏的位置',
                    detail: {
                        btn: '❓ 为什么抬高',
                        title: '抬高伤肢的作用',
                        html: `<p>抬高受伤肢体使其高于心脏，利用重力减少流向伤口的血液，<strong>减缓出血</strong></p>
<p>⚠️ 怀疑有骨折时<strong>不要移动</strong>肢体</p>`
                    }
                },
                {
                    title: '止血带（按压不住时）',
                    desc: '宽布条扎在伤口近心端5~7cm，拧紧到出血停止，记录时间',
                    detail: {
                        btn: '❓ 止血带用法',
                        title: '止血带正确用法',
                        html: `<p>① 仅用于<strong>四肢</strong>大出血且按压止不住时</p>
<p>② 用<strong>宽布条 / 三角巾</strong>（不用细绳铁丝，会割伤）</p>
<p>③ 扎在伤口<strong>近心端 5~7 cm</strong>（靠近身体一侧）</p>
<p>④ 用木棍 / 笔绞紧，直到<strong>出血停止</strong></p>
<p>⑤ <strong>记录扎上的时间</strong>，交给救援人员</p>
<p>⑥ 扎好后<strong>不轻易放松</strong>（等待专业处理）</p>`
                    }
                }
            ],
            torso: [
                {
                    title: '持续按压不松手',
                    desc: '躯干 / 头部出血不能上止血带，只能持续用力按压，直到救援到场'
                }
            ]
        },
        donts: [
            '不要用细绳、铁丝勒扎（损伤神经血管）',
            '不要撒泥土、香灰、面粉等粉末',
            '不要拔出刺入伤口的物体',
            '不要把流出的组织塞回或自行处理'
        ],
        stopSignal: [
            '出血得到控制（不再持续涌血）',
            '专业救援人员接手'
        ],
        source: '中国红十字会；止血带民用规范（TCCC原则，待人工核对）'
    },

    // ================= 4. 火灾逃生 =================
    fire: {
        id: 'fire',
        group: 'evac',
        icon: '🔥',
        title: '火灾逃生',
        subtitle: '烟雾是头号杀手 · 低姿快逃',
        firstAction: '立即拨打119（说清地址、火情、被困人数），同时判断火势大小',
        // 档案背书：119 报警时自动带出住址和紧急联系人
        callInfo: '拨打 119 说清：地址 {{address}}、火情、被困人数；同时联系 {{contact}}（{{contactPhone}}）',
        // 卡片级资料：逃生时不一定用得上、但火灾场景通用的设施
        resources: [
            {
                key: 'extinguisher',
                btn: '🧯 灭火器使用',
                title: '灭火器使用（提·拔·握·压）',
                folderKey: 'fire',
                folderId: 'extinguisher'
            }
        ],
        steps: [
            {
                title: '判断火势',
                desc: '小火（垃圾桶/纸篓级）可尝试扑灭；大火（超1米、蔓延快）立即逃生'
            },
            {
                title: '门把手测试',
                desc: '开门前用手背摸门把手和门缝，烫手=门外大火，不要开门',
                detail: {
                    btn: '❓ 测试方法',
                    title: '门把手测试法',
                    html: `<p>① 用<strong>手背</strong>（对热更敏感）触摸门把手和门缝</p>
<p>② <strong>烫手</strong>：门外有火，不要开门，退回封堵门缝等待救援</p>
<p>③ 不烫：缓慢开门，先探头观察烟雾火势，再决定</p>`
                }
            }
        ],
        choice: {
            question: '门把手烫手 / 门外有浓烟，能出门吗？',
            options: [
                { id: 'can_leave', label: '不烫，能出门逃生', icon: '🏃' },
                { id: 'trapped', label: '烫手 / 出不去，被困室内', icon: '🚪' }
            ]
        },
        branchSteps: {
            can_leave: [
                {
                    title: '逃生走楼梯',
                    desc: '绝对不要乘电梯！走楼梯，靠右快速下楼',
                    detail: {
                        btn: '❓ 为什么不乘电梯',
                        title: '火灾为什么不能乘电梯',
                        html: `<p>① 火灾可能<strong>断电</strong>，电梯会停困人</p>
<p>② 电梯井是<strong>烟囱效应</strong>通道，浓烟会迅速灌入</p>
<p>③ 电梯内无法获知楼层火情</p>
<p>✅ 一律走楼梯，若楼梯被烟火封锁，退回房间固守</p>`
                    }
                },
                {
                    title: '低姿逃生',
                    desc: '弯腰或匍匐前进，用湿毛巾捂住口鼻',
                    detail: {
                        btn: '❓ 防烟要点',
                        title: '浓烟逃生要点',
                        html: `<p>① 烟雾向上飘，<strong>距地面 30~60 厘米</strong>空气相对较好</p>
<p>② 湿毛巾叠 <strong>3~4 层</strong>捂住口鼻，拧到不滴水</p>
<p>③ 没有水就用干毛巾、衣物代替</p>
<p>④ 沿墙低姿前进，方便找到出口</p>`
                    }
                },
                {
                    title: '身上着火',
                    desc: '立即"停、躺、滚"：停下 → 躺倒 → 捂住脸左右滚动',
                    detail: {
                        btn: '❓ 停躺滚要领',
                        title: '身上着火自救',
                        html: `<p>① <strong>停</strong>：停下脚步，不要奔跑（风会助燃）</p>
<p>② <strong>躺</strong>：立即躺倒在地</p>
<p>③ <strong>滚</strong>：双手捂住脸部，左右来回滚动压灭火焰</p>
<p>④ 旁人可用厚衣服、毯子覆盖灭火</p>`
                    }
                }
            ],
            trapped: [
                {
                    title: '封门缝、泼水降温',
                    desc: '关门 → 湿布塞门缝 → 向门窗泼水降温，延缓火势',
                    detail: {
                        btn: '❓ 被困怎么办',
                        title: '被困房间自救',
                        html: `<p>① 关紧门窗，用湿毛巾/衣物<strong>塞住门缝</strong></p>
<p>② 向门窗泼水降温，延缓火势</p>
<p>③ 在窗边用<strong>鲜艳衣物、手电筒</strong>发出求救信号</p>
<p>④ 卫生间有水源，是较好避难所，但<strong>不要躲浴缸</strong>（可能被困）</p>`
                    }
                },
                {
                    title: '窗边求救',
                    desc: '窗边挥鲜艳衣物 / 手电筒发信号，高声呼救但不盲目跳楼',
                    detail: {
                        btn: '❓ 跳楼注意',
                        title: '高层跳楼危险',
                        html: `<p>① 3 层以下可尝试<strong>床单结绳</strong>逃生</p>
<p>② <strong>4 层以上不要跳楼</strong>，等待消防云梯救援</p>
<p>③ 跳楼生还率极低，除非火已烧到房间且无路可退</p>`
                    }
                }
            ]
        },
        donts: [
            '不要乘电梯',
            '不要返回火场取财物',
            '4层以上不要盲目跳楼',
            '浓烟中不要直立行走',
            '不要用水扑灭油锅火 / 电器火'
        ],
        stopSignal: [
            '已到达安全地带',
            '消防人员到场接管',
            '火势被完全控制'
        ],
        source: '消防救援局公开逃生指南（待人工核对）'
    },

    // ================= 5. 地震避险 =================
    earthquake: {
        id: 'earthquake',
        group: 'evac',
        icon: '🌍',
        title: '地震避险',
        subtitle: '黄金12秒 · 伏地、遮挡、手抓牢',
        firstAction: '晃动开始，立即"伏地、遮挡、手抓牢"，不要往外跑',
        resources: [],
        steps: [
            {
                title: '伏地遮挡手抓牢',
                desc: '就近躲到坚固桌下 / 床边三角区，双手护头，抓牢固定物',
                detail: {
                    btn: '❓ 正确姿势',
                    title: '地震避险姿势',
                    html: `<p>① <strong>伏地</strong>：降低重心，避免被震倒</p>
<p>② <strong>遮挡</strong>：躲到<strong>坚固桌子下方</strong>或床旁三角区，用枕头/书包护住头颈</p>
<p>③ <strong>手抓牢</strong>：抓住桌腿等固定物，防止被甩动</p>
<p>④ 远离窗户、吊灯、书架、高大家具（最易砸伤人）</p>`
                }
            },
            {
                title: '不同位置应对',
                desc: '卧室→滚到床边护头；客厅→躲桌下；卫生间→靠墙角',
                detail: {
                    btn: '❓ 各位置怎么做',
                    title: '不同位置避险',
                    html: `<p><strong>卧室：</strong>滚到床边（床旁三角区），护住头，不要站床底</p>
<p><strong>客厅：</strong>躲坚固桌下抓牢桌腿，远离电视、玻璃茶几</p>
<p><strong>卫生间：</strong>空间小较安全，躲墙角，远离镜子</p>
<p><strong>厨房：</strong>来得及先关燃气，远离橱柜冰箱</p>
<p><strong>电梯：</strong>按下所有楼层，停后立即离开，不强行扒门</p>`
                }
            }
        ],
        choice: {
            question: '晃动停止后，你能撤离吗？',
            options: [
                { id: 'can_evac', label: '能，可以撤离', icon: '🚶' },
                { id: 'buried', label: '不能，被困废墟', icon: '🧱' }
            ]
        },
        branchSteps: {
            can_evac: [
                {
                    title: '检查伤情走楼梯',
                    desc: '晃动完全停止后 → 检查自己和周围人伤情 → 走楼梯撤离',
                    detail: {
                        btn: '❓ 撤离要点',
                        title: '震后撤离',
                        html: `<p>① 晃动<strong>完全停止</strong>后再行动（小心余震）</p>
<p>② 走楼梯，<strong>不乘电梯</strong></p>
<p>③ 用书包/枕头护头，注意碎玻璃和坠落物</p>
<p>④ 关闭燃气、电源总开关（如安全）</p>
<p>⑤ 到空旷安全集合点，不靠近建筑</p>`
                    }
                }
            ],
            buried: [
                {
                    title: '保存体力',
                    desc: '不要大喊大叫（消耗体力、吸入粉尘），保持安静节省体力',
                    detail: {
                        btn: '❓ 被困怎么求救',
                        title: '被困废墟求救',
                        html: `<p>① <strong>不要大喊大叫</strong>（消耗体力、吸入粉尘）</p>
<p>② 用石头、管道<strong>敲击</strong>发声，节奏"三短一长"</p>
<p>③ 用手帕、衣物<strong>捂住口鼻</strong>防粉尘</p>
<p>④ 听到人声再回应，平时保持安静节省体力</p>`
                    }
                },
                {
                    title: '敲击发信号',
                    desc: '用石头、管道有节奏敲击（三短一长），听到人声再回应'
                }
            ]
        },
        donts: [
            '不要跳楼',
            '不要躲门框下（现代门框不承重）',
            '不要立即往外冲（被掉落物砸伤）',
            '不要乘电梯',
            '不要躲床底下（可能被压住）'
        ],
        stopSignal: [
            '晃动完全停止且已到安全地带',
            '救援人员到达'
        ],
        source: '中国地震局；国家减灾委（待人工核对）'
    },

    // ================= 6. 溺水 =================
    drowning: {
        id: 'drowning',
        group: 'evac',
        icon: '🌊',
        title: '溺水',
        subtitle: '先判断清醒还是昏厥 · 再分情况处理',
        firstAction: '不要慌乱！先判断落水者是否清醒：能回应、会挣扎 = 清醒；没反应、漂着不动 = 昏厥',
        // 档案背书：120 报警时自动带出住址和紧急联系人
        callInfo: '拨打 120 时报告：{{address}} 附近有人溺水；并联系 {{contact}}（{{contactPhone}}）',
        resources: [
            {
                key: 'floating',
                btn: '🏊 漂浮技巧',
                title: '水上漂浮技巧（仰漂 / 水母漂 / 指挥漂浮）',
                folderKey: 'guides',
                folderId: 'floating'
            },
            {
                key: 'cpr_aed',
                btn: '❤️ CPR 与 AED · 🧒 儿童版在文末',
                title: 'CPR 与 AED 急救指南（🧒 儿童版在文末，请务必看到最后）',
                folderKey: 'guides',
                folderId: 'cpr_aed'
            }
        ],
        choice: {
            question: '落水者现在是清醒，还是昏厥？',
            options: [
                { id: 'conscious', label: '清醒：能回应、在挣扎扑腾', icon: '😰' },
                { id: 'unconscious', label: '昏厥：没反应、漂着不动', icon: '😵' }
            ]
        },
        branchSteps: {
            conscious: [
                {
                    title: '大声呼救并拨打120',
                    desc: '先保证自己的安全：水性不好绝不贸然下水；同时寻找绳子、空瓶、木板、长杆'
                },
                {
                    title: '指挥他保持漂浮',
                    desc: '喊：别慌！别乱扑腾！放松往后仰、手张开——越挣扎越下沉',
                    detail: {
                        btn: '❓ 指挥 / 自己保持漂浮',
                        title: '漂浮技巧详解',
                        folderKey: 'guides',
                        folderId: 'floating'
                    }
                },
                {
                    title: '抛漂浮物给他',
                    desc: '瓶子、泡沫、木板、救生圈、长竿都可以，先让他稳住不呛水'
                },
                {
                    title: '拉近岸边',
                    desc: '用长杆、树枝、衣物把他拉近；重心压低，小心别被拖下水'
                },
                {
                    title: '上岸后保暖观察',
                    desc: '盖干衣物保暖；若出现呛咳加重、气促、口唇发紫、嗜睡，立即送医',
                    detail: {
                        btn: '❓ 为什么还要送医',
                        title: '警惕"二次溺水"',
                        html: `<p>溺水获救后，吸入的水可能在数小时到 72 小时内引发<strong>迟发性肺水肿（"二次溺水"）</strong></p>
<p>① 出现咳嗽加重、胸闷气促、口唇发紫、发热嗜睡 → 立即就医</p>
<p>② 即使当时看起来没事，也建议观察 24 小时</p>`
                    }
                }
            ],
            unconscious: [
                {
                    title: '呼救120，安全优先',
                    desc: '不会游泳绝不贸然下水：先抛漂浮物、用长杆把人弄到岸边，或大声呼救找水性好的人帮忙',
                    detail: {
                        btn: '❓ 施救原则',
                        title: '为什么不能贸然下水',
                        html: `<p>溺水者会本能地<strong>抓住任何东西</strong>，包括施救者，极易造成<strong>双人溺水</strong></p>
<p>✅ 正确顺序：</p>
<p>① 大声呼救，拨打 120</p>
<p>② 先抛<strong>漂浮物</strong>给溺水者（瓶子、木板、泡沫、救生圈）让他稳住</p>
<p>③ 用长竿、树枝、衣物拉近</p>
<p>④ 受过训练且有把握才下水，从<strong>背后</strong>接近</p>`
                    }
                },
                {
                    title: '救上岸：平放并清理口鼻',
                    desc: '仰卧在硬地，迅速清除口鼻腔泥沙、水草、呕吐物，开放气道',
                    detail: {
                        btn: '❓ 溺水CPR要点',
                        title: '溺水与普通CPR的差别',
                        html: `<p>溺水CPR与普通CPR的差别：</p>
<p>① 先清理口腔异物，<strong>开放气道</strong></p>
<p>② 先给 <strong>2 次人工呼吸</strong>（吹气时捏住鼻子）</p>
<p>③ 再按压：30 次按压 + 2 次吹气，交替进行</p>
<p>④ 不要因"控水"耽误时间（现代指南不推荐控水）</p>
<p>📖 完整按压 / AED 操作（🧒 儿童版在文末）见本卡顶部「❤️ CPR 与 AED · 儿童版在文末」按钮</p>`
                    }
                },
                {
                    title: '判断呼吸（10秒内）',
                    desc: '看胸部起伏、听呼吸声、感觉气流；无呼吸或只有喘息 → 立即开始CPR'
                },
                {
                    title: '尽快使用 AED',
                    desc: 'AED 一到立即开机贴电极片（先擦干胸口水渍），按语音提示操作；电击后立刻继续按压'
                },
                {
                    title: '恢复呼吸：侧卧保暖送医',
                    desc: '侧卧位防呕吐窒息，盖衣物保暖；没有恢复则持续 CPR，直到 120 / 专业救援接手'
                }
            ]
        },
        donts: [
            '不要拼命挣扎（会加速下沉）',
            '施救者不要盲目下水（不会游泳绝不贸然下水）',
            '清醒的落水者不要抓住施救者不放',
            '不要脱衣服（衣服缝隙的空气有浮力）',
            '不要倒挂控水、不要因控水耽误CPR'
        ],
        stopSignal: [
            '已上岸且恢复呼吸意识（仍需送医观察 24 小时）',
            '专业救援人员 / 120 接手'
        ],
        source: '中国红十字会溺水救援指南 + 页面级资料《CPR与AED急救指南》（待人工核对）'
    },

    // ================= 7. 触电 =================
    electric: {
        id: 'electric',
        group: 'evac',
        icon: '⚡',
        title: '触电',
        subtitle: '先断电再救人 · 高压线落地要跳离',
        firstAction: '不要碰触电者！先判断现场电源类型',
        // 档案背书：报警时自动带出住址和紧急联系人
        callInfo: '拨打 119/120 时报告：{{address}} 附近发生触电；并联系 {{contact}}（{{contactPhone}}）',
        resources: [
            {
                key: 'cpr_aed',
                btn: '❤️ CPR 与 AED · 🧒 儿童版在文末',
                title: 'CPR 与 AED 急救指南（🧒 儿童版在文末，请务必看到最后）',
                folderKey: 'guides',
                folderId: 'cpr_aed'
            }
        ],
        choice: {
            question: '现场是哪种情况？',
            options: [
                { id: 'low_volt', label: '家用低压电（220V）', icon: '🏠' },
                { id: 'high_volt', label: '高压线落地', icon: '⚠️' }
            ]
        },
        branchSteps: {
            low_volt: [
                {
                    title: '断电 / 挑开电线',
                    desc: '关总闸，或用干燥木棍 / 塑料管挑开电线',
                    detail: {
                        btn: '❓ 绝缘要点',
                        title: '安全脱离电源',
                        html: `<p>① 首选：关闭<strong>电源总开关</strong></p>
<p>② 用<strong>干燥木棍、竹竿、塑料管</strong>挑开电线</p>
<p>③ 施救者站在<strong>干燥木板 / 橡胶垫</strong>上，穿干燥鞋</p>
<p>④ <strong>严禁</strong>用金属工具、湿木棍、徒手</p>`
                    }
                },
                {
                    title: '脱离后查呼吸心跳',
                    desc: '无呼吸 / 无反应 → 立即心肺复苏',
                    detail: {
                        btn: '❓ 触电后CPR',
                        title: '触电后心肺复苏',
                        html: `<p>① 确认已<strong>脱离电源</strong>再接触伤者</p>
<p>② 无呼吸无反应 → 立即<strong>胸外按压</strong>（与普通CPR相同：30:2）</p>
<p>③ 有呼吸 → <strong>侧卧位</strong>，保持气道通畅</p>
<p>④ 不要随意移动（可能有骨折）</p>`
                    }
                },
                {
                    title: '处理电击烧伤',
                    desc: '入口 + 出口两处烧伤，用干净纱布覆盖，不涂任何药',
                    detail: {
                        btn: '❓ 烧伤处理',
                        title: '电击烧伤处理',
                        html: `<p>电流有<strong>入口和出口</strong>两处烧伤（入口小、出口大）</p>
<p>① 用干净纱布或衣物<strong>覆盖伤口</strong></p>
<p>② <strong>不要</strong>涂牙膏、酱油、药膏</p>
<p>③ 不要挑破水泡</p>
<p>④ 立即送医</p>`
                    }
                }
            ],
            high_volt: [
                {
                    title: '单脚跳离10米',
                    desc: '单脚跳或双脚并拢跳离至少10米，不要奔跑',
                    detail: {
                        btn: '❓ 跨步电压',
                        title: '高压线落地逃生',
                        html: `<p>高压线落地后，地面会形成<strong>跨步电压</strong></p>
<p>① <strong>双脚并拢跳离</strong>，或单脚跳，至少 <strong>10 米</strong></p>
<p>② <strong>不要奔跑</strong>（两脚跨步电压差更大）</p>
<p>③ 车上压到电线：<strong>留在车内</strong>，拨打119，等待断电</p>`
                    }
                },
                {
                    title: '车被压线：留在车内',
                    desc: '车辆压到高压线 → 不要下车，留在车内拨打119等待断电'
                },
                {
                    title: '脱离后处理',
                    desc: '安全脱离后检查呼吸心跳，无呼吸→CPR；处理电击烧伤并送医'
                }
            ]
        },
        donts: [
            '不要徒手拉触电者',
            '不要用金属工具挑电线',
            '不要站在潮湿地面施救',
            '不要以为低压电不致命（220V足以致死）',
            '触电后没症状不去医院（可能有内伤）'
        ],
        stopSignal: [
            '已脱离电源且呼吸心跳正常',
            '120 到场'
        ],
        source: '电力安全规程；中国红十字会（待人工核对）'
    },

    // ================= 8. 烧烫伤 =================
    burn: {
        id: 'burn',
        group: 'rescue',
        icon: '🧊',
        title: '烧烫伤',
        subtitle: '冲 · 脱 · 盖 · 送',
        firstAction: '立即用流动冷水冲洗伤口 15~20 分钟',
        // 档案背书：需送医时自动带出住址和紧急联系人
        callInfo: '如伤势重需送医，告知急救人员：{{address}}；并联系 {{contact}}（{{contactPhone}}）',
        resources: [
            {
                key: 'burn_guide',
                btn: '🧊 烧烫伤与吸入性损伤图解',
                title: '烧烫伤与吸入性损伤处理图解',
                html: `<h4>🧊 烧烫伤与吸入性损伤</h4>

<div style="background:#eff6ff; border:2px solid #3b82f6; border-radius:8px; padding:12px 16px; margin:12px 0;">
<p style="margin:0;"><strong>一句话记住：</strong>冲冷水至少 20 分钟；不抹牙膏酱油，不挑水疱。</p>
<p style="margin:6px 0 0;"><strong>什么时候用：</strong>火焰、热水、蒸汽、热油、电击、化学品导致的烧烫伤；车辆起火等火场之后。</p>
</div>

<h5 style="color:#334155;">跟着做</h5>
<p><strong>01　先离开危险源</strong>　衣服着火：立即停下、倒地、用手护脸，左右翻滚压灭火焰；旁人用厚毯 / 外套盖住压灭。不要奔跑。</p>
<p><strong>02　冷水冲洗</strong>　用流动的自来水持续冲洗伤处至少 20 分钟（中国红十字会常用 15～20 分钟；范围大或深伤尽快在降温同时呼叫 120）。不要用冰水 / 冰块直接敷。</p>
<p><strong>03　脱下未粘连的衣物和饰品</strong>　一边冲水一边轻轻脱掉或剪开烧伤部位周围的衣服，取下手表、戒指、手镯；已经粘在伤口上的布料不要撕。</p>
<p><strong>04　覆盖伤口</strong>　冲洗后，用无菌不粘敷料、干净的保鲜膜或清洁布轻轻覆盖，不要包得过紧。不要涂牙膏、酱油、油、药膏、蛋清、草木灰，也不要挑破水疱。</p>
<p><strong>05　保暖与观察</strong>　大面积烧伤者容易失温，覆盖干净布单 / 毯子，但不要直接盖在粘黏的伤口上；不要给意识不清者喝水。</p>
<p><strong>06　吸入性损伤 / 火灾后</strong>　在密闭空间遇火、浓烟后，即使皮肤没伤，只要声音嘶哑、咳嗽、口鼻有黑灰、呼吸困难、意识改变，立即拨打 120；到新鲜空气处休息，平躺或坐位以能呼吸为准。</p>
<p><strong>07　化学 / 电烧伤</strong>　化学烧伤先刷掉干粉，再用大量流动清水冲洗至少 20 分钟（除非标签另有指示），脱去污染衣物；不要自行用酸碱中和。触电先断电或用绝缘物移开电源，不直接触碰伤员，拨打 120；即使表面看起来轻也要急诊。</p>

<div style="background:#fee2e2; border:2px solid #ef4444; border-radius:8px; padding:16px; margin-top:14px;">
<h5 style="color:#991b1b; margin-bottom:10px;">⚠️ 这些不要做</h5>
<p>• 不要用冰块、冰水、牙膏、酱油、香油、盐水、草药敷料等偏方。</p>
<p>• 不要挑破水疱，不要撕掉粘在伤口上的衣物。</p>
<p>• 不要给大面积烧伤者或意识不清者大量喝水。</p>
<p>• 不要用普通棉絮 / 卫生纸直接盖伤口。</p>
<p>• 面部、手、足、会阴、关节处烧伤，或水疱大、皮肤发白 / 焦黑、面积超过本人一个手掌，或婴幼儿 / 老人 / 孕妇烧伤：尽快急诊。</p>
</div>
<p style="color:#64748b; font-size:13px;">📚 依据中国红十字会 / WHO 烧烫伤处理要点整理（待人工核对）</p>`
            }
        ],
        steps: [
            {
                title: '冲',
                desc: '流动冷水持续冲 15~20 分钟，直到疼痛明显减轻',
                detail: {
                    btn: '❓ 冲洗要点',
                    title: '冷水冲洗',
                    html: `<p>① 用<strong>自来水流动冲洗</strong>15~20分钟</p>
<p>② 不要用<strong>冰块</strong>直接敷（过冷加重损伤）</p>
<p>③ 面积大时注意给患者保暖，防止失温</p>`
                }
            }
        ],
        choice: {
            question: '什么造成的烫伤？',
            options: [
                { id: 'normal_burn', label: '普通热烫伤（开水/火/蒸汽）', icon: '♨️' },
                { id: 'chem_burn', label: '化学烧伤（酸碱等）', icon: '🧪' }
            ]
        },
        branchSteps: {
            normal_burn: [
                {
                    title: '脱',
                    desc: '小心除去衣物，烫伤粘连的不要硬扯',
                    detail: {
                        btn: '❓ 粘连处理',
                        title: '去除衣物',
                        html: `<p>① 轻轻除去<strong>未粘连</strong>的衣物</p>
<p>② 与皮肤<strong>粘连的衣物</strong>不要硬扯（会撕破皮肤）</p>
<p>③ 用剪刀<strong>剪开</strong>周围衣物</p>
<p>④ 戒指、手链等首饰先取下（肿胀后会卡住）</p>`
                    }
                },
                {
                    title: '盖',
                    desc: '干净纱布 / 保鲜膜覆盖伤口，防止感染',
                    detail: {
                        btn: '❓ 覆盖方法',
                        title: '伤口覆盖',
                        html: `<p>① 用<strong>干净纱布</strong>或<strong>保鲜膜</strong>轻轻覆盖</p>
<p>② 保鲜膜不要绷紧，松松搭上即可</p>
<p>③ <strong>不要涂</strong>任何东西（牙膏、酱油、香油、药膏）</p>
<p>④ 不要挑破水泡</p>`
                    }
                },
                {
                    title: '送医判断',
                    desc: '面积大（>手掌）、深、面部 / 关节 / 会阴部烧伤，立即送医',
                    detail: {
                        btn: '❓ 什么情况必须送医',
                        title: '必须送医的情况',
                        html: `<p>① 烧伤面积超过<strong>一个手掌</strong></p>
<p>② 深度烧伤（皮肤发白、焦黑、无痛觉）</p>
<p>③ 面部、手、脚、关节、会阴部烧伤</p>
<p>④ 电击伤、化学烧伤、吸入性损伤（可能呼吸道烧伤）</p>
<p>⑤ 老人、儿童、孕妇烧伤</p>`
                    }
                }
            ],
            chem_burn: [
                {
                    title: '大量清水冲洗20分钟+',
                    desc: '大量清水持续冲洗 20 分钟以上（不要用酸碱中和）'
                },
                {
                    title: '脱去污染衣物',
                    desc: '小心脱去沾有化学品的衣物，注意保护自己的手'
                },
                {
                    title: '尽快送医',
                    desc: '化学烧伤一律尽快送医，带上化学品外包装给医生看'
                }
            ]
        },
        donts: [
            '不要涂牙膏、酱油、紫药水、香油',
            '不要挑破水泡',
            '不要用冰块直接敷',
            '不要撕扯粘连的衣物'
        ],
        stopSignal: [
            '已送往医院',
            '专业医务人员处理'
        ],
        source: '中国红十字会；WHO烧烫伤处理指南（待人工核对）'
    },

    // ================= 9. 昏迷（新增，伤员急救） =================
    coma: {
        id: 'coma',
        group: 'rescue',
        icon: '😵',
        title: '昏迷',
        subtitle: '先保呼吸通畅 · 再分辨原因 · 突然倒地没呼吸＝心跳骤停（猝死）',
        firstAction: '先判断（≤10 秒）：拍肩呼唤有反应吗？胸口 10 秒内有呼吸吗？——没反应＋没呼吸（或只倒气）＝心跳骤停/猝死，立刻按下面「💔」处理',
        // 顶部醒目提示：倒地猝死也归在昏迷卡，先别急着慢慢分辨
        alert: {
            title: '💔 突然倒地、叫不醒、没呼吸 —— 可能心跳骤停（猝死）',
            html: `<p>人"砰"地倒地、怎么叫都没反应、10 秒内没有呼吸或只有倒气：这大概率是<strong>心脏骤停（猝死）</strong>，它也归在<strong>这张昏迷卡</strong>里，不用去别处找卡。</p>
<p>👉 别再花时间分辨"到底是哪种昏迷"——<strong>直接点下面「💔 瞬间倒地、没呼吸」</strong>，马上开始胸外按压（30:2），同时让旁人拨打 120、去取 AED。</p>
<p>📖 完整按压手法 / AED 操作见本卡顶部「❤️ CPR 与 AED · 儿童版在文末」按钮。</p>`
        },
        // 档案背书：120 报警时自动带出住址和紧急联系人
        callInfo: '拨打 120 时报告：{{address}} 有人昏迷不醒；并联系 {{contact}}（{{contactPhone}}）',
        resources: [
            {
                key: 'coma_guide',
                btn: '🔍 分辨是哪种昏迷',
                title: '分辨昏迷类型（类型定后再按卡内步骤施救）',
                folderKey: 'guides',
                folderId: 'coma'
            },
            {
                key: 'cpr_aed',
                btn: '❤️ CPR 与 AED · 🧒 儿童版在文末',
                title: 'CPR 与 AED 急救指南（🧒 儿童版在文末，请务必看到最后）',
                folderKey: 'guides',
                folderId: 'cpr_aed'
            }
        ],
        choice: {
            question: '昏迷最可能是哪种情况？（拿不准就按"突然倒地没呼吸"优先处理）',
            options: [
                { id: 'heart', label: '瞬间倒地、没呼吸（心源性）', icon: '💔' },
                { id: 'brain', label: '嘴角歪 / 单侧无力 / 喷射性呕吐（脑血管）', icon: '🧠' },
                { id: 'hypo', label: '糖尿病 / 冷汗湿冷（低血糖）', icon: '🍬' },
                { id: 'co', label: '密闭房间炭火 / 燃气（CO中毒）', icon: '🔥' },
                { id: 'seizure', label: '先抽搐后昏睡（癫痫）', icon: '⚡' },
                { id: 'head_injury', label: '刚撞过头（颅脑外伤）', icon: '🪨' },
                { id: 'poison', label: '浓酒味 / 空药瓶（酒精药物中毒）', icon: '🍺' }
            ]
        },
        branchSteps: {
            heart: [
                {
                    title: '立即心肺复苏（按压30:2）',
                    desc: '无呼吸 / 无反应 → 放到硬地平躺，立刻胸外按压（约 100~120 次/分），愿意的话配合人工呼吸',
                    detail: {
                        btn: '❓ CPR 怎么做',
                        title: '成人心肺复苏要点',
                        html: `<p>① 按压位置：两乳头连线中点（胸骨下半部）</p>
<p>② 双臂伸直、掌根发力，垂直下压 <strong>5~6 cm</strong></p>
<p>③ 频率 <strong>100~120 次/分</strong>，按压后让胸廓完全回弹</p>
<p>④ 尽量不中断；有培训可做按压：吹气 = 30:2</p>
<p>📖 完整流程（🧒 儿童版在文末）见本卡顶部「❤️ CPR 与 AED · 儿童版在文末」按钮</p>`
                    }
                },
                {
                    title: '尽快用 AED',
                    desc: 'AED 一到立即开机、贴电极片，按语音提示操作；电击后马上继续按压 2 分钟'
                },
                {
                    title: '持续抢救直到接手',
                    desc: '不要轻易停下；仍有微弱呼吸 → 平躺、解开衣领，等待 120'
                }
            ],
            brain: [
                {
                    title: '平卧、头偏向一侧',
                    desc: '保持安静，解开衣领；有呕吐把头偏向一侧并清理口鼻，防窒息'
                },
                {
                    title: '严禁搬动摇晃喂药',
                    desc: '不喂水药、不掐人中、不晃动，以免加重脑出血 / 脑损伤',
                    detail: {
                        btn: '❓ 为什么不能喂药',
                        title: '脑血管昏迷禁忌',
                        html: `<p>脑卒中分<strong>出血性</strong>和<strong>缺血性</strong>两种，现场无法判断，吃错药后果严重：</p>
<p>❌ 盲目喂<strong>降压药</strong>可能让脑部供血更差</p>
<p>❌ 盲目喂<strong>阿司匹林</strong>在脑出血时会加重出血</p>
<p>✅ 交给医生判断，现场不喂任何东西</p>`
                    }
                },
                {
                    title: '等 120 送医',
                    desc: '记录发病时间与表现（何时倒的、有无高血压史），交给急救人员'
                }
            ],
            hypo: [
                {
                    title: '摆侧卧位',
                    desc: '保持呼吸道通畅，防止呕吐窒息'
                },
                {
                    title: '已经昏迷严禁喂糖水',
                    desc: '会呛入气管窒息；等待 120 到医院静脉补糖',
                    detail: {
                        btn: '❓ 低血糖怎么补',
                        title: '低血糖昏迷补糖原则',
                        html: `<p>⚠️ <strong>昏迷状态绝对不能灌糖水、塞糖</strong>，会呛入气管窒息死亡</p>
<p>✅ 只有患者<strong>意识清楚、能自主吞咽</strong>时，才可以口服糖水、糖果</p>
<p>✅ 向急救人员说明糖尿病史和用药（胰岛素 / 降糖药）</p>`
                    }
                },
                {
                    title: '等待 120 并说明病史',
                    desc: '告诉医生糖尿病史、是否打过胰岛素 / 吃过降糖药'
                }
            ],
            co: [
                {
                    title: '立即移到空气新鲜处',
                    desc: '开门开窗、关闭气源炭火，把人移到室外；不要开明火、不要开关电器（防爆）'
                },
                {
                    title: '保持呼吸通畅',
                    desc: '解开衣领；有呼吸 → 侧卧位；无呼吸 → 立即心肺复苏'
                },
                {
                    title: '务必送医（高压氧）',
                    desc: '就算人醒了也可能有迟发脑损伤，必须 120 送医'
                }
            ],
            seizure: [
                {
                    title: '抽搐中：保护头部',
                    desc: '移开周围硬物、头下垫软物；不按压手脚、不塞东西进嘴、不掐人中'
                },
                {
                    title: '抽搐停止：侧卧清理',
                    desc: '摆侧卧位，擦掉口鼻分泌物 / 呕吐物，防止窒息'
                },
                {
                    title: '记录并呼叫 120',
                    desc: '抽搐超过 5 分钟或反复发作必须紧急呼叫；醒后安静观察并送医排查'
                }
            ],
            head_injury: [
                {
                    title: '不要随意搬动头颈',
                    desc: '怀疑颈椎损伤尽量少转头；口鼻出血 / 呕吐时轻柔把头偏向一侧防窒息'
                },
                {
                    title: '头部出血：按压止血',
                    desc: '用干净纱布直接持续按压伤口止血'
                },
                {
                    title: '撞过头必须就医',
                    desc: '哪怕人短暂清醒，出现嗜睡、呕吐要立即送医（警惕迟发性颅内出血）'
                }
            ],
            poison: [
                {
                    title: '最重要：侧卧位防窒息',
                    desc: '酒精 / 药物昏迷最大死因是呕吐物窒息，立即侧卧并清理口腔'
                },
                {
                    title: '不喂茶醋水、不催吐',
                    desc: '会加重病情甚至造成误吸'
                },
                {
                    title: '保暖、观察呼吸并送医',
                    desc: '呼吸变浅变慢立刻告知急救人员；带上药瓶给医生看'
                }
            ]
        },
        donts: [
            '意识不清严禁喂水、喂药、喂食物',
            '不要掐人中、不要用力摇晃',
            '无呼吸时按压不要轻易停下',
            '怀疑颈椎损伤不要随意搬动、转头',
            '把"普通晕厥"当昏迷乱救（几秒自醒，平躺抬脚即可）'
        ],
        stopSignal: [
            '120 / 专业医护人员接手',
            '患者恢复意识且呼吸正常（仍需送医查明原因）'
        ],
        source: '依据昏迷类型分辨资料与《CPR与AED急救指南》整理；实施步骤以本卡引导为准（待人工核对）'
    },

    // ================= 10. 孕妇急救（引导式分步 + 卡内分诊 5 选项） =================
    pregnant: {
        id: 'pregnant',
        group: 'rescue',
        icon: '🤰',
        title: '孕妇急救',
        subtitle: '先判断情况 · 少搬动 · 不自行用药 · 等医护到场',
        firstAction: '先看意识：叫她有没有反应；再对照下面 5 种情况选一项，按步骤处理',
        callInfo: '拨打 120 时报告：{{address}}；孕妇{{name}}，孕周 {{gestationalWeek}}，现在的情况是（破水/出血/腹痛等）；并联系 {{contact}}（{{contactPhone}}）',
        resources: [
            {
                key: 'pregnant_notice',
                btn: '⚠️ 通用禁制与要点',
                title: '孕妇急救 · 通用禁制与要点',
                folderKey: 'guides',
                folderId: 'pregnant_notice'
            },
            {
                key: 'side_lie',
                btn: '🛏️ 孕妇侧卧安全姿势',
                title: '孕妇侧卧安全姿势',
                folderKey: 'guides',
                folderId: 'side_lie'
            }
        ],
        steps: [
            {
                title: '① 先看意识',
                desc: '拍肩呼唤：有反应 → 继续往下选情况；没反应/反应迟钝/脸色发白发紫/抽搐呼吸异常 → 直接走【选项5 昏迷】',
                detail: {
                    btn: '❓ 为什么先看意识',
                    title: '意识是分诊第一步',
                    html: `<p>有意识才能问孕周、问症状，才能配合侧卧、垫高等操作；没意识时唯一要紧的是<strong>侧卧防呛、保证呼吸、立刻 120</strong>。</p>
<p>昏迷原因很多（子痫、大出血、缺氧、心脏问题），普通人无法区分，交给医生排查。</p>`
                }
            },
            {
                title: '② 有反应：顺口问一句孕周',
                desc: '问：怀孕几周了？同时看：有没有不受控流水、鲜血血块、肚子发硬剧痛、想排便见胎头——据此选下面一项',
                detail: {
                    btn: '❓ 孕周为什么要问',
                    title: '孕周决定处置侧重',
                    html: `<p>孕晚期平躺容易压住大血管，所以要更注意<strong>侧卧</strong>；孕周也是 120 和医生判断的关键信息。</p>
<p>如果档案里已填孕周，120 报警话术会自动带出；没填就现场口头问一句。</p>`
                }
            }
        ],
        choice: {
            question: '现在是哪一种情况？（拿不准就按最紧急的处理，或选"都不确定"）',
            options: [
                { id: 'water', label: '破水（不受控流水）', icon: '💧' },
                { id: 'bleed', label: '孕期出血', icon: '🩸' },
                { id: 'pain', label: '剧烈腹痛', icon: '😣' },
                { id: 'birth', label: '急产（快生了）', icon: '👶' },
                { id: 'coma', label: '昏迷 / 意识变差', icon: '😵' },
                { id: 'trauma', label: '摔倒 / 被撞', icon: '🤕' },
                { id: 'unsure', label: '都不确定', icon: '❓' }
            ]
        },
        branchSteps: {
            water: [
                {
                    title: '立刻叫停走动',
                    desc: '让她停止走路、起身、走动，不要再移动，原地坐下或躺下',
                    detail: {
                        btn: '❓ 为什么要少动',
                        title: '减少羊水流出与脐带风险',
                        html: `<p>站立走动会让羊水持续流出，还可能让脐带滑出（脐带脱垂），非常危险。垫高臀部就是为减少这个风险。</p>`
                    }
                },
                {
                    title: '缓慢平躺，垫高臀部',
                    desc: '扶孕妇缓慢平躺，用枕头 / 衣物垫高臀部，不要大幅度倒立',
                    detail: {
                        btn: '❓ 垫高多少合适',
                        title: '垫高臀部的作用与限度',
                        html: `<p>用薄枕头、叠好的衣服垫高臀部就够，<strong>不是越高越好</strong>，不用大幅度倒立。</p>
<p>如果有东西从阴道口掉出来，<strong>千万不要用手推回去</strong>，保持垫高姿势，等待救护车。</p>`
                    }
                },
                { title: '垫干净衣物、保暖', desc: '拿干净衣物垫在身下，注意保暖' },
                {
                    title: '观察并记录液体颜色',
                    desc: '看流出液体：清亮、黄绿色、带血，记下来，告诉急救人员',
                    detail: {
                        btn: '❓ 液体颜色说明什么',
                        title: '羊水颜色参考',
                        html: `<p>清亮羊水相对常见；黄绿色提示胎儿可能有排便；带血属于高危信号，一定要重点告诉急救人员。</p>`
                    }
                },
                {
                    title: '记下破水时间',
                    desc: '看一眼手机，记下破水开始的时间，交给医护',
                    detail: {
                        btn: '❓ 为什么记时间',
                        title: '时间对医生很重要',
                        html: `<p>破水时间直接影响后续处理方案和感染风险评估，是必报信息。</p>`
                    }
                },
                {
                    title: '安抚、观察、等待',
                    desc: '安抚孕妇放松，持续观察意识、脸色，等待救护车；医护到场交接：孕周+破水时间+液体颜色+已做的处理',
                    detail: {
                        btn: '❓ 医护到场说什么',
                        title: '交接清单',
                        html: `<p>孕周、破水时间、液体颜色、已经做的处理（垫高臀部、没给药），一句话交代清楚。</p>`
                    }
                }
            ],
            bleed: [
                {
                    title: '停止所有活动，躺下',
                    desc: '马上让孕妇停止所有活动，躺下休息，垫高臀部，保持安静不动'
                },
                {
                    title: '观察并记录出血',
                    desc: '出血量多少、颜色、有没有血块，记录信息，不要近距离查看隐私部位',
                    detail: {
                        btn: '❓ 多少算危险',
                        title: '区分见红与危险出血',
                        html: `<p>临近预产期少量粉色血丝见红不一定立刻危险；短时间大量鲜血、持续流、带血块属于高危。普通人很难判断，<strong>只要出血，一律按急症处理、呼叫 120</strong>。</p>
<p>可以看一下卫生巾或衣物浸湿范围，不用近距离查看，避免给孕妇造成不适。</p>`
                    }
                },
                {
                    title: '记下出血开始时间',
                    desc: '看手机记下出血开始的时间',
                    detail: {
                        btn: '❓ 为什么记时间',
                        title: '时间信息',
                        html: `<p>出血开始时间是医生判断的关键依据，务必记下并告知。</p>`
                    }
                },
                {
                    title: '不要给补品、止痛药',
                    desc: '不要给她吃补品、止痛药，不要塞东西止血、不要按压肚子'
                },
                {
                    title: '留意脸色，重点告知 120',
                    desc: '留意脸色，如果越来越白、头晕加重，重点告知 120；部分内出血外表看不出来，重点看人的状态',
                    detail: {
                        btn: '❓ 为什么看脸色',
                        title: '看状态比看血量更准',
                        html: `<p>不要因为看着出血不多就觉得没事。脸色发白、头晕、心慌是失血的表现，重点观察这些。</p>`
                    }
                },
                {
                    title: '看护等待',
                    desc: '在一旁看护，等待救护车，医护到场交接孕周+出血情况+时间+已做处理'
                }
            ],
            pain: [
                {
                    title: '选择舒服姿势',
                    desc: '协助孕妇选择舒服姿势，侧卧或平躺都可以，以她舒服为准，不要强行固定平躺',
                    detail: {
                        btn: '❓ 姿势怎么选',
                        title: '姿势选择',
                        html: `<p>优先孕妇自己觉得舒服的姿势。她想侧卧，侧卧完全可以；不要强行固定平躺。</p>`
                    }
                },
                {
                    title: '问疼痛特点',
                    desc: '是一阵一阵疼，还是一直持续疼；肚子是否发硬',
                    detail: {
                        btn: '❓ 宫缩痛什么样',
                        title: '宫缩痛与持续剧痛',
                        html: `<p>宫缩痛是一阵一阵收紧、疼，中间有缓解；<strong>持续不停的剧痛风险更高</strong>。不要凭经验判断是不是要生，普通人无法区分普通临产痛和危险的胎盘问题疼痛。</p>`
                    }
                },
                {
                    title: '看有没有连带信号',
                    desc: '有没有同时流水、流血、头晕恶心——有就风险更高，主动告诉急救人员',
                    detail: {
                        btn: '❓ 为什么留意连带信号',
                        title: '连带信号',
                        html: `<p>腹痛同时合并出血、流水、头晕恶心，风险等级更高，一定要主动告诉急救人员。</p>`
                    }
                },
                {
                    title: '安抚，不要憋气用力',
                    desc: '安抚孕妇，提醒她不要憋气用力，不要揉肚子、按压腹部',
                    detail: {
                        btn: '❓ 为什么不能揉按',
                        title: '禁止揉按腹部',
                        html: `<p>揉肚子、按压腹部可能加重疼痛、诱发出血或影响胎儿，任何情况下都不要做。</p>`
                    }
                },
                {
                    title: '记时间、报 120',
                    desc: '记下疼痛开始时间，把疼痛特点、有没有出血流水告诉 120，持续陪伴观察',
                    detail: {
                        btn: '❓ 医护到场说什么',
                        title: '交接清单',
                        html: `<p>孕周、疼痛开始时间、一阵阵还是持续、有没有出血流水、已做处理。</p>`
                    }
                }
            ],
            birth: [
                {
                    title: '打 120，明确说马上要生',
                    desc: '拨打 120，明确告诉接线员马上要生，听从接线员指导',
                    detail: {
                        btn: '❓ 急产是什么情况',
                        title: '急产不等于顺利',
                        html: `<p>急产存在撕裂、大出血风险，我们所有操作只是临时保护，不替代医院处理。全程听 120 接线员指令。</p>`
                    }
                },
                {
                    title: '垫干净毛巾衣物',
                    desc: '找干净毛巾、衣物垫在臀部下方'
                },
                {
                    title: '安抚，慢慢呼吸',
                    desc: '安抚孕妇，引导慢慢呼吸，不要猛使劲，不要催促用力'
                },
                {
                    title: '胎头出来时轻轻护住',
                    desc: '宝宝头部出来时，只用手轻轻护住，不要拉扯宝宝',
                    detail: {
                        btn: '❓ 护住是什么意思',
                        title: '轻护胎头',
                        html: `<p>轻轻护住是为了缓冲，防止头部一下子猛冲出来受伤，<strong>不是用力按住不让出来</strong>，更不要硬拽。</p>`
                    }
                },
                {
                    title: '宝宝娩出：擦干、包裹、保暖',
                    desc: '宝宝娩出后，立刻用干净毛巾包裹擦干、做好保暖，不要放在冷风里',
                    detail: {
                        btn: '❓ 为什么保暖关键',
                        title: '新生儿保暖',
                        html: `<p>新生儿体温调节差，擦干之后立刻包裹。就算宝宝看起来状态很好，也依然需要医护评估。</p>`
                    }
                },
                {
                    title: '不剪脐带、不拉胎盘',
                    desc: '不要剪脐带、不要拉扯胎盘，交由医务人员处理',
                    detail: {
                        btn: '❓ 为什么不能剪',
                        title: '脐带胎盘交给医生',
                        html: `<p>自行剪脐带有感染、出血风险；胎盘未娩出时拉扯可能造成大出血。这些一律交给医务人员。</p>`
                    }
                },
                {
                    title: '同时看护产妇和新生儿',
                    desc: '同时看护产妇和新生儿，观察两者意识脸色，等待医护到场'
                }
            ],
            coma: [
                {
                    title: '立刻拨打 120',
                    desc: '立刻拨打 120，说清孕妇、孕周、昏迷、地址',
                    detail: {
                        btn: '❓ 昏迷原因',
                        title: '孕妇昏迷原因很多',
                        html: `<p>子痫、大出血、缺氧、心脏问题等都可能引起昏迷，普通人无法区分，交给医生排查。</p>`
                    }
                },
                {
                    title: '放到平整地面，侧卧',
                    desc: '小心把她放到平整安全地面，调整为侧卧，防止呕吐呛到',
                    detail: {
                        btn: '❓ 为什么侧卧',
                        title: '侧卧的目的',
                        html: `<p>防止呕吐物呛进气管窒息，这是昏迷患者最优先的保护动作。孕妇侧卧优先左侧，具体见顶部「🛏️ 孕妇侧卧安全姿势」。</p>`
                    }
                },
                {
                    title: '清理可见呕吐物',
                    desc: '擦掉嘴边看得见的呕吐物，不要抠喉咙',
                    detail: {
                        btn: '❓ 为什么不能掐人中',
                        title: '不要掐人中、不要摇晃',
                        html: `<p>掐人中、摇晃呼喊没有急救效果，还可能造成二次伤害。昏迷状态绝对不要喂水喂食物。</p>`
                    }
                },
                {
                    title: '判断有没有呼吸',
                    desc: '看胸口有没有起伏，判断有没有呼吸',
                    detail: {
                        btn: '❓ 怎么判断呼吸',
                        title: '呼吸判断',
                        html: `<p>看胸口有没有起伏，时间不超过 10 秒。如果没有呼吸，一定要在 120 接线员实时指导下做心肺复苏，不要自己凭记忆操作。</p>`
                    }
                },
                {
                    title: '无呼吸：接线员指导下 CPR',
                    desc: '完全没有呼吸时，在 120 接线员指导下做心肺复苏，不要自作主张'
                },
                {
                    title: '抽搐时保护',
                    desc: '如抽搐：防坠床、头下垫软物、不要按压约束肢体，记录抽搐持续多久',
                    detail: {
                        btn: '❓ 抽搐怎么处理',
                        title: '抽搐保护',
                        html: `<p>把周围硬物移开防止撞伤，头下垫软物，不要按压约束肢体（可能骨折），记录抽搐开始和结束时间，告诉 120。</p>`
                    }
                },
                {
                    title: '保暖、持续看护',
                    desc: '盖上衣物保暖，持续看护，不要随意搬动，等医护到场交接孕周+昏迷时间+有无呼吸+已做处理'
                }
            ],
            trauma: [
                {
                    title: '别扶起来，先问',
                    desc: '先别扶她起来，问清哪里疼、有没有腹痛/出血/流水',
                    detail: {
                        btn: '❓ 为什么别急着扶',
                        title: '盲目搬动的危害',
                        html: `<p>摔倒或被撞后可能有骨折、脊柱伤、内出血或胎盘问题，盲目扶起、拖拽可能加重出血和伤情。</p>`
                    }
                },
                {
                    title: '舒服姿势躺下',
                    desc: '让她保持舒服姿势躺下，左侧卧优先（见顶部侧卧姿势）'
                },
                {
                    title: '即使外表没伤也要打 120',
                    desc: '即使外表没伤，也要打 120 并说明"孕妇受伤"，普通人无法判断内伤'
                },
                {
                    title: '记录并观察',
                    desc: '记录摔倒时间和着地部位，观察意识、脸色，等待救护车'
                }
            ],
            unsure: [
                {
                    title: '打 120 听接线员',
                    desc: '打 120，说明是孕妇、孕周、现在说不清什么情况，听接线员指令',
                    detail: {
                        btn: '❓ 拿不准怎么办',
                        title: '保守处理原则',
                        html: `<p>普通人无法准确判断孕妇急症，拿不准时一律按最坏情况处理：<strong>少搬动、侧卧、打 120、听指令</strong>，不要自行用药或催生。</p>`
                    }
                },
                {
                    title: '原地安抚等待',
                    desc: '让她原地休息、安抚情绪，持续观察意识脸色，等医护到场'
                }
            ]
        },
        donts: [
            '不要冲洗私处、站立走动、自行上药',
            '不要按压肚子、塞东西止血、揉腹部',
            '不要揉肚子、按压腹部、催促用力',
            '不要硬拽宝宝、自行剪断脐带、倒提宝宝拍打脚底',
            '不要摇晃身体、掐人中、昏迷状态喂水喂食物',
            '不要给她吃补品、止痛药、偏方',
            '不要盲目搬动、拖拽孕妇（可能加重出血、破水、腹痛）'
        ],
        stopSignal: [
            '120 / 专业医护人员接手',
            '已安全送医'
        ],
        source: '依据孕妇常见急症（破水、出血、腹痛、急产、昏迷）现场处理要点整理；实施步骤以本卡引导为准（待人工核对）'
    },

    // ================= 11. 中暑急救（三级分诊 + 卡内选项） =================
    // 配图检索：先兆中暑识别示意图 / 轻症中暑湿毛巾物理降温示意图 / 热射病急救处置示意图 / 中暑三级区分对比图
    heatstroke: {
        id: 'heatstroke',
        group: 'rescue',
        icon: '☀️',
        title: '中暑急救',
        subtitle: '先判断意识 · 降温 + 送医同步 · 警惕热射病',
        firstAction: '先判断意识：清醒才能少量补水；意识模糊、叫不醒，严禁喂任何液体，立刻打 120',
        alert: {
            title: '⚠️ 中暑进展快 · 全局总补充（先看这几点）',
            html: `<p>① 中暑进展很快，重症<strong>热射病死亡率高</strong>，不要抱有"歇一会就好"的想法。</p>
<p>② <strong>优先判断意识</strong>：意识清楚才能喂水；意识模糊、叫不醒，<strong>严禁喂任何液体</strong>。</p>
<p>③ 老人、小孩、孕妇、肥胖人群属于<strong>高危人群</strong>，同等症状下要更谨慎，优先送医。</p>
<p>④ 转移时不要强行拖拽伤者，避免摔伤造成二次伤害。</p>
<p>⑤ 拨打 120 时说明：伤者是否高温、有无抽搐、能不能正常应答。</p>`
        },
        callInfo: '拨打 120 时报告：{{address}}；伤者{{name}}，是否高温、有无抽搐、能否正常应答；并联系 {{contact}}（{{contactPhone}}）',
        resources: [
            {
                key: 'heatstroke_pic',
                btn: '☀️ 中暑识别与分级图解',
                title: '中暑识别与分级图解',
                html: `<h4>☀️ 中暑识别与分级</h4>
<img src="/media/zhongshu.jpg" alt="中暑识别与分级" style="width:100%;max-width:420px;border-radius:8px;margin:10px 0;">
<p>先兆中暑及时处理多可缓解；一旦出现意识模糊、抽搐、干热无汗（热射病），立即降温 + 拨打 120，严禁喂任何液体。</p>
<p>📚 依据中暑分级现场处理要点整理（待人工核对）</p>`
            }
        ],
        choice: {
            question: '现在属于哪一种中暑？（拿不准按更重的处理）',
            options: [
                { id: 'early', label: '先兆中暑（头晕出汗乏力）', icon: '😓' },
                { id: 'mild', label: '轻症中暑（发热恶心抽筋）', icon: '🥵' },
                { id: 'severe', label: '重症中暑 / 热射病（干热无汗、迷糊抽搐）', icon: '🚨' }
            ]
        },
        branchSteps: {
            early: [
                {
                    title: '离开高温环境',
                    desc: '立刻扶人离开高温环境，转移到阴凉通风位置',
                    detail: { btn: '❓ 为什么要转移', title: '脱离热源', html: `<p>先兆中暑及时处理大多可以快速缓解，但必须离开高温环境，否则会继续加重。</p>` }
                },
                { title: '松开衣物', desc: '松开领口、腰带、外层紧身衣物' },
                { title: '安静休息', desc: '让伤者安静坐下或者躺下休息' },
                {
                    title: '少量多次补水',
                    desc: '意识清醒，少量多次喝凉的淡盐水 / 电解质水',
                    detail: {
                        btn: '❓ 怎么喝水',
                        title: '少量多次饮水',
                        html: `<p>一次喝一两口，不要大口猛灌，容易恶心呕吐。不要直接喝冰水，刺激肠胃。</p>
<p>后续几小时依然要留意变化，不舒服加重立刻拨打 120。</p>`
                    }
                },
                { title: '持续观察', desc: '持续观察状态，不舒服加重立刻拨打 120' }
            ],
            mild: [
                {
                    title: '转移并解开衣物',
                    desc: '转移至阴凉通风处，解开紧身衣物'
                },
                {
                    title: '湿毛巾擦拭大血管处',
                    desc: '用凉湿毛巾擦拭脖子、腋下、大腿根部这些大血管位置',
                    detail: {
                        btn: '❓ 擦拭降温要点',
                        title: '物理降温不是冰敷',
                        html: `<p>擦拭降温是辅助散热，不是冰敷；如果伤者觉得冷、发抖，立刻停止降温。禁止冰块直接贴皮肤。</p>`
                    }
                },
                {
                    title: '补充电解质水',
                    desc: '意识清醒就少量多次补充电解质水',
                    detail: {
                        btn: '❓ 为什么补电解质',
                        title: '补水同时补盐',
                        html: `<p>肌肉抽筋多是盐分流失，补水同时补电解质更合适。意识不清时严禁喂水。</p>`
                    }
                },
                {
                    title: '肌肉抽筋：轻柔拉伸',
                    desc: '轻柔拉伸痉挛的肢体，不要用力硬掰、强行按压',
                    detail: { btn: '❓ 抽筋怎么处理', title: '抽筋处理', html: `<p>轻柔拉伸即可，不要强行按压或用力硬掰抽筋的肢体，以免拉伤。</p>` }
                },
                {
                    title: '监测精神状态',
                    desc: '持续监测精神状态，没有好转马上拨打 120；即使感觉好转也建议休息观察，防止发展成重症',
                    detail: { btn: '❓ 为什么好转还要观察', title: '警惕进展为重症', html: `<p>轻症中暑可能继续进展为热射病，即使感觉好转也要休息观察，密切留意意识、体温变化。</p>` }
                }
            ],
            severe: [
                {
                    title: '立刻拨打 120',
                    desc: '立刻拨打 120，说明怀疑热射病',
                    detail: {
                        btn: '❓ 为什么要边降温边打',
                        title: '黄金抢救窗口很短',
                        html: `<p>热射病黄金抢救窗口很短，<strong>降温 + 送医同步进行</strong>，不能等降温完再打电话。送医同时持续散热。</p>`
                    }
                },
                {
                    title: '转移并脱去外层衣物',
                    desc: '转移到阴凉通风安全地方，脱去外层衣物'
                },
                {
                    title: '持续辅助散热',
                    desc: '持续凉水喷洒 + 湿毛巾擦拭全身辅助散热（允许的前提下）',
                    detail: {
                        btn: '❓ 什么时候停止降温',
                        title: '避免失温',
                        html: `<p>如果伤者发抖畏寒，停止强力降温，避免失温。禁止冰敷、冰水浸泡。</p>
<p>部分热射病患者不会出汗，<strong>不能靠"有没有出汗"判断危险</strong>。</p>`
                    }
                },
                {
                    title: '呕吐：稳定侧卧位',
                    desc: '如果呕吐，摆成稳定侧卧位，防止呛到'
                },
                {
                    title: '抽搐：保护头部',
                    desc: '抽搐时挪开周边硬物，保护头部，不要往嘴里塞东西、不要按压四肢',
                    detail: { btn: '❓ 抽搐怎么处理', title: '抽搐保护', html: `<p>移开硬物防撞伤、垫软物护头，不要按压四肢，不要往嘴里塞任何物品。</p>` }
                },
                {
                    title: '等待救护车，持续观察呼吸',
                    desc: '全程持续观察呼吸，严禁喂水喂药，不拖延送医'
                }
            ]
        },
        donts: [
            '不要立刻大量猛灌水，不要直接喝冰水',
            '不要马上吃退烧药，不要冰敷、冰水浸泡、冰块直接贴皮肤',
            '不要强行按压抽筋肢体，不要强行拖拽伤者',
            '意识不清时严禁喂水喂药',
            '抽搐时不要按压四肢、不要往嘴里塞东西',
            '不要抱有"歇一会就好"的想法，不要拖延送医'
        ],
        stopSignal: ['120 / 专业医护人员接手', '已送医'],
        source: '依据热射病与中暑分级现场处理要点整理；实施步骤以本卡引导为准（待人工核对）'
    },

    // ================= 12. 蛇咬伤急救 =================
    // 配图检索：蛇咬伤肢体制动摆放示意图 / 蛇咬伤加压包扎示意图
    snakebite: {
        id: 'snakebite',
        group: 'rescue',
        icon: '🐍',
        title: '蛇咬伤急救',
        subtitle: '按毒蛇处理 · 少动就医 · 不吸不切不捆',
        firstAction: '先远离蛇、停下别跑：普通人分不清毒蛇，一律按毒蛇咬伤处理，尽快送医',
        alert: {
            title: '⚠️ 蛇咬伤 · 全局总补充（先看这几点）',
            html: `<p>① 普通人无法分辨毒蛇、无毒蛇，<strong>只要被咬伤，全部按毒蛇咬伤流程处理</strong>。</p>
<p>② 核心原则：<strong>减少毒素扩散、尽快送到有抗蛇毒血清的医院</strong>。</p>
<p>③ 不要花时间抓蛇、杀蛇，优先救人；可<strong>远距离拍照</strong>方便医生参考。</p>
<p>④ 拨打 120 时说明：被蛇咬伤、咬伤部位、大概时间、伤者感受。</p>
<p>⑤ <strong>摘掉戒指、手镯、紧手环</strong>，后续肿胀会造成肢体卡压坏死。</p>`
        },
        callInfo: '拨打 120 时报告：{{address}}；蛇咬伤，咬伤部位与大概时间，伤者{{name}}的感受；并联系 {{contact}}（{{contactPhone}}）',
        resources: [
            {
                key: 'snakebite_pic',
                btn: '🐍 蛇咬伤制动与加压包扎图解',
                title: '蛇咬伤肢体制动与加压包扎图解',
                html: `<h4>🐍 蛇咬伤：制动 + 加压包扎</h4>
<img src="/media/yaoshang.png" alt="蛇咬伤处理示意" style="width:100%;max-width:420px;border-radius:8px;margin:10px 0;">
<p>核心原则：<strong>伤肢制动放低、摘掉首饰、尽快送有抗蛇毒血清的医院</strong>。加压包扎有规范手法，不会就不强行包扎，更不要用止血带紧紧捆扎，不要吸吮、切开、冰敷伤口。</p>
<p>📚 依据蛇咬伤现场处理要点整理（待人工核对）</p>`
            }
        ],
        steps: [
            {
                title: '立刻远离蛇',
                desc: '立刻远离蛇，避免二次咬伤',
                detail: { btn: '❓ 要不要抓蛇', title: '别抓蛇杀蛇', html: `<p>不要花时间抓蛇、杀蛇，优先救人；可远距离拍照，方便医生判断蛇种、选用血清。</p>` }
            },
            {
                title: '停下别跑动',
                desc: '停下不要跑动，让伤者保持安静，减少活动',
                detail: {
                    btn: '❓ 为什么不能跑',
                    title: '跑动加速毒素扩散',
                    html: `<p>跑动会加速血液循环，毒素扩散更快，所以伤者尽量少走路、保持安静。</p>
<p>不要因为伤口看着很小就忽视，有些毒蛇中毒症状会延迟出现。</p>`
                }
            },
            {
                title: '摘掉首饰饰品',
                desc: '摘掉伤口肢体上所有首饰、紧的饰品（戒指、手镯、手表）',
                detail: { btn: '❓ 为什么摘首饰', title: '防止肿胀卡压', html: `<p>后续肢体肿胀，戒指手镯会卡住造成肢体缺血坏死，越早摘越好。</p>` }
            },
            { title: '冲洗伤口表面', desc: '流动清水冲洗伤口表面' },
            {
                title: '伤肢制动放低',
                desc: '伤肢制动，尽量放低，不要抬高过心脏',
                detail: { btn: '❓ 为什么放低', title: '放低而非抬高', html: `<p>伤肢尽量放低、制动，不要抬高过心脏，以减缓毒素回流扩散。</p>` }
            },
            {
                title: '加压包扎（会才做）',
                desc: '条件允许可用弹性绷带加压包扎（普通布条不推荐）',
                detail: {
                    btn: '❓ 包扎手法',
                    title: '加压包扎有规范',
                    html: `<p>加压包扎有规范手法，普通群众优先做到"制动 + 就医"，<strong>不会包扎就不强行包扎</strong>，更不要用止血带紧紧捆扎。</p>`
                }
            },
            {
                title: '尽快送医院',
                desc: '尽快送医院，持续观察呼吸；优先确认接收医院有抗蛇毒血清，避免转院耽误时间',
                detail: { btn: '❓ 为什么确认血清', title: '选对医院', html: `<p>优先确认接收医院有没有抗蛇毒血清，避免到了没血清再转院耽误时间。</p>` }
            }
        ],
        donts: [
            '不要用嘴吸毒',
            '不要切开伤口放血',
            '不要火烧、冰敷伤口',
            '不要用止血带紧紧捆扎',
            '不要喝酒、喝咖啡',
            '不要抓蛇杀蛇、不要跑动、不要抬高伤肢'
        ],
        stopSignal: ['120 / 专业医护人员接手', '已送到有抗蛇毒血清的医院'],
        source: '依据蛇咬伤现场处理要点整理；实施步骤以本卡引导为准（待人工核对）'
    },

    // ================= 13. 燃气 / 一氧化碳中毒急救 =================
    // 配图检索：一氧化碳中毒稳定侧卧位示意图 / 燃气泄漏安全处置示意图
    gas_poison: {
        id: 'gas_poison',
        group: 'evac',
        icon: '💨',
        title: '燃气 / 一氧化碳中毒',
        subtitle: '先保自己安全 · 禁火花 · 室外报警',
        firstAction: '先保证自己安全：不开灯、不按门铃、不在室内打电话，先开窗关阀、低姿转移伤者',
        alert: {
            title: '⚠️ 燃气 / 一氧化碳中毒 · 全局总补充（先看这几点）',
            html: `<p>① <strong>施救顺序：先保证自己安全，再救人</strong>，避免施救者也中毒。</p>
<p>② 燃气泄漏同时存在<strong>爆炸风险</strong>，任何会产生火花的行为都禁止。</p>
<p>③ 一氧化碳无色无味，很多人中毒后无力自救，<strong>一家人先后中毒很常见</strong>。</p>
<p>④ 哪怕症状很轻，只要怀疑一氧化碳中毒，都建议到医院检查，<strong>防范迟发性脑病</strong>。</p>
<p>⑤ <strong>打电话一定要到室外安全区域</strong>拨打。</p>`
        },
        callInfo: '到室外安全位置拨打 120，报告：{{address}}；疑似燃气 / 一氧化碳中毒，伤者{{name}}情况；并联系 {{contact}}（{{contactPhone}}）',
        steps: [
            {
                title: '禁止火花行为',
                desc: '不要开关灯、按门铃、在室内打电话、点火，不要触碰任何电器',
                detail: { btn: '❓ 为什么禁火花', title: '防爆', html: `<p>闻到浓烈燃气味时不要触碰任何电器，开关火花可能引爆燃气。打电话必须到室外安全区域。</p>` }
            },
            {
                title: '关阀、开窗通风',
                desc: '快速关闭燃气阀门，开窗通风',
                detail: { btn: '❓ 低姿更安全', title: '为什么低姿进入', html: `<p>一氧化碳比空气略轻，高处浓度更高，<strong>低姿进入</strong>更安全。</p>` }
            },
            {
                title: '低姿转移伤者',
                desc: '低姿进入房间，把伤者转移到室外空气新鲜的地方',
                detail: { btn: '❓ 怎么判断中毒', title: '樱桃红嘴唇不是唯一标准', html: `<p>"樱桃红色嘴唇"不是所有人都会出现，不能当作唯一判断标准。有头晕恶心、乏力耳鸣、意识模糊就要警惕。</p>` }
            },
            {
                title: '保持气道通畅',
                desc: '解开衣领腰带，清理嘴巴可见分泌物，保持气道通畅'
            },
            {
                title: '昏迷：稳定侧卧位',
                desc: '昏迷伤者摆放稳定侧卧位，防止呕吐误吸；严禁喂水喂药',
                detail: { btn: '❓ 为什么侧卧', title: '防误吸', html: `<p>昏迷者侧卧是防止呕吐物呛进气管窒息；昏迷状态绝对不要喂水喂药。</p>` }
            },
            {
                title: '室外拨打 120',
                desc: '到室外安全位置拨打 120，说明疑似燃气 / 一氧化碳中毒'
            },
            {
                title: '无呼吸：接线员指导下 CPR',
                desc: '若无呼吸，在 120 接线员指导下做心肺复苏，注意保暖',
                detail: {
                    btn: '❓ 好转了还要去医院吗',
                    title: '警惕迟发性脑病',
                    html: `<p>有的人中途感觉好转，不代表痊愈，后续几天可能出现<strong>迟发性脑损伤</strong>，必须遵医嘱评估，不做检查直接回家休息很危险。</p>`
                }
            }
        ],
        donts: [
            '不要在室内打电话、开灯、点火、触碰任何电器',
            '不要给昏迷患者喂水喂药',
            '不要不做检查就让好转的人回家休息',
            '不要贸然冲进现场导致自己也中毒（先保自身安全）'
        ],
        stopSignal: ['120 / 专业医护人员接手', '已转移到安全区域并送医'],
        source: '依据燃气泄漏与一氧化碳中毒现场处理要点整理；实施步骤以本卡引导为准（待人工核对）'
    }
};
