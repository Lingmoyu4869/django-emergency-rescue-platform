from django.shortcuts import render, redirect
import os
import re
import time
import random
import base64
import shutil
import hashlib
import json
import zipfile
import cv2
import numpy as np
import requests
from django.utils import timezone
from django.http import JsonResponse
from django.conf import settings
from ultralytics import YOLO
from .forms import ImageUploadForm
from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt, ensure_csrf_cookie
from django.db.models import Max, Q
from .models import EmergencyMemo
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib import messages
from .models import (EmergencyMemo, UserProfile, CustomModule, CustomFolder, CustomEntry,
                     Checklist, ChecklistItem, ProfileAttachment)
from django.contrib.auth.hashers import make_password
from . import face_utils
from .ai_fusion import assess_scene


# ====================== 模型与配置（YOLO11n）==================
YOLO_MODEL = YOLO('yolo11n.pt')

# 关键词库（完全保留你原来的）
CLASS_MAPPING = {
    "人物": {
        "老人相关": ["老人摔倒", "老人晕厥", "老人外伤出血"],
        "通用受伤": ["外伤出血", "骨折扭伤", "烧烫伤", "溺水", "触电"],
        "特殊人群": ["孕妇临产", "儿童磕碰"],
        "轻微不适": ["身体不适", "轻微擦伤"]
    },
    "场景": {
        "车祸相关": ["车祸现场", "车辆剐蹭", "道路坍塌"],
        "火灾相关": ["火灾现场", "易燃物起火", "爆炸隐患区域"],
        "坍塌相关": ["地震坍塌", "墙体倒塌", "高空坠物"],
        "涉水/触电": ["积水触电", "河道溺水", "漏电现场"],
        "低风险场景": ["危险施工场景", "积水路段", "其他危险场景"]
    }
}

TIME_ENV_KEYWORDS = {
    "时间维度": ["夜间", "晚上", "凌晨", "白天", "正午", "清晨"],
    "环境维度": ["雨天", "暴雨", "高温", "低温", "大风", "雪天", "雾天"]
}

RISK_RULES = {
    "极高风险(⭐⭐⭐)": [
        lambda p, o, d, te: ("人物" in d and ("老人" in d or "孕妇" in d) and (
                "摔倒" in d or "晕厥" in d or "出血" in d or "溺水" in d or "触电" in d) and p >= 1) or
                            ("场景" in d and ("火灾" in d or "爆炸" in d)) or
                            ("场景" in d and "车祸" in d and p >= 1) or
                            ("场景" in d and "坍塌" in d and p >= 1) or
                            (te and ("夜间" in te or "雨天" in te or "高温" in te) and ("溺水" in d or "触电" in d))
    ],
    "中等风险(⭐⭐)": [
        lambda p, o, d, te: "人物" in d and ("出血" in d or "骨折" in d or "烫伤" in d) and p >= 1 or
                            ("场景" in d and ("车祸" in d or "蹭" in d or "坍塌" in d) and p == 0) or
                            ("场景" in d and "易燃物起火" in d and "火" not in o) or
                            (te and ("雾天" in te or "大风" in te) and "车祸" in d)
    ],
    "低风险(⭐)": [
        lambda p, o, d, te: p == 0 and not any(k in o for k in ["火", "烟", "血", "伤", "溺水", "触电"]) and
                            not any(k in d for k in ["火灾", "爆炸", "坍塌", "摔倒", "晕厥"]) and
                            not (te and ("夜间" in te or "雨天" in te))
    ]
}


# ====================== 现场要素标签体系（路人帮看看·徽章式确认） ======================
# 三组：人的状态 / 现场发生了什么 / 周围环境。前端按 AI_TAG_GROUPS 渲染徽章面板，
# YOLO 只保证"客观要素"（人数/车），其余由用户按画面点选确认，杜绝凭空"猜"。
AI_TAG_GROUPS = [
    {
        "key": "people", "name": "人的状态 · 伤者怎么样",
        "tags": [
            {"code": "down", "name": "有人倒地 / 晕过去不动", "risk": 3},
            {"code": "uncon", "name": "叫不醒 / 昏迷没反应", "risk": 3},
            {"code": "bleeding", "name": "身上在流血", "risk": 3},
            {"code": "choking", "name": "卡喉噎住 / 喘不上气", "risk": 3},
            {"code": "stroke_like", "name": "嘴歪 / 半边手脚没力（像中风）", "risk": 3},
            {"code": "drowning", "name": "溺水（水里 / 刚捞上来）", "risk": 3},
            {"code": "electric_person", "name": "有人触电（还没脱离电源）", "risk": 3},
            {"code": "pregnant", "name": "孕妇", "risk": 3},
            {"code": "burn_person", "name": "被烧 / 烫伤", "risk": 2},
            {"code": "break_bone", "name": "手脚变形 / 疑似骨折", "risk": 2},
            {"code": "elder", "name": "伤者是老人", "risk": 1},
        ],
    },
    {
        "key": "scene", "name": "现场发生了什么 · 事故或危险",
        "tags": [
            {"code": "traffic", "name": "交通事故（撞车 / 翻车）", "risk": 3},
            {"code": "trapped", "name": "有人被困（车里 / 倒塌物下）", "risk": 3},
            {"code": "fire_scene", "name": "起火 / 冒烟", "risk": 3},
            {"code": "wire_down", "name": "电线掉落 / 冒火花", "risk": 3},
            {"code": "gas_smell", "name": "闻到煤气味（疑似泄漏）", "risk": 3},
            {"code": "collapse", "name": "墙倒 / 坍塌 / 落石", "risk": 3},
            {"code": "water_flood", "name": "积水 / 水淹 / 涨水", "risk": 2},
            {"code": "heat_expo", "name": "高温暴晒 / 像中暑", "risk": 2},
            {"code": "snake", "name": "有蛇 / 被蛇咬", "risk": 2},
        ],
    },
    {
        "key": "env", "name": "周围环境 · 通道与光线",
        "tags": [
            {"code": "crowd", "name": "围观人很多", "risk": 1},
            {"code": "block_road", "name": "车 / 物堵住救援通道", "risk": 1},
            {"code": "night", "name": "天黑 / 看不清", "risk": 1},
            {"code": "rain", "name": "下雨 / 地滑", "risk": 1},
        ],
    },
]

# 每个标签的"分派建议"。要点：
#  · do 只给「不碰伤者的零接触动作」（路人无救助义务，基线是安全地帮上忙）；
#  · 需要动手的（按压止血/心肺复苏/海姆立克等）一律放到 links 引导卡里，用户自愿再打开；
#  · phone 为对应急救电话（含报警台组合）；risk 供风险定级。
#  · links: type=card 跳 /?card=<RESCUE_CARDS key>；type=guide 跳 /?guide=<急救手册 id>。
TAGS_DEF = {
    "down": {
        "label": "有人倒地 / 晕过去不动", "icon": "😨", "risk": 3, "phone": "120",
        "do": [
            "先看环境安不安全，再靠近（别一头冲过去踩到危险源）",
            "蹲下来大声问一句：能听到我说话吗？（这一步不用碰他）",
            "看胸口有没有起伏，同时叫身边的人马上打 120",
        ],
        "dont": [
            "绝对不要立刻把人扶起来或抱起来摇",
            "不要喂水、喂药、掐人中",
            "没确认没呼吸前，不要随便压胸口做心肺复苏（那要受过培训的人做）",
        ],
        "links": [
            {"type": "card", "key": "coma", "title": "昏迷分辨·引导卡", "icon": "😵"},
            {"type": "guide", "key": "cpr_aed", "title": "CPR 与 AED 急救手册", "icon": "❤️"},
        ],
    },
    "uncon": {
        "label": "叫不醒 / 昏迷没反应", "icon": "😵", "risk": 3, "phone": "120",
        "do": [
            "确认现场安全后靠近，大声叫他、轻拍肩膀试试反应",
            "马上打 120，说清：昏迷 + 地址 + 人数 + 是老人还是小孩",
            "看胸廓有无起伏，若有会 CPR 的人，请对方到身边待命",
        ],
        "dont": [
            "别给他灌水、塞药、掐人中",
            "别摇晃头部（可能伤到颈椎）",
            "别把呕吐的人仰面平放不管，头要偏向一侧",
        ],
        "links": [
            {"type": "card", "key": "coma", "title": "昏迷分辨·引导卡", "icon": "😵"},
            {"type": "guide", "key": "cpr_aed", "title": "CPR 与 AED 急救手册", "icon": "❤️"},
        ],
    },
    "bleeding": {
        "label": "身上在流血", "icon": "🩸", "risk": 3, "phone": "120",
        "do": [
            "先看伤口在哪、流得多不多，让伤者躺下别走动",
            "找干净的厚布 / 毛巾放在手边备用（后面可能会用到）",
            "出血很凶时，请旁边有急救经验的人先帮一把",
        ],
        "dont": [
            "不要用细绳、铁丝去勒紧肢体（会截肢风险）",
            "不要直接用手去抠伤口或拔异物",
            "别让伤者站起来走动",
        ],
        "links": [
            {"type": "guide", "key": "bleeding", "title": "止血与包扎·急救手册", "icon": "🩹"},
            {"type": "guide", "key": "fracture", "title": "骨折固定·急救手册", "icon": "🦴"},
        ],
    },
    "choking": {
        "label": "卡喉噎住 / 喘不上气", "icon": "🫁", "risk": 3, "phone": "120",
        "do": [
            "问他：能说话吗？能咳出来吗（能咳就别拍背）",
            "不能说话、脸憋红发紫时，马上打 120",
            "若你学过海姆立克，请立即施救；没学过就大声找会的人",
        ],
        "dont": [
            "不要往嘴里硬塞水或食物",
            "不要把手伸进喉咙乱抠",
            "别让他一个人待着，随时会窒息",
        ],
        "links": [
            {"type": "guide", "key": "heimlich", "title": "海姆立克·急救手册", "icon": "🤲"},
        ],
    },
    "stroke_like": {
        "label": "嘴歪 / 半边手脚没力（像中风）", "icon": "🧠", "risk": 3, "phone": "120",
        "do": [
            "快速三问：笑一下嘴歪不歪？平举双臂一只掉不落？说句话清不清楚？",
            "任一条不对，立刻打 120，并说清「疑似中风 + 出现时间」",
            "让患者平躺，头略抬高，身边留人",
        ],
        "dont": [
            "不要给患者吃阿司匹林或任何药（没确认前乱吃更危险）",
            "不要扶他来回走动",
            "不要等他自己好转，中风是按分钟算的",
        ],
        "links": [
            {"type": "card", "key": "stroke", "title": "脑卒中 FAST·引导卡", "icon": "🧠"},
        ],
    },
    "drowning": {
        "label": "溺水（水里 / 刚捞上来）", "icon": "🌊", "risk": 3, "phone": "120",
        "do": [
            "你自己别下水！用竹竿、绳索、救生圈让落水者抓住拖上岸",
            "上岸后先清理口鼻异物，头偏向一侧",
            "马上打 120，观察有没有呼吸，没呼吸就大声找会 CPR 的人",
        ],
        "dont": [
            "绝对不要自己跳下去救（离岸流 / 水草会搭上第二条命）",
            "不要倒挂控水（没用还会耽误抢救）",
            "不要在岸边围观推挤",
        ],
        "links": [
            {"type": "card", "key": "drowning", "title": "溺水急救·引导卡", "icon": "🌊"},
            {"type": "guide", "key": "cpr_aed", "title": "CPR 与 AED 急救手册", "icon": "❤️"},
        ],
    },
    "pregnant": {
        "label": "孕妇", "icon": "🤰", "risk": 3, "phone": "120",
        "do": [
            "先安抚，别让她站立走动，尽量侧卧休息",
            "问清楚：摔没摔到 / 有没有出血 / 孕周多少",
            "打 120 时说明「孕妇 + 孕周 + 有没有出血」，等专业医护",
        ],
        "dont": [
            "不要给她吃任何止痛药",
            "不要试图自己搬运（可能有产科风险）",
            "别让她平躺太久（孕晚期会压血管）",
        ],
        "links": [
            {"type": "card", "key": "pregnant", "title": "孕妇急救·引导卡", "icon": "🤰"},
        ],
    },
    "burn_person": {
        "label": "被烧 / 烫伤", "icon": "🧊", "risk": 2, "phone": "120",
        "do": [
            "用流动冷水冲伤口 15-20 分钟（别用冰块直接敷）",
            "轻轻剪开（不是扯开）粘在伤口上的衣物",
            "用干净纱布松松盖住伤口",
        ],
        "dont": [
            "不要涂牙膏、酱油、香油等偏方",
            "不要挑破水泡",
            "大面积烧伤或脸/喉咙附近烧伤，直接打 120",
        ],
        "links": [
            {"type": "card", "key": "burn", "title": "烧烫伤处理·引导卡", "icon": "🧊"},
        ],
    },
    "break_bone": {
        "label": "手脚变形 / 疑似骨折", "icon": "🦴", "risk": 2, "phone": "120",
        "do": [
            "让伤者保持姿势别动，就地坐着或躺着",
            "用衣服、背包垫住伤处，减少晃动",
            "有出血先处理出血，疑似骨折部位不要强行复位",
        ],
        "dont": [
            "不要拉直、扳正变形的手脚",
            "不要背着他跑（会加重伤情）",
            "不要揉捏伤处判断骨折",
        ],
        "links": [
            {"type": "guide", "key": "fracture", "title": "骨折固定·急救手册", "icon": "🦴"},
            {"type": "guide", "key": "bleeding", "title": "止血与包扎·急救手册", "icon": "🩹"},
        ],
    },
    "elder": {
        "label": "伤者是老人", "icon": "👴", "risk": 1, "phone": "120",
        "do": [
            "老人跌倒千万不要立刻扶，先问清醒不清醒",
            "清醒能说话：保持原位，盖件衣服保暖，等 120",
            "打 120 时主动说「是老人跌倒」，对方会提示要点",
        ],
        "dont": [
            "不要扶起来走两步试试（可能是骨折 / 脑出血）",
            "不要喂水喂饭（可能呛咳）",
            "老人骨质疏松，搬运必须交给专业人员",
        ],
        "links": [
            {"type": "guide", "key": "fracture", "title": "骨折固定·急救手册", "icon": "🦴"},
            {"type": "card", "key": "coma", "title": "昏迷分辨·引导卡", "icon": "😵"},
        ],
    },
    "traffic": {
        "label": "交通事故（撞车 / 翻车）", "icon": "🚗", "risk": 3, "phone": "122+120",
        "do": [
            "你自己站到护栏外 / 车流上游安全处，先别急着冲上去",
            "打 122+120：报事故地点、几辆车、有没有人被困",
            "在来车方向放警示（三角牌 / 亮色物品），挥手示意减速绕行",
        ],
        "dont": [
            "不要站在两车之间看热闹",
            "不要强行拖出车内人员（可能有脊柱伤）",
            "闻到汽油味 / 看到漏油，远离并禁止任何明火",
        ],
        "links": [
            {"type": "guide", "key": "bleeding", "title": "止血与包扎·急救手册", "icon": "🩹"},
            {"type": "guide", "key": "fracture", "title": "骨折固定·急救手册", "icon": "🦴"},
        ],
    },
    "trapped": {
        "label": "有人被困（车里 / 倒塌物下）", "icon": "⛓️", "risk": 3, "phone": "119+120",
        "do": [
            "大声与被困者说话，稳住情绪，问清位置和伤情",
            "打 119+120：报被困人数、位置、压着什么",
            "能看见的出血口，隔着布按压（只做你确定安全的）",
        ],
        "dont": [
            "不要试图抬走重物把人拉出来（会二次坍塌）",
            "不要在倒塌结构旁大声喧哗或多人围观增加重量",
            "不要自己钻进倒塌缝隙里",
        ],
        "links": [],
    },
    "fire_scene": {
        "label": "起火 / 冒烟", "icon": "🔥", "risk": 3, "phone": "119",
        "do": [
            "先撤离到上风向 100 米外，浓烟里别往里冲",
            "立刻打 119：火势、地址、有没有人被困、有没有煤气罐等",
            "提醒周边楼里住户撤离，给消防车让出通道",
        ],
        "dont": [
            "不要围观拍照凑热闹",
            "不要自己冲进去救人（没防护等于添乱）",
            "看到疑似爆炸物/煤气罐，撤离后电话里告诉消防",
        ],
        "links": [
            {"type": "card", "key": "fire", "title": "火灾逃生·引导卡", "icon": "🔥"},
        ],
    },
    "electric_person": {
        "label": "有人触电（还没脱离电源）", "icon": "⚡", "risk": 3, "phone": "120+95598",
        "do": [
            "第一步永远是断电：能找到开关就立刻关总闸；够不到就用干燥木棍挑开电线（脚下垫干燥木板/报纸绝缘）",
            "断电 / 脱离电源前，绝对不要用手碰触电者",
            "马上打 120+95598（电力抢修），说清位置和触电人数",
        ],
        "dont": [
            "不要徒手拉触电者（你会一起被电住）",
            "不要泼水、不要用湿东西碰他",
            "不要靠近垂落电线半径 8-10 米内的范围",
        ],
        "links": [
            {"type": "card", "key": "electric", "title": "触电急救·引导卡", "icon": "⚡"},
        ],
    },
    "wire_down": {
        "label": "电线掉落 / 冒火花", "icon": "⚡", "risk": 3, "phone": "120+95598",
        "do": [
            "别靠近！以电线落点为圆心退开至少 8-10 米",
            "打 120+95598（电力抢修），说清位置和有没有人触电",
            "提醒别人绕行，别让车碾过电线",
        ],
        "dont": [
            "不要用木棍挑、不要用手拉（你以为绝缘的物体也可能导电）",
            "不要踩着水靠近",
            "看到人触电倒地，先断电再碰人，别直接上手拉",
        ],
        "links": [
            {"type": "card", "key": "electric", "title": "触电急救·引导卡", "icon": "⚡"},
        ],
    },
    "gas_smell": {
        "label": "闻到煤气味（疑似泄漏）", "icon": "💨", "risk": 3, "phone": "119",
        "do": [
            "立刻开窗通风，关掉燃气总阀（够得着才做）",
            "带所有人离开房间，到室外再打电话",
            "在安全距离报 119 + 燃气公司",
        ],
        "dont": [
            "不要开灯、开关电器、按门铃（火花会引爆）",
            "不要在室内用手机打电话",
            "不要穿脱毛衣等产生静电的动作",
        ],
        "links": [
            {"type": "card", "key": "gas_poison", "title": "燃气 / 一氧化碳中毒·引导卡", "icon": "💨"},
        ],
    },
    "collapse": {
        "label": "墙倒 / 坍塌 / 落石", "icon": "🧱", "risk": 3, "phone": "119+120",
        "do": [
            "退到开阔安全处，防止二次坍塌",
            "打 119+120：报坍塌位置、有没有人被埋",
            "听到有人呼救，大声回应定位，但不要自己开挖",
        ],
        "dont": [
            "不要钻进废墟找人或搬重物",
            "不要在危墙、倾斜楼体下逗留",
            "不要点明火照明（可能有燃气泄漏）",
        ],
        "links": [],
    },
    "water_flood": {
        "label": "积水 / 水淹 / 涨水", "icon": "🌊", "risk": 2, "phone": "120",
        "do": [
            "积水中不要盲目涉水，水下可能有井盖缺口或漏电",
            "提醒低洼处的人往高处转移，别靠近漩涡处",
            "若看到电线入水，远离并打 95598",
        ],
        "dont": [
            "不要推着电瓶车 / 电器下水",
            "不要在积水里开车或骑车（排气管进水会熄火被困）",
            "不要到桥洞、地下通道躲雨",
        ],
        "links": [
            {"type": "card", "key": "drowning", "title": "溺水急救·引导卡", "icon": "🌊"},
        ],
    },
    "heat_expo": {
        "label": "高温暴晒 / 像中暑", "icon": "☀️", "risk": 2, "phone": "120",
        "do": [
            "把人移到阴凉通风处，解开衣领散热",
            "用湿毛巾擦额头、脖子、腋下降温，少量多次喂水（清醒时）",
            "体温很高、意识模糊、抽搐，立刻打 120",
        ],
        "dont": [
            "不要用冰水猛浇全身（会血管骤缩）",
            "不要一次灌大量冰水",
            "不要把人留在原地暴晒不管",
        ],
        "links": [
            {"type": "card", "key": "heatstroke", "title": "中暑急救·引导卡", "icon": "☀️"},
        ],
    },
    "snake": {
        "label": "有蛇 / 被蛇咬", "icon": "🐍", "risk": 2, "phone": "120",
        "do": [
            "先退开，蛇一般不会主动追人，别去逗它",
            "被咬者保持不动，伤口放低，摘掉戒指手镯（防肿胀卡住）",
            "记住蛇的样子（花纹 / 头型）或拍张照，送医时给医生看",
        ],
        "dont": [
            "不要用嘴吸毒、不要切开伤口",
            "不要冰敷、不要绑太紧的止血带",
            "不要奔跑（加速血液循环毒液扩散）",
        ],
        "links": [
            {"type": "card", "key": "snakebite", "title": "蛇咬伤急救·引导卡", "icon": "🐍"},
        ],
    },
    "crowd": {
        "label": "围观人很多", "icon": "👥", "risk": 1, "phone": "",
        "do": [
            "帮忙把围观人群劝退 2-3 米，留出通风和救援通道",
            "有人晕倒时，围成一圈反而加剧缺氧，请人群散开",
        ],
        "dont": ["不要跟着围观、拍照造成拥堵"],
        "links": [],
    },
    "block_road": {
        "label": "车 / 物堵住救援通道", "icon": "🚧", "risk": 1, "phone": "",
        "do": [
            "引导来车与行人绕行，给救护车 / 消防车腾出通道",
            "能安全移开的障碍物帮忙挪开，移不动就守在这里指引",
        ],
        "dont": ["不要只站在旁边等，通道不畅会耽误黄金救援"],
        "links": [],
    },
    "night": {
        "label": "天黑 / 看不清", "icon": "🌙", "risk": 1, "phone": "",
        "do": [
            "打开手机灯照明，提醒来车这里有情况",
            "穿亮色衣服或挥动亮色物品警示，防止二次事故",
        ],
        "dont": ["不要摸黑走近事故区"],
        "links": [],
    },
    "rain": {
        "label": "下雨 / 地滑", "icon": "🌧️", "risk": 1, "phone": "",
        "do": [
            "注意脚下湿滑，提醒大家慢走别挤",
            "雨天若有电线 / 积水，格外警惕触电，扩大警戒距离",
        ],
        "dont": ["不要靠近积水中的线缆、路灯、广告牌"],
        "links": [],
    },
}

# 兜底通用建议：什么都不选 / 都没命中时给出（零接触、人人可做）
GENERIC_DO = [
    "先保证你自己安全：站到不会挡救援、也不会被二次伤害的地方",
    "打 120：说清「地址 + 几人 + 现在什么情况 + 伤者有无意识」",
    "在安全距离守好现场，挥手引导车辆绕行，给救援让出通道",
    "只做确定零风险的事：帮不上手时，让开通道也是最大的帮忙",
]
GENERIC_DONT = [
    "没受过培训就不要上手做急救动作",
    "不要围观、拍照凑近，堵住救援通道",
]







# ====================== 视图函数（完全按你设计的流程）==================
def index(request):
    """首页：显示上传表单"""
    form = ImageUploadForm()
    return render(request, 'rescue/index.html', {'form': form})


def _detect_scene_visual(img_path):
    """YOLO 客观视觉证据提取（上传预选与分析共用，保证两次识别口径一致）。
    只报“人/车”这类客观基础对象，不推断险情；返回结构化视觉证据。"""
    empty = {
        'person_count': 0, 'car_count': 0,
        'person_conf': 0.0, 'car_conf': 0.0,
        'provider': 'yolo11n',
    }
    img = cv2.imread(img_path)
    if img is None:
        return empty
    results = YOLO_MODEL(img)
    boxes_raw = results[0].boxes
    cls_list = boxes_raw.cls.cpu().tolist()
    xyxy_list = boxes_raw.xyxy.cpu().tolist()
    has_conf = hasattr(boxes_raw, 'conf') and boxes_raw.conf is not None
    conf_list = boxes_raw.conf.cpu().tolist() if has_conf else [1.0] * len(cls_list)
    yolo_names = YOLO_MODEL.names
    img_h, img_w = img.shape[:2]

    PERSON_MIN_CONF = 0.35      # 低于它的人多半是误报，不数
    CAR_MIN_CONF = 0.35         # 放宽，避免真实车祸图里置信度稍低的车漏检
    CAR_MIN_AREA = 0.008        # 车框至少占全图 0.8%（原 1.8% 对真实事故图偏严）
    CAR_CENTER_BAND = (0.03, 0.97)  # 车中心太贴画面边缘的也不算

    veh_kinds = ("car", "truck", "bus")
    person_count = 0
    car_count = 0  # 仅“显著”车辆
    person_conf = 0.0
    car_conf = 0.0
    for (x1, y1, x2, y2), cid, conf in zip(xyxy_list, cls_list, conf_list):
        nm = yolo_names[int(cid)]
        conf = float(conf)
        if nm == "person":
            if conf >= PERSON_MIN_CONF:
                person_count += 1
                person_conf = max(person_conf, conf)
        elif nm in veh_kinds:
            if conf < CAR_MIN_CONF or not img_w or not img_h:
                continue
            bw, bh = max(0.0, x2 - x1), max(0.0, y2 - y1)
            if (bw * bh) / (img_w * img_h) < CAR_MIN_AREA:
                continue  # 太小的车 = 在远处/背景里
            cx = (x1 + x2) / 2.0 / img_w
            if not (CAR_CENTER_BAND[0] <= cx <= CAR_CENTER_BAND[1]):
                continue  # 贴边路过/停在画面角落的车不算事故主体
            car_count += 1
            car_conf = max(car_conf, conf)
    return {
        'person_count': person_count,
        'car_count': car_count,
        'person_conf': round(person_conf, 3),
        'car_conf': round(car_conf, 3),
        'provider': 'yolo11n',
    }


def _infer_scene_from_visual(visual):
    """把 YOLO 的客观对象组合成「场景级判断」（YOLO 只认人/车，不会直接说车祸，
    这里用组合规则把它升级成场景结论，有网/离线都可用）。
    返回 (scene_code, scene_label, reason)；没有足够依据时 code 为 None。"""
    p = visual.get('person_count', 0)
    c = visual.get('car_count', 0)
    if p > 0 and c > 0:
        return ('traffic', '疑似交通事故（车祸）',
                f'同时检测到约 {p} 人 + {c} 辆车，人车同框，疑似车祸')
    if c > 0:
        return ('traffic', '疑似车辆相关事故',
                f'检测到约 {c} 辆车，可能是交通相关场景，请核对是否发生碰撞')
    return (None, '', '')


def _vlm_pre_tags(img_path, visual=None):
    """VLM 读图 → 输出「AI 自己的场景判断 + 大致匹配的标签 code」。
    把本机 YOLO 的人/车计数作为客观证据一起喂给模型，引导它下场景结论（是不是车祸）
    而不是只复述「有人有车」。候选 code 严格过滤在 TAGS_DEF 内；最终由 assess_scene 决定。
    失败 / 未配 key 返回 None，由调用方退回纯 YOLO 逻辑。"""
    api_key = (os.environ.get('LLM_API_KEY') or '').strip()
    if not api_key:
        return None
    base_url = (os.environ.get('LLM_BASE_URL') or 'https://api.deepseek.com/v1').rstrip('/')
    model = (os.environ.get('VLM_MODEL') or 'deepseek-flash').strip()
    timeout = float(os.environ.get('VLM_TIMEOUT', '30'))

    catalog = '\n'.join(f"- {t['code']}：{t['name']}" for g in AI_TAG_GROUPS for t in g['tags'])
    visual_hint = ''
    if visual:
        visual_hint = (
            f"\n本机目标检测（YOLO）的客观计数：约 {visual.get('person_count', 0)} 人、"
            f"{visual.get('car_count', 0)} 辆车。请结合画面和这个计数推断「属于什么场景」"
            f"（例如人车同框多为交通事故/车祸，起火冒烟为火灾，有人躺地可能为倒地昏迷等），"
            f"不要只复述「看到人和车」，要给出场景结论。\n"
        )
    prompt = (
        '你是急救现场图片初筛助手。请仔细看这张图，先判断「这是什么场景/发生了什么事故」，'
        '再据此从标签清单里挑出「大致匹配」的 code（可多选，也可以一个都不选）。\n'
        '只挑画面里真的有依据的，拿不准的不要选；识别可能出错，用户会亲眼核对并修改。\n'
        + visual_hint +
        '\n合法 code 清单：\n' + catalog + '\n\n'
        '只返回一个 JSON 对象，不要多余文字：\n'
        '{"scene": "一句话场景结论（如：疑似车祸、疑似火灾、有人倒地）", '
        '"judgment": "补充你看到的关键依据（如：人车同框、有人倒地流血）", '
        '"codes": ["code1", "code2"]}\n'
        'codes 只能使用上面清单里的 code。'
    )
    try:
        with open(img_path, 'rb') as f:
            b64 = base64.b64encode(f.read()).decode('ascii')
        payload = {
            'model': model,
            'messages': [{
                'role': 'user',
                'content': [
                    {'type': 'text', 'text': prompt},
                    {'type': 'image_url', 'image_url': {'url': 'data:image/jpeg;base64,' + b64}},
                ],
            }],
            'max_tokens': 1500,
            'response_format': {'type': 'json_object'},
        }
        resp = requests.post(
            f'{base_url}/chat/completions',
            headers={'Authorization': f'Bearer {api_key}', 'Content-Type': 'application/json'},
            json=payload,
            timeout=timeout,
        )
        resp.raise_for_status()
        content = resp.json().get('choices', [{}])[0].get('message', {}).get('content') or ''
        obj = json.loads(content)
        codes = _normalize_codes(obj.get('codes'))
        scene = str(obj.get('scene') or '').strip()
        judgment = str(obj.get('judgment') or '').strip()
        return {'codes': codes, 'scene': scene, 'judgment': judgment, 'model': model}
    except Exception as e:  # noqa: BLE001 - 识图失败必须降级，不能让上传 500
        print(f'[VLM] 识图预选失败，退回纯 YOLO：{e}')
        return None


def upload_and_recognize(request):
    """【核心】上传图片 → 有网时 VLM 读图给判断并预选大致标签 + 本地 YOLO 客观人数/车数
    → 返回「AI 判断 + 预选要素 + 标签面板」。用户核对、可改；最终建议由 assess_scene 决定。
    offline=1 时跳过 VLM，退回纯 YOLO 本地识别。"""
    if request.method != 'POST' or not request.FILES.get('image'):
        return JsonResponse({'status': 'error', 'msg': '请上传图片'})

    offline = str(request.POST.get('offline') or '').lower() in ('1', 'true', 'yes')

    # 1. 保存图片
    img_file = request.FILES['image']
    os.makedirs(settings.MEDIA_ROOT, exist_ok=True)
    img_path = os.path.join(settings.MEDIA_ROOT, 'upload.jpg')
    with open(img_path, 'wb+') as f:
        for chunk in img_file.chunks():
            f.write(chunk)

    # 2. YOLO 客观识别（只报“人/车”这类它看得清的基础对象，不推断险情）
    visual = _detect_scene_visual(img_path)
    person_count = visual['person_count']
    car_count = visual['car_count']
    has_car = car_count > 0

    # 3. 场景推断：YOLO 只认人/车，用组合规则把它升级成「场景结论」（人+车→疑似车祸）
    scene_code, scene_label, scene_reason = _infer_scene_from_visual(visual)

    # 4. AI 预选：有网先让 VLM 读图给自己的场景判断 + 大致匹配的标签，再由用户核对修改
    vlm = None if offline else _vlm_pre_tags(img_path, visual)
    if vlm is not None:
        pre = list(vlm['codes'])
        # 融合 YOLO 客观证据：人车同框必补 traffic，避免 VLM 只描述「有人有车」却漏了车祸
        if scene_code and scene_code not in pre:
            pre.append(scene_code)
        scene = vlm['scene'] or scene_label
        judgment = vlm['judgment']
        source = 'vlm'
        detail = judgment or scene_reason
        note = (f"🤖 AI（{vlm['model']}）判断：{scene or '已按画面预选大致匹配的标签'}。"
                + (f"（{detail}）" if detail and detail != scene else "")
                + "黄色是 AI 的预选，可能不准 —— 请亲眼核对，不对的点掉、漏了的补上。")
    else:
        # 离线 / 未配 key / VLM 失败 → 退回纯 YOLO 客观识别 + 组合规则推断
        source = 'yolo'
        scene = scene_label
        judgment = scene_reason
        pre = [scene_code] if scene_code else []
        if scene_code:
            note = (f"📴 本地识别：{scene_reason} → 判断「{scene_label}」并预选（黄色可点掉）。"
                    f"本地模型认不出火/烟等危险，识别可能不准，以你亲眼看到的为准。")
        else:
            person_desc = "没看到清晰的人" if person_count == 0 else f"约 {person_count} 人"
            note = f"📴 本地识别：{person_desc}；认不出火/烟等危险，请按你看到的在下面点选徽章。"

    # 5. 返回：标签面板 + 场景结论 + 预选 code + AI 判断 + 结构化视觉证据
    return JsonResponse({
        'status': 'ok',
        'img_path': '/media/upload.jpg',
        'person_count': person_count,
        'car_count': car_count,
        'visual': visual,
        'scene': scene,
        'scene_code': scene_code,
        'pre': pre,
        'note': note,
        'judgment': judgment,
        'source': source,
        'panel': AI_TAG_GROUPS,
    })


# ---- 旧「人物/场景 + 下拉」文案 → 新标签：兼容历史调用 ----
_LEGACY_TO_TAGS = {
    "溺水": ["drowning"], "河道溺水": ["drowning"],
    "触电": ["electric_person"], "积水触电": ["electric_person"],
    "漏电现场": ["electric_person"], "漏电": ["electric_person"],
    "火灾现场": ["fire_scene"], "易燃物起火": ["fire_scene"], "爆炸隐患区域": ["fire_scene"],
    "车祸现场": ["traffic"], "车辆剐蹭": ["traffic"], "道路坍塌": ["traffic"],
    "地震坍塌": ["collapse"], "墙体倒塌": ["collapse"], "高空坠物": ["collapse"],
    "老人摔倒": ["down", "elder"], "老人晕厥": ["down", "elder"], "老人外伤出血": ["bleeding", "elder"],
    "外伤出血": ["bleeding"], "骨折扭伤": ["break_bone"], "烧烫伤": ["burn_person"],
    "孕妇临产": ["pregnant"], "儿童磕碰": ["bleeding"], "轻微擦伤": ["bleeding"],
    "积水路段": ["water_flood"], "危险施工场景": ["collapse"],
    "身体不适": [], "其他危险场景": [],
}

# 补充细节文本框里的关键词 → 自动补标签
# （用户主动「说人话」描述时也认场景，AI 不猜、只认用户说的）
_DETAIL_TO_TAGS = [
    ("老人", "elder"), ("孕妇", "pregnant"),
    ("夜间", "night"), ("晚上", "night"), ("凌晨", "night"),
    ("雨天", "rain"), ("下雨", "rain"), ("暴雨", "rain"),
    ("起火", "fire_scene"), ("着火", "fire_scene"), ("冒烟", "fire_scene"),
    ("烧起来", "fire_scene"), ("火灾", "fire_scene"),
    ("撞车", "traffic"), ("车祸", "traffic"), ("翻车", "traffic"), ("被车撞", "traffic"),
    ("溺水", "drowning"), ("落水", "drowning"), ("掉水里", "drowning"), ("河里", "drowning"),
    ("触电", "electric_person"), ("电到了", "electric_person"), ("漏电", "electric_person"),
]

_PHONE_NAME = {'120': '急救', '119': '火警', '122': '交警', '110': '报警', '95598': '电力抢修'}


def _uniq(seq):
    out = []
    for x in seq:
        if x not in out:
            out.append(x)
    return out


def _normalize_codes(raw_list):
    """过滤出 TAGS_DEF 中真实存在的标签 code（去重、保序）"""
    out, seen = [], set()
    for c in raw_list or []:
        c = str(c or '').strip()
        if c in TAGS_DEF and c not in seen:
            seen.add(c)
            out.append(c)
    return out


def _phone_hint(phone_str):
    """把 '122+120' / '120，95598' 之类整理成可读的拨号提示"""
    parts = []
    for seg in str(phone_str or '').replace('，', ',').replace('+', ',').split(','):
        seg = seg.strip()
        if seg and seg not in parts:
            parts.append(seg)
    if not parts:
        parts = ['120']
    return ' / '.join(f'{p}（{_PHONE_NAME[p]}）' if p in _PHONE_NAME else p for p in parts)


def analyze_final(request):
    """【最终分析】接收多选「现场要素标签」→ 多模态融合（视觉 + 确认 + 文字）
    → 输出结构化建议、判断依据、冲突/信息不足提示。"""
    if request.method != 'POST':
        return JsonResponse({'status': 'error', 'msg': '请求方式错误'})

    # 1. 取标签（多选）+ 补充细节文本；兼容旧 single 下拉参数
    codes = _normalize_codes(request.POST.getlist('tags'))
    detail = request.POST.get('detail', '').strip()
    if not codes:
        selected = request.POST.get('selected', '')
        legacy = []
        for kw, cds in _LEGACY_TO_TAGS.items():
            if selected and kw in selected:
                legacy += cds
        codes = _normalize_codes(legacy)

    # 2. 读取图片并提取视觉证据（复用上传的图，与上传阶段同一套检测口径）
    img_path = os.path.join(settings.MEDIA_ROOT, 'upload.jpg')
    visual = _detect_scene_visual(img_path)

    # 3. 多模态证据融合（视觉 + 用户确认 + 文字描述）→ 风险/置信度/依据/建议
    result = assess_scene(
        visual=visual,
        tags=codes,
        detail=detail,
        tags_def=TAGS_DEF,
        generic_do=GENERIC_DO,
        generic_dont=GENERIC_DONT,
        env_keywords=TIME_ENV_KEYWORDS,
    )

    payload = {
        'status': 'ok',
        'img_path': '/media/upload.jpg',
        'person_count': visual['person_count'],
    }
    payload.update(result)
    return JsonResponse(payload)


# ====================== 新增：应急预案备忘录功能 ======================
# 推荐词库
RECOMMEND_DATA = {
    "地震": "急救包：水、压缩饼干、手电筒、哨子、急救药品、保暖毯、备用电池、口罩、消毒凝胶、手套",
    "火灾": "急救包：灭火器、防毒面具、防火手套、救生绳、手电筒、创可贴、消毒棉片",
    "溺水": "急救包：救生圈、浮力衣、急救毯、止血带、消毒用品、防水手电筒",
    "触电": "急救包：绝缘手套、绝缘棒、急救面罩、消毒用品、止血工具"
}

# 备忘录页面
def memo_page(request):
    return render(request, "rescue/memo.html")

# 获取推荐内容
@csrf_exempt
def get_recommend(request):
    if request.method == "GET":
        title = request.GET.get("title", "").strip()
        recommend = RECOMMEND_DATA.get(title, "")
        return JsonResponse({"recommend": recommend})
    return JsonResponse({"error": "请求方法错误"}, status=400)

# ====================== 应急档案 / 备忘录 通用工具 ======================
# 档案结构化字段清单（mtype='profile' 时读写）
PROFILE_FIELDS = ['real_name', 'relation', 'blood_type', 'allergies', 'diseases',
                  'medication', 'address', 'id_card', 'emergency_contact', 'emergency_phone',
                  'gestational_week']


def _memo_to_dict(m):
    """把 EmergencyMemo 转成接口字典（档案类型会带上全部结构化字段）"""
    d = {
        'id': m.id,
        'mtype': m.mtype,
        'title': m.title,
        'todo': m.todo,
        'custom': m.custom or '',
        'created_at': m.created_at.strftime('%Y-%m-%d %H:%M') if m.created_at else '',
    }
    if m.mtype == 'profile':
        for f in PROFILE_FIELDS:
            d[f] = getattr(m, f) or ''
        d['age'] = m.age
        # 是否老人（年龄≥60），供卡片联动提示"骨质疏松/骨折风险"
        d['is_elder'] = bool(m.age and int(m.age) >= 60)
        # 病历 / 检查报告图片附件
        d['attachments'] = [{'id': a.id, 'url': a.image, 'name': a.name or ''}
                            for a in m.attachments.all()]
    elif m.mtype == 'company':
        # 公司 / 场所档案：补地址，供列表与地震演示展示
        d['address'] = m.address or ''
    return d


def _gen_profile_title(user, data):
    """生成不重复的档案标题：应急档案·称呼/姓名（重名自动加序号）"""
    base = '应急档案·' + (data.get('real_name') or data.get('relation') or '未命名')
    title, n = base, 2
    while EmergencyMemo.objects.filter(user=user, mtype='profile', title=title).exists():
        title = f'{base}（{n}）'
        n += 1
    return title


# 保存：mtype=memo 普通备忘录（标题唯一）/ mtype=profile 应急档案（结构化字段）
@csrf_exempt
def save_memo(request):
    if request.method != "POST":
        return JsonResponse({"error": "请求方法错误"}, status=400)

    mtype = request.POST.get("mtype", "memo").strip()
    if mtype not in ('memo', 'profile', 'company'):
        mtype = 'memo'
    title = request.POST.get("title", "").strip()
    todo = request.POST.get("todo", "").strip()
    custom = request.POST.get("custom", "").strip()
    mid = request.POST.get("id", "").strip()

    # ---------- 应急档案（结构化问卷） ----------
    if mtype == 'profile':
        data = {f: request.POST.get(f, '').strip() for f in PROFILE_FIELDS}
        age_raw = request.POST.get('age', '').strip()
        data['age'] = int(age_raw) if age_raw.isdigit() else None

        if mid and mid.isdigit():
            obj = EmergencyMemo.objects.filter(id=mid, user=request.user, mtype='profile').first()
            if not obj:
                return JsonResponse({"error": "档案不存在"}, status=404)
        else:
            obj = EmergencyMemo(user=request.user, mtype='profile')

        obj.title = title or _gen_profile_title(request.user, data)
        obj.todo = ''
        obj.custom = ''
        for k, v in data.items():
            setattr(obj, k, v)
        # 新建时防与备忘录 / 公司档案同名导致唯一约束报错
        if not obj.pk:
            dup = EmergencyMemo.objects.filter(user=request.user, title=obj.title).exclude(mtype='profile')
            if dup.exists():
                return JsonResponse({"error": "该称呼与已有内容重名，请补充姓名 / 称呼加以区分"}, status=400)
        obj.save()
        return JsonResponse({"status": "success", "id": obj.id})

    # ---------- 公司 / 场所档案（逃生预案：title=场所名, address, todo=逃生要点, custom=补充） ----------
    if mtype == 'company':
        if not title:
            return JsonResponse({"error": "公司 / 场所名称不能为空"}, status=400)
        # 标题与其他类型内容冲突时（如备忘录同名）给出明确提示，避免唯一约束报错
        qs = EmergencyMemo.objects.filter(user=request.user, title=title)
        if mid and mid.isdigit():
            qs = qs.exclude(pk=int(mid))
        if qs.exists():
            return JsonResponse({"error": "该名称与其他内容重复，请换一个名称"}, status=400)

        if mid and mid.isdigit():
            obj = EmergencyMemo.objects.filter(id=mid, user=request.user, mtype='company').first()
            if not obj:
                return JsonResponse({"error": "公司档案不存在"}, status=404)
        else:
            obj = EmergencyMemo(user=request.user, mtype='company')

        obj.title = title
        obj.address = request.POST.get('address', '').strip()
        obj.todo = todo
        obj.custom = custom
        # 清空健康类结构化字段，避免与家人档案串数据
        for f in PROFILE_FIELDS:
            setattr(obj, f, '')
        obj.age = None
        obj.save()
        return JsonResponse({"status": "success", "id": obj.id})

    # ---------- 普通备忘录（原逻辑） ----------
    if not title:
        return JsonResponse({"error": "标题不能为空"}, status=400)
    # 标题被其他类型（家人档案 / 公司档案）占用时拒绝保存，防止覆盖串数据
    qs_conflict = EmergencyMemo.objects.filter(user=request.user, title=title)
    if mid and mid.isdigit():
        qs_conflict = qs_conflict.exclude(pk=int(mid))
    conflict = qs_conflict.first()
    if conflict and conflict.mtype != 'memo':
        return JsonResponse({"error": "该标题已被其他类型内容占用，请换一个标题"}, status=400)
    if mid and mid.isdigit():
        obj = EmergencyMemo.objects.filter(id=mid, user=request.user, mtype='memo').first()
        if obj:
            obj.title = title
            obj.todo = todo
            obj.custom = custom
            obj.save()
            return JsonResponse({"status": "success", "id": obj.id, "created": False})
    memo, created = EmergencyMemo.objects.update_or_create(
        user=request.user,
        title=title,
        defaults={"todo": todo, "custom": custom}
    )
    return JsonResponse({"status": "success", "created": created, "id": memo.id})


# 获取详情：支持按 id 或标题
@csrf_exempt
def get_memo(request):
    if request.method == "GET":
        mid = request.GET.get("id", "").strip()
        title = request.GET.get("title", "").strip()
        qs = EmergencyMemo.objects.filter(user=request.user)
        obj = qs.filter(id=mid).first() if mid.isdigit() else qs.filter(title=title).first()
        if not obj:
            return JsonResponse({"error": "未找到该内容"}, status=404)
        return JsonResponse(_memo_to_dict(obj))
    return JsonResponse({"error": "请求方法错误"}, status=400)


# 删除：支持按 id 或标题
@csrf_exempt
def delete_memo(request):
    if request.method == "POST":
        mid = request.POST.get("id", "").strip()
        title = request.POST.get("title", "").strip()
        qs = EmergencyMemo.objects.filter(user=request.user)
        obj = qs.filter(id=mid).first() if mid.isdigit() else qs.filter(title=title).first()
        if not obj:
            return JsonResponse({"error": "未找到该内容"}, status=404)
        obj.delete()
        return JsonResponse({"status": "success", "msg": "删除成功"})
    return JsonResponse({"error": "请求方法错误"}, status=400)


# 获取所有内容列表（备忘录 + 档案，按时间倒序）
@csrf_exempt
def list_memo(request):
    if request.method == "GET":
        memos = EmergencyMemo.objects.filter(user=request.user).order_by('-created_at', '-id')
        data = [_memo_to_dict(m) for m in memos]
        # 附加关联清单（备忘录或档案生成的清单都显示 🧾 符号）
        cl_map = {}
        cls = Checklist.objects.filter(user=request.user).prefetch_related('items')
        for cl in cls:
            key = cl.memo_id or cl.profile_id
            if key:
                cl_map.setdefault(key, []).append(_checklist_dict(cl))
        for d in data:
            d['checklists'] = cl_map.get(d['id'], [])
        return JsonResponse(data, safe=False)
    return JsonResponse({"error": "请求方法错误"}, status=400)


# 搜索：匹配备忘录标题 或 档案姓名/称呼
@csrf_exempt
def search_memo(request):
    if request.method == "GET":
        keyword = request.GET.get("keyword", "").strip()
        qs = EmergencyMemo.objects.filter(user=request.user)
        if keyword:
            qs = qs.filter(Q(title__icontains=keyword) | Q(real_name__icontains=keyword))
        qs = qs.order_by('-created_at', '-id')
        return JsonResponse([_memo_to_dict(m) for m in qs], safe=False)
    return JsonResponse({"error": "请求方法错误"}, status=400)


# 应急档案列表（供紧急引导卡片做变量注入：返回全部结构化字段）
@csrf_exempt
def profile_list(request):
    if request.method != "GET":
        return JsonResponse({"error": "请求方法错误"}, status=400)
    if not request.user.is_authenticated:
        return JsonResponse({"error": "未登录"}, status=401)
    profiles = EmergencyMemo.objects.filter(user=request.user, mtype='profile').order_by('-created_at', '-id')
    return JsonResponse([_memo_to_dict(m) for m in profiles], safe=False)


# 上传病历 / 检查报告图片（备份到档案）
@csrf_exempt
def profile_upload(request):
    """接收档案图片：POST multipart，字段 profile_id + file"""
    if request.method != "POST":
        return JsonResponse({"error": "请求方法错误"}, status=400)
    if not request.user.is_authenticated:
        return JsonResponse({"error": "未登录"}, status=401)
    pid = request.POST.get("profile_id", "").strip()
    profile = EmergencyMemo.objects.filter(id=pid, user=request.user, mtype='profile').first() if pid.isdigit() else None
    if not profile:
        return JsonResponse({"error": "档案不存在"}, status=404)

    f = request.FILES.get("file")
    if not f:
        return JsonResponse({"error": "未收到文件"}, status=400)
    # 仅允许图片，限制大小 10MB
    ext = os.path.splitext(f.name)[1].lower()
    if ext not in ('.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'):
        return JsonResponse({"error": "仅支持 jpg/png/webp/gif/bmp 图片"}, status=400)
    if f.size > 10 * 1024 * 1024:
        return JsonResponse({"error": "单张图片不能超过 10MB"}, status=400)

    user_dir = os.path.join(settings.MEDIA_ROOT, 'medical', str(request.user.id))
    os.makedirs(user_dir, exist_ok=True)
    fname = f"{int(time.time() * 1000)}_{random.randint(1000, 9999)}{ext}"
    with open(os.path.join(user_dir, fname), 'wb+') as dst:
        for chunk in f.chunks():
            dst.write(chunk)
    url = f"/media/medical/{request.user.id}/{fname}"

    att = ProfileAttachment.objects.create(profile=profile, image=url,
                                           name=(f.name or '')[:100])
    return JsonResponse({"status": "ok", "id": att.id, "url": url, "name": att.name})


# 删除档案图片附件
@csrf_exempt
def profile_attachment_delete(request):
    if request.method != "POST":
        return JsonResponse({"error": "请求方法错误"}, status=400)
    aid = request.POST.get("id", "").strip()
    att = ProfileAttachment.objects.filter(id=aid, profile__user=request.user).first() if aid.isdigit() else None
    if not att:
        return JsonResponse({"error": "附件不存在"}, status=404)
    # 删除本地文件（容错）
    if att.image.startswith('/media/'):
        p = os.path.join(settings.MEDIA_ROOT, att.image[len('/media/'):])
        if os.path.exists(p):
            try:
                os.remove(p)
            except OSError:
                pass
    att.delete()
    return JsonResponse({"status": "ok"})


# ====================== 应急清单（待办） ======================
def _checklist_dict(cl):
    """序列化清单（含条目与完成进度）"""
    items = [{
        'id': it.id, 'name': it.name, 'qty': it.qty or '', 'note': it.note or '',
        'certified': it.certified, 'badge': it.badge or '', 'brand': it.brand or '',
        'done': it.done,
    } for it in cl.items.all()]
    return {
        'id': cl.id, 'title': cl.title, 'source': cl.source,
        'memo_id': cl.memo_id, 'profile_id': cl.profile_id,
        'items': items, 'total': len(items),
        'done': sum(1 for i in items if i['done']),
        'created_at': cl.created_at.strftime('%Y-%m-%d %H:%M') if cl.created_at else '',
    }


@csrf_exempt
def checklist_list(request):
    """获取当前用户的全部清单（含条目）"""
    if request.method != "GET":
        return JsonResponse({"error": "请求方法错误"}, status=400)
    if not request.user.is_authenticated:
        return JsonResponse({"error": "未登录"}, status=401)
    cls = Checklist.objects.filter(user=request.user).prefetch_related('items')
    return JsonResponse([_checklist_dict(cl) for cl in cls], safe=False)


@csrf_exempt
def checklist_create(request):
    """创建清单（推荐加入 / 档案衍生 / 手动自建），同名清单幂等返回已存在"""
    if request.method != "POST":
        return JsonResponse({"error": "请求方法错误"}, status=400)
    if not request.user.is_authenticated:
        return JsonResponse({"error": "未登录"}, status=401)
    title = request.POST.get("title", "").strip()
    if not title:
        return JsonResponse({"error": "清单标题不能为空"}, status=400)
    source = request.POST.get("source", "manual").strip()
    if source not in ('memo', 'profile', 'manual'):
        source = 'manual'
    memo_id = request.POST.get("memo_id", "").strip()
    profile_id = request.POST.get("profile_id", "").strip()
    items_raw = request.POST.get("items", "")  # JSON 字符串数组

    exist = Checklist.objects.filter(user=request.user, title=title).first()
    if exist:
        return JsonResponse({"status": "exists", "id": exist.id})

    cl = Checklist.objects.create(user=request.user, title=title[:50], source=source)
    if memo_id.isdigit():
        m = EmergencyMemo.objects.filter(id=memo_id, user=request.user).first()
        if m:
            cl.memo = m
    if profile_id.isdigit():
        p = EmergencyMemo.objects.filter(id=profile_id, user=request.user, mtype='profile').first()
        if p:
            cl.profile = p
    cl.save()

    if items_raw:
        try:
            items = json.loads(items_raw)
        except Exception:
            items = []
        if isinstance(items, list):
            for i, it in enumerate(items):
                if not isinstance(it, dict) or not it.get('name'):
                    continue
                ChecklistItem.objects.create(
                    checklist=cl,
                    name=str(it.get('name', ''))[:100],
                    qty=str(it.get('qty', ''))[:50],
                    note=str(it.get('note', ''))[:200],
                    certified=bool(it.get('certified')),
                    badge=str(it.get('badge', ''))[:100],
                    brand=str(it.get('brand', ''))[:100],
                    sort_order=i,
                )
    return JsonResponse({"status": "ok", "id": cl.id})


@csrf_exempt
def checklist_delete(request):
    """删除清单（叉掉）"""
    if request.method != "POST":
        return JsonResponse({"error": "请求方法错误"}, status=400)
    cid = request.POST.get("id", "").strip()
    cl = Checklist.objects.filter(id=cid, user=request.user).first() if cid.isdigit() else None
    if not cl:
        return JsonResponse({"error": "清单不存在"}, status=404)
    cl.delete()
    return JsonResponse({"status": "ok"})


@csrf_exempt
def checklist_toggle(request):
    """勾选/取消清单条目"""
    if request.method != "POST":
        return JsonResponse({"error": "请求方法错误"}, status=400)
    iid = request.POST.get("id", "").strip()
    done_raw = request.POST.get("done", "").strip()
    it = ChecklistItem.objects.filter(id=iid, checklist__user=request.user).first() if iid.isdigit() else None
    if not it:
        return JsonResponse({"error": "条目不存在"}, status=404)
    it.done = done_raw in ('1', 'true', 'True')
    it.save(update_fields=['done'])
    return JsonResponse({"status": "ok", "done": it.done})


@csrf_exempt
def checklist_item_delete(request):
    """删除清单中的单个条目"""
    if request.method != "POST":
        return JsonResponse({"error": "请求方法错误"}, status=400)
    iid = request.POST.get("id", "").strip()
    it = ChecklistItem.objects.filter(id=iid, checklist__user=request.user).first() if iid.isdigit() else None
    if not it:
        return JsonResponse({"error": "条目不存在"}, status=404)
    it.delete()
    return JsonResponse({"status": "ok"})


# 新增：专业人员验证
@csrf_exempt
def user_logout(request):
    logout(request)
    return redirect('login')
# ====================== 新增：自救指南 + 专业救援页面 ======================
def self_rescue(request):
    return render(request, 'rescue/self_rescue.html')


@ensure_csrf_cookie
def knowledge_page(request):
    """知识库：搜索与分类浏览全部急救资料（引导卡/手册/图鉴/官方场景包/我的内容）"""
    return render(request, 'rescue/knowledge.html')


def kb_ask(request):
    """知识库 RAG 智能问答：检索知识库 + 引用来源 + 必要时拒答/降级"""
    if request.method != 'POST':
        return JsonResponse({'status': 'error', 'msg': '仅支持 POST 提问'}, status=405)
    question = ''
    offline = False
    try:
        if request.content_type and 'application/json' in request.content_type:
            payload = json.loads(request.body.decode('utf-8') or '{}')
            question = str(payload.get('question') or '').strip()
            offline = str(payload.get('offline') or '').lower() in ('1', 'true', 'yes')
        else:
            question = str(request.POST.get('question') or '').strip()
            offline = str(request.POST.get('offline') or '').lower() in ('1', 'true', 'yes')
    except Exception:
        return JsonResponse({'status': 'error', 'msg': '请求格式不正确'}, status=400)

    if len(question) < 2:
        return JsonResponse({'status': 'error', 'msg': '请把问题描述得具体一点（至少 2 个字）'}, status=400)
    if len(question) > 300:
        question = question[:300]

    try:
        from . import rag
        result = rag.answer_question(question, offline=offline)
    except Exception as e:  # noqa: BLE001
        print(f'[RAG] kb_ask error: {e}')
        return JsonResponse({
            'status': 'error',
            'msg': '知识库检索暂不可用，请稍后重试或直接浏览下方资料。',
        }, status=500)

    result['status'] = 'ok'
    return JsonResponse(result)


def pro_rescue(request):
    """专业救援页面 - 需要1-3级权限"""
    if not request.user.is_authenticated:
        return redirect('login')

    try:
        profile = UserProfile.objects.get(user=request.user)
    except UserProfile.DoesNotExist:
        profile = UserProfile.objects.create(user=request.user)

        # 检查用户名是否符合专业人员格式，自动更新权限
    profile.update_permission_by_username()

    # 只有1-3级可以访问专业救援页面
    if profile.permission_level > 3:
        # 4级普通用户，跳转到认证页面
        messages.info(request, ' 专业救援模块需要专业人员权限。请先完成认证。')
        return redirect('certify')

    return render(request, 'rescue/pro.html', {'profile': profile})


# ==========================登录注册============================
def user_login(request):
    if request.user.is_authenticated:
        return redirect('index')

    if request.method == 'POST':
        username = request.POST.get('username', '').strip()
        password = request.POST.get('password', '').strip()

        if not username or not password:
            messages.error(request, '用户名和密码不能为空')
            return render(request, 'rescue/login.html')

        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            return redirect('index')
        else:
            messages.error(request, '用户名或密码错误')
            return render(request, 'rescue/login.html')

    return render(request, 'rescue/login.html')


# ====================== 专业人员认证功能 ======================
def certify_page(request):
    """专业人员认证页面"""
    if not request.user.is_authenticated:
        return redirect('login')

    # 获取或创建用户档案
    profile, created = UserProfile.objects.get_or_create(user=request.user)

    # 检查用户名是否符合专业人员格式，自动认证
    if profile.update_permission_by_username():
        messages.success(request, '✅ 系统检测到您是专业人员，已自动认证！')

    if request.method == 'POST':
        action = request.POST.get('action', '')

        if action == 'certify':
            # 拥有证书，输入编号认证
            cert_number = request.POST.get('certificate_number', '').strip()

            # 示例证书编号验证（实际应该连接数据库或API）
            valid_certificates = ['12300090121', '12300090122', '12300090123']

            if cert_number in valid_certificates:
                profile.is_certified = True
                profile.certificate_number = cert_number
                profile.permission_level = 3  # 证书认证后升级为3级
                profile.save()
                messages.success(request, '✅ 认证成功！您已获得专业人员权限（3级）。')
                return redirect('pro')
            else:
                messages.error(request, '❌ 证书编号无效，请检查后重试。')

        elif action == 'enroll':
            # 报名考试，跳转到外部页面
            return redirect('https://www.redcross.org.cn/firstaid/certification.html')

    return render(request, 'rescue/certify.html', {'profile': profile})


def check_certification(request):
    """检查用户是否已认证（AJAX接口）"""
    if not request.user.is_authenticated:
        return JsonResponse({'is_certified': False, 'error': '未登录'})

    try:
        profile = UserProfile.objects.get(user=request.user)
        return JsonResponse({
            'is_certified': profile.is_certified,
            'certificate_number': profile.certificate_number if profile.is_certified else None
        })
    except UserProfile.DoesNotExist:
        return JsonResponse({'is_certified': False})


def user_register(request):
    if request.user.is_authenticated:
        return redirect('index')

    if request.method == 'POST':
        username = request.POST.get('username', '').strip()
        password = request.POST.get('password', '').strip()
        confirm_password = request.POST.get('confirm_password', '').strip()

        if not username or not password or not confirm_password:
            messages.error(request, '所有字段都不能为空')
            return render(request, 'rescue/register.html')

        if password != confirm_password:
            messages.error(request, '两次输入的密码不一致')
            return render(request, 'rescue/register.html')

        if len(password) < 6:
            messages.error(request, '密码长度至少6位')
            return render(request, 'rescue/register.html')

        if User.objects.filter(username=username).exists():
            messages.error(request, '用户名已存在')
            return render(request, 'rescue/register.html')

        # 创建用户
        user = User.objects.create_user(username=username, password=password)

        # 创建用户档案并设置权限等级
        profile = UserProfile.objects.create(user=user)

        # 检查用户名是否符合专业人员格式，自动设置为2级
        if UserProfile.is_professional_username(username):
            profile.permission_level = 2
            profile.save()
            messages.success(request, '✅ 注册成功！系统检测到您是专业人员，已自动认证为2级权限。')
        else:
            messages.success(request, '✅ 注册成功！您当前是普通用户（4级），可通过证书认证升级为3级。')

        login(request, user)
        return redirect('index')

    return render(request, 'rescue/register.html')


def user_logout(request):
    logout(request)
    return redirect('login')


# ====================== 新增：个人中心功能 ======================
def user_profile(request):
    """个人中心页面"""
    if not request.user.is_authenticated:
        return redirect('login')

    # 获取或创建用户档案
    profile, created = UserProfile.objects.get_or_create(user=request.user)

    # 检查用户名是否符合专业人员格式，自动更新权限
    profile.update_permission_by_username()

    if request.method == 'POST':
        action = request.POST.get('action', '')

        if action == 'update_username':
            # 修改用户名
            new_username = request.POST.get('new_username', '').strip()

            if not new_username:
                messages.error(request, '用户名不能为空')
            elif User.objects.filter(username=new_username).exclude(id=request.user.id).exists():
                messages.error(request, '该用户名已被使用')
            else:
                old_username = request.user.username
                request.user.username = new_username
                request.user.save()

                # 重新检查权限等级
                profile.update_permission_by_username()

                messages.success(request, f'✅ 用户名已从 "{old_username}" 修改为 "{new_username}"')

                # 如果新用户名符合专业人员格式，提示自动认证
                if UserProfile.is_professional_username(new_username):
                    messages.info(request, 'ℹ️ 系统检测到您是专业人员，已自动升级为2级权限')

        elif action == 'update_password':
            # 修改密码
            old_password = request.POST.get('old_password', '').strip()
            new_password = request.POST.get('new_password', '').strip()
            confirm_password = request.POST.get('confirm_password', '').strip()

            if not old_password or not new_password or not confirm_password:
                messages.error(request, '所有密码字段都不能为空')
            elif new_password != confirm_password:
                messages.error(request, '两次输入的新密码不一致')
            elif len(new_password) < 6:
                messages.error(request, '新密码长度至少6位')
            elif not request.user.check_password(old_password):
                messages.error(request, '原密码错误')
            else:
                request.user.set_password(new_password)
                request.user.save()
                # 重新登录以保持会话
                login(request, request.user)
                messages.success(request, '✅ 密码修改成功！')

    return render(request, 'rescue/profile.html', {'profile': profile})


# ====================== 新增：人脸识别功能 ======================
def _decode_image(data_url):
    """解析前端传来的 base64 图片数据（data:image/jpeg;base64,xxx）"""
    m = re.match(r'data:image/\w+;base64,(.+)', data_url, re.S)
    if not m:
        return None
    try:
        raw = base64.b64decode(m.group(1))
        nparr = np.frombuffer(raw, np.uint8)
        return cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    except Exception:
        return None


@csrf_exempt
def face_register(request):
    """【个人中心】录入人脸（需登录）"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)

    img = _decode_image(request.POST.get('image', ''))
    if img is None:
        return JsonResponse({'error': '图片数据无效，请重试'}, status=400)

    save_dir = face_utils.get_face_dir(request.user.username)
    try:
        ok, msg = face_utils.register_face(img, save_dir)
    except Exception:
        ok, msg = False, '人脸录入异常，请稍后重试'
    if ok:
        # 录入成功后默认开启「人脸登录」，可随时在个人中心关闭
        open(os.path.join(save_dir, face_utils.ENABLE_FILE), 'w').close()
    return JsonResponse({'status': 'ok' if ok else 'error', 'msg': msg})


@csrf_exempt
def face_login(request):
    """【登录页】人脸登录（公开接口，无需登录）"""
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)

    img = _decode_image(request.POST.get('image', ''))
    if img is None:
        return JsonResponse({'status': 'error', 'msg': '图片数据无效，请重试'})
    if face_utils.detect_face(img) is None:
        return JsonResponse({'status': 'error', 'msg': '未检测到人脸，请正对摄像头后重试'})

    # 遍历所有已开启「人脸登录」的用户进行比对（比对前自愈缺失的模型）
    faces_root = os.path.join(settings.MEDIA_ROOT, face_utils.FACE_DIR_NAME)
    matched = []
    enabled_any = False
    if os.path.isdir(faces_root):
        for uname in os.listdir(faces_root):
            d = os.path.join(faces_root, uname)
            if not os.path.isdir(d):
                continue
            # 自愈：样本存在但模型缺失时重建模型
            if not face_utils.ensure_model(d):
                continue
            # 仅比对「已录入 且 开启人脸登录」的用户
            if not os.path.exists(os.path.join(d, face_utils.ENABLE_FILE)):
                continue
            enabled_any = True
            ok, score = face_utils.match_face(img, d)
            if ok:
                matched.append((score, uname))

    if matched:
        matched.sort(key=lambda x: x[0])
        _, uname = matched[0]
        try:
            user = User.objects.get(username=uname)
        except User.DoesNotExist:
            return JsonResponse({'status': 'error', 'msg': '账号异常，请联系管理员'})
        login(request, user)
        return JsonResponse({'status': 'ok', 'username': uname})

    # 无匹配：区分「没人录入人脸」/「录了但未开启登录」/「录了但人脸不匹配」
    any_enrolled = False
    if os.path.isdir(faces_root):
        any_enrolled = any(
            os.path.isdir(os.path.join(faces_root, u)) and
            (os.path.exists(os.path.join(faces_root, u, face_utils.MODEL_FILE)) or
             os.path.exists(os.path.join(faces_root, u, face_utils.SAMPLE_FILE)))
            for u in os.listdir(faces_root)
        )
    if not any_enrolled:
        return JsonResponse({'status': 'not_enrolled', 'msg': '未检测到已录入的人脸，请登录后前往个人中心进行人脸识别验证'})
    if not enabled_any:
        return JsonResponse({'status': 'no_match', 'msg': '已录入人脸但未开启人脸登录，请登录后在个人中心勾选「允许使用人脸登录」'})
    return JsonResponse({'status': 'no_match', 'msg': '人脸不匹配，请重试或使用密码登录'})


def face_status(request):
    """【个人中心】查询当前用户人脸状态（需登录）"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    d = face_utils.get_face_dir(request.user.username)
    # 自愈：样本存在但模型缺失时重建模型，保证状态实时准确
    enrolled = face_utils.ensure_model(d)
    return JsonResponse({
        'enrolled': enrolled,
        'enabled': enrolled and os.path.exists(os.path.join(d, face_utils.ENABLE_FILE)),
    })


@csrf_exempt
def face_toggle(request):
    """【个人中心】开启/关闭「人脸登录」（需登录）"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)

    enabled = request.POST.get('enabled') == 'true'
    d = face_utils.get_face_dir(request.user.username)
    flag = os.path.join(d, face_utils.ENABLE_FILE)
    if enabled:
        if not face_utils.ensure_model(d):
            return JsonResponse({'error': '请先录入人脸'}, status=400)
        open(flag, 'w').close()
    else:
        if os.path.exists(flag):
            os.remove(flag)
    return JsonResponse({'status': 'ok', 'enabled': enabled})


@csrf_exempt
def face_delete(request):
    """【个人中心】删除人脸数据（需登录）"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    d = face_utils.get_face_dir(request.user.username)
    shutil.rmtree(d, ignore_errors=True)
    return JsonResponse({'status': 'ok'})


# ====================== 新增：用户自定义离线内容 ======================
def _save_custom_image(data_url, username):
    """保存用户上传的 base64 图片，返回 /media/custom/<用户名>/<文件> 相对路径"""
    m = re.match(r'data:image/(\w+);base64,(.+)', data_url, re.S)
    if not m:
        return None
    ext = m.group(1).lower()
    if ext not in ('jpeg', 'jpg', 'png', 'webp', 'gif'):
        ext = 'jpg'
    try:
        raw = base64.b64decode(m.group(2))
    except Exception:
        return None
    user_dir = os.path.join(settings.MEDIA_ROOT, 'custom', username)
    os.makedirs(user_dir, exist_ok=True)
    fname = f'{int(time.time() * 1000)}_{random.randint(1000, 9999)}.{ext}'
    with open(os.path.join(user_dir, fname), 'wb') as f:
        f.write(raw)
    return f'/media/custom/{username}/{fname}'


def _remove_entry_images(entries):
    """删除条目对应的本地图片文件（路径容错）"""
    for e in entries:
        if e.image and e.image.startswith('/media/custom/'):
            p = os.path.join(settings.MEDIA_ROOT, e.image[len('/media/'):])
            if os.path.exists(p):
                try:
                    os.remove(p)
                except OSError:
                    pass


def _entry_json(e):
    return {'id': e.id, 'image': e.image, 'text': e.text, 'sort': e.sort_order,
            'entry_type': e.entry_type or 'card',
            'title': e.title or '', 'icon': e.icon or '', 'risk_level': e.risk_level or '',
            'card_data': e.card_data or ''}


def _folder_json(f):
    return {
        'id': f.id, 'name': f.name, 'icon': f.icon,
        'mode': f.mode or 'album', 'source': f.source or 'custom', 'template_key': f.template_key or '',
        'entries': [_entry_json(e) for e in f.entries.all()],
    }


@csrf_exempt
def custom_my(request):
    """获取当前用户「普通版」的全部自定义内容（需登录，专业版用 pro_custom_my）"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if request.method != 'GET':
        return JsonResponse({'error': '请求方法错误'}, status=400)

    modules = []
    for m in CustomModule.objects.filter(user=request.user, scope='normal'):
        modules.append({
            'id': m.id, 'name': m.name, 'icon': m.icon,
            'folders': [_folder_json(f) for f in m.folders.all()],
        })

    folders_by_key = {}
    for f in CustomFolder.objects.filter(user=request.user, scope='normal').exclude(module_key__isnull=True):
        folders_by_key.setdefault(f.module_key, []).append(_folder_json(f))

    return JsonResponse({'modules': modules, 'folders_by_key': folders_by_key})


@csrf_exempt
def custom_module_create(request):
    """创建自定义模块（需登录，scope: normal=普通版 / pro=专业版）"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)
    name = request.POST.get('name', '').strip()
    if not name:
        return JsonResponse({'error': '模块名不能为空'}, status=400)
    scope = request.POST.get('scope', 'normal').strip() or 'normal'
    if scope not in ('normal', 'pro'):
        scope = 'normal'
    # 专业版内容需要专业人员权限
    if scope == 'pro' and not _profile_can_pro(request.user):
        return JsonResponse({'error': '无权限'}, status=403)
    m = CustomModule.objects.create(user=request.user, name=name[:50], scope=scope)
    return JsonResponse({'status': 'ok', 'id': m.id, 'name': m.name})


@csrf_exempt
def custom_folder_create(request):
    """创建自定义文件夹（需登录，挂在内置主题 module_key 或自定义模块 custom_module_id 下）"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)
    name = request.POST.get('name', '').strip()
    module_key = request.POST.get('module_key', '').strip() or None
    custom_module_id = request.POST.get('custom_module_id', '').strip()
    custom_module_id = int(custom_module_id) if custom_module_id.isdigit() else None

    if not name:
        return JsonResponse({'error': '文件夹名不能为空'}, status=400)
    if not module_key and not custom_module_id:
        return JsonResponse({'error': '必须指定归属（内置主题或自定义模块）'}, status=400)
    if custom_module_id and not CustomModule.objects.filter(id=custom_module_id, user=request.user).exists():
        return JsonResponse({'error': '自定义模块不存在'}, status=404)

    # 继承所属区域：挂在自定义模块下则随模块 scope，挂在内置主题下为普通版
    scope = 'normal'
    if custom_module_id:
        scope = CustomModule.objects.get(id=custom_module_id, user=request.user).scope
        if scope == 'pro' and not _profile_can_pro(request.user):
            return JsonResponse({'error': '无权限'}, status=403)

    # 组内排序 +1
    qs = CustomFolder.objects.filter(user=request.user)
    qs = qs.filter(module_key=module_key) if module_key else qs.filter(custom_module_id=custom_module_id)
    agg = qs.aggregate(m=Max('sort_order'))
    sort_order = (agg['m'] or 0) + 1

    # 展示模式 / 内容来源 / 模板key（风险生成、官方模板预置用）
    mode = request.POST.get('mode', 'album').strip() or 'album'
    if mode not in ('guide', 'album'):
        mode = 'album'
    source = request.POST.get('source', 'custom').strip() or 'custom'
    if source not in ('official', 'custom', 'risk'):
        source = 'custom'
    template_key = (request.POST.get('template_key', '').strip() or '')[:40]

    folder = CustomFolder.objects.create(
        user=request.user, name=name[:50], scope=scope,
        module_key=module_key, custom_module_id=custom_module_id,
        mode=mode, source=source, template_key=template_key,
        sort_order=sort_order,
    )
    return JsonResponse({'status': 'ok', 'id': folder.id, 'name': folder.name})


@csrf_exempt
def custom_entry_add(request):
    """给文件夹添加条目（entry_type: card=卡片 / doc=文档；引导卡片可仅标题+card_data 占位）"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)
    folder_id = request.POST.get('folder_id', '')
    if not folder_id.isdigit():
        return JsonResponse({'error': '参数错误'}, status=400)
    try:
        folder = CustomFolder.objects.get(id=int(folder_id), user=request.user)
    except CustomFolder.DoesNotExist:
        return JsonResponse({'error': '文件夹不存在'}, status=404)
    if folder.scope == 'pro' and not _profile_can_pro(request.user):
        return JsonResponse({'error': '无权限'}, status=403)

    entry_type = request.POST.get('entry_type', 'card').strip() or 'card'
    if entry_type not in ('card', 'doc'):
        entry_type = 'card'
    max_text = 20000 if entry_type == 'doc' else 2000

    text = request.POST.get('text', '').strip()
    image_data = request.POST.get('image', '').strip()
    image_path = _save_custom_image(image_data, request.user.username) if image_data else None

    title = (request.POST.get('title', '').strip() or '')[:50]
    icon = (request.POST.get('icon', '').strip() or '')[:10]
    risk_level = (request.POST.get('risk_level', '').strip() or '')[:10]
    card_data = request.POST.get('card_data', '').strip() or ''

    # 引导卡片占位允许只有标题；普通卡片仍需图片/文字
    if folder.mode == 'guide':
        if not title and not text and not card_data:
            return JsonResponse({'error': '标题或内容不能为空'}, status=400)
    elif not image_path and not text:
        return JsonResponse({'error': '图片和文字至少填一项'}, status=400)

    agg = folder.entries.aggregate(m=Max('sort_order'))
    entry = CustomEntry.objects.create(
        folder=folder, image=image_path, text=text[:max_text],
        entry_type=entry_type,
        title=title, icon=icon, risk_level=risk_level,
        card_data=card_data[:100000],
        sort_order=(agg['m'] or 0) + 1,
    )
    return JsonResponse({'status': 'ok', 'id': entry.id, 'folder_mode': folder.mode})


@csrf_exempt
def custom_entry_edit(request):
    """编辑条目：标题/图标/文字/风险等级/引导数据（card_data）"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)
    entry_id = request.POST.get('id', '')
    if not entry_id.isdigit():
        return JsonResponse({'error': '参数错误'}, status=400)
    try:
        entry = CustomEntry.objects.get(id=int(entry_id), folder__user=request.user)
    except CustomEntry.DoesNotExist:
        return JsonResponse({'error': '内容不存在'}, status=404)
    if entry.folder.scope == 'pro' and not _profile_can_pro(request.user):
        return JsonResponse({'error': '无权限'}, status=403)

    if request.POST.get('title') is not None:
        entry.title = (request.POST.get('title', '').strip() or '')[:50]
    if request.POST.get('icon') is not None:
        entry.icon = (request.POST.get('icon', '').strip() or '')[:10]
    if request.POST.get('risk_level') is not None:
        entry.risk_level = (request.POST.get('risk_level', '').strip() or '')[:10]
    if request.POST.get('text') is not None:
        entry.text = (request.POST.get('text', '').strip() or '')
    if request.POST.get('card_data') is not None:
        entry.card_data = (request.POST.get('card_data', '').strip() or '')[:100000]
    # 编辑图片：传 image(dataURL) 替换；传 clear_image=1 清除；都不传则保留原图
    if request.POST.get('image') is not None:
        img = request.POST.get('image', '').strip()
        if img:
            path = _save_custom_image(img, request.user.username)
            if path:
                _remove_entry_images([entry])
                entry.image = path
        elif request.POST.get('clear_image') == '1':
            _remove_entry_images([entry])
            entry.image = ''
    entry.save()
    return JsonResponse({'status': 'ok', 'id': entry.id})


@csrf_exempt
def custom_delete(request):
    """删除自定义内容：type = module / folder / entry"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)
    obj_type = request.POST.get('type', '')
    obj_id = request.POST.get('id', '')
    if not obj_id.isdigit():
        return JsonResponse({'error': '参数错误'}, status=400)
    oid = int(obj_id)
    empty_module = None
    try:
        if obj_type == 'module':
            obj = CustomModule.objects.get(id=oid, user=request.user)
            _remove_entry_images(CustomEntry.objects.filter(folder__custom_module=obj))
            CustomFolder.objects.filter(custom_module=obj).delete()
        elif obj_type == 'folder':
            obj = CustomFolder.objects.get(id=oid, user=request.user)
            _remove_entry_images(obj.entries.all())
            # 删掉该文件夹后，若所属自定义模块已无任何文件夹，一并删除空模块，
            # 避免残留「幽灵模块」导致重名检测误报、且用户无法在界面上删除
            if obj.custom_module_id:
                m = obj.custom_module
                if m.folders.exclude(id=obj.id).count() == 0:
                    empty_module = m
        elif obj_type == 'entry':
            obj = CustomEntry.objects.get(id=oid, folder__user=request.user)
            _remove_entry_images([obj])
        else:
            return JsonResponse({'error': '类型错误'}, status=400)
    except (CustomModule.DoesNotExist, CustomFolder.DoesNotExist, CustomEntry.DoesNotExist):
        return JsonResponse({'error': '内容不存在'}, status=404)
    obj.delete()
    if empty_module:
        empty_module.delete()
    return JsonResponse({'status': 'ok'})


# ====================== 官方内容单元下载（存到账户「📦 官方内容」模块） ======================
# 单元内容展示在前端官方_catalog 中（folderContents/rescueCards 同源），这里只负责把
# “已下载哪个单元”记到该用户的账户里（source='official'，template_key='off:<uid>' 去重）。
# 后续某单元补上真内容/升级版本时，前端按 template_key 自动指向最新内容，无需重复下载。
OFFICIAL_MODULE_NAME = '📦 官方内容'


@csrf_exempt
def custom_official_download(request):
    """把选中的官方内容单元写入当前用户账户的「📦 官方内容」模块。
    POST body: units = JSON 数组 [{uid, name, icon}, ...]
    同一 uid 去重（template_key='off:<uid>'），可重复下载不会重复入库。
    """
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)
    try:
        raw = json.loads(request.POST.get('units', '[]') or '[]')
    except (ValueError, TypeError):
        return JsonResponse({'error': '参数错误'}, status=400)
    if not isinstance(raw, list) or not raw:
        return JsonResponse({'error': '请先勾选要下载的单元'}, status=400)
    if len(raw) > 60:
        return JsonResponse({'error': '单次最多下载 60 个单元'}, status=400)

    module = CustomModule.objects.filter(
        user=request.user, name=OFFICIAL_MODULE_NAME, scope='normal'
    ).first()
    if not module:
        module = CustomModule.objects.create(
            user=request.user, name=OFFICIAL_MODULE_NAME, icon='📦', scope='normal'
        )

    created, exists, invalid = [], [], []
    for it in raw:
        if not isinstance(it, dict):
            continue
        uid = str(it.get('uid') or '').strip()
        name = (str(it.get('name') or '').strip())[:50]
        icon = (str(it.get('icon') or '📦').strip() or '📦')[:10]
        if not re.match(r'^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$', uid) or not name:
            invalid.append(uid or '?')
            continue
        tkey = 'off:' + uid
        qs = CustomFolder.objects.filter(
            user=request.user, scope='normal', custom_module=module, template_key=tkey
        )
        if qs.exists():
            exists.append(uid)
            continue
        agg = module.folders.aggregate(m=Max('sort_order'))
        CustomFolder.objects.create(
            user=request.user, name=name, icon=icon, scope='normal',
            custom_module=module, mode='album', source='official',
            template_key=tkey, sort_order=(agg['m'] or 0) + 1,
        )
        created.append(uid)

    return JsonResponse({
        'status': 'ok', 'module_id': module.id,
        'created': created, 'exists': exists, 'invalid': invalid,
        'total': module.folders.count(),
    })


# ====================== 新增：专业版自定义（与普通版存储完全隔离） ======================
ZIP_MAX_BYTES = 20 * 1024 * 1024     # 单个压缩包 ≤ 20MB
ZIP_MAX_EXTRACT = 50 * 1024 * 1024   # 解压后总大小 ≤ 50MB（防 zip 炸弹）
ZIP_MAX_FILES = 200                  # 单包最多 200 个文件
ZIP_MAX_IMAGES = 50                  # 单包最多 50 张图片
ZIP_IMG_EXTS = {'.jpg', '.jpeg', '.png', '.webp', '.gif'}
ZIP_TXT_EXTS = {'.txt', '.md'}


def _profile_can_pro(user):
    """当前用户是否有专业版权限（1-3 级）"""
    try:
        return user.profile.permission_level <= 3
    except UserProfile.DoesNotExist:
        return False


def _decode_zip_name(raw_name):
    """zipfile 内文件名默认按 cp437 解码，还原字节后按常见中文编码重解"""
    try:
        raw = raw_name.encode('cp437')
    except (UnicodeEncodeError, LookupError):
        return raw_name
    for enc in ('utf-8', 'gbk', 'gb18030'):
        try:
            return raw.decode(enc)
        except (UnicodeDecodeError, LookupError):
            continue
    return raw_name


def _read_zip_text(path):
    """读取压缩包内文本文件（utf-8 / gbk 兼容）"""
    for enc in ('utf-8', 'gbk', 'gb18030'):
        try:
            with open(path, 'r', encoding=enc) as f:
                return f.read(20000)
        except (UnicodeDecodeError, LookupError, OSError):
            continue
    return ''


def _save_zip_image(src_path, username):
    """读取压缩包内图片，压缩到 800px 内并保存，返回 media 相对路径"""
    img = cv2.imread(src_path)
    if img is None:
        return None
    h, w = img.shape[:2]
    max_side = 800
    if max(h, w) > max_side:
        scale = max_side / max(h, w)
        img = cv2.resize(img, (max(1, int(w * scale)), max(1, int(h * scale))))
    user_dir = os.path.join(settings.MEDIA_ROOT, 'custom', username, 'pro_import')
    os.makedirs(user_dir, exist_ok=True)
    fname = f'{int(time.time() * 1000)}_{random.randint(1000, 9999)}.jpg'
    cv2.imwrite(os.path.join(user_dir, fname), img, [cv2.IMWRITE_JPEG_QUALITY, 85])
    return f'/media/custom/{username}/pro_import/{fname}'


@csrf_exempt
def pro_custom_my(request):
    """获取当前用户「专业版」自定义内容（需登录 + 专业人员权限）"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if not _profile_can_pro(request.user):
        return JsonResponse({'error': '无权限'}, status=403)
    if request.method != 'GET':
        return JsonResponse({'error': '请求方法错误'}, status=400)

    modules = []
    for m in CustomModule.objects.filter(user=request.user, scope='pro'):
        modules.append({
            'id': m.id, 'name': m.name, 'icon': m.icon,
            'folders': [_folder_json(f) for f in m.folders.all()],
        })
    return JsonResponse({'modules': modules})


@csrf_exempt
def pro_custom_import_zip(request):
    """解析专业版压缩包：解压 → 白名单过滤 → 按编号分组 → 返回预览"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if not _profile_can_pro(request.user):
        return JsonResponse({'error': '无权限'}, status=403)
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)

    zip_file = request.FILES.get('zip')
    if not zip_file:
        return JsonResponse({'error': '请选择压缩包'}, status=400)
    if not (zip_file.name or '').lower().endswith('.zip'):
        return JsonResponse({'error': '仅支持 .zip 压缩包'}, status=400)
    if zip_file.size > ZIP_MAX_BYTES:
        return JsonResponse({'error': '压缩包超过 20MB 限制'}, status=400)

    # 保存到临时目录并解压（含 zip slip 路径穿越防护）
    tmp_root = os.path.join(settings.MEDIA_ROOT, 'custom', request.user.username, 'pro_tmp')
    if os.path.exists(tmp_root):
        shutil.rmtree(tmp_root, ignore_errors=True)
    os.makedirs(tmp_root, exist_ok=True)
    zip_path = os.path.join(tmp_root, 'import.zip')
    with open(zip_path, 'wb+') as f:
        for chunk in zip_file.chunks():
            f.write(chunk)

    images = []       # [(原名, 解压后路径)]
    text_by_name = {} # 文件名 -> 文本内容
    try:
        with zipfile.ZipFile(zip_path) as zf:
            infos = zf.infolist()
            if len(infos) > ZIP_MAX_FILES:
                return JsonResponse({'error': f'压缩包内文件过多（超过 {ZIP_MAX_FILES} 个）'}, status=400)
            total_extract = 0
            for info in infos:
                if info.is_dir():
                    continue
                name = _decode_zip_name(info.filename)
                total_extract += info.file_size
                if total_extract > ZIP_MAX_EXTRACT:
                    return JsonResponse({'error': '解压后总大小超过 50MB，疑似压缩包炸弹'}, status=400)
                # zip slip 防护：目标必须位于解压目录内
                dest = os.path.realpath(os.path.join(tmp_root, name))
                if not dest.startswith(os.path.realpath(tmp_root) + os.sep):
                    continue
                ext = os.path.splitext(name)[1].lower()
                if ext not in ZIP_IMG_EXTS and ext not in ZIP_TXT_EXTS:
                    continue
                zf.extract(info, tmp_root)
                if ext in ZIP_IMG_EXTS:
                    images.append((name, dest))
                else:
                    text_by_name[name] = _read_zip_text(dest)
    except zipfile.BadZipFile:
        return JsonResponse({'error': '压缩包已损坏或不是有效的 ZIP 文件'}, status=400)

    if not images:
        return JsonResponse({'error': '压缩包内没有找到图片（支持 jpg/png/webp/gif）'}, status=400)
    if len(images) > ZIP_MAX_IMAGES:
        return JsonResponse({'error': f'图片超过 {ZIP_MAX_IMAGES} 张上限'}, status=400)

    # 自然排序后按编号分组（编号图+同名文本合并；无编号图单独成卡）
    images.sort(key=lambda x: x[0].lower())
    numbered_groups = {}   # 编号 -> {title, image, text}
    order_nums = []        # 编号出现顺序
    plain = []             # 无编号图片（每张一卡）
    for name, path in images:
        base = os.path.splitext(os.path.basename(name))[0]
        m = re.match(r'^(\d{1,4})', base)
        if m:
            num = m.group(1).lstrip('0') or '0'
            if num not in numbered_groups:
                numbered_groups[num] = {'title': num, 'image': path, 'text': ''}
                order_nums.append(num)
            elif not numbered_groups[num]['image']:
                numbered_groups[num]['image'] = path
        else:
            plain.append({'title': '', 'image': path, 'text': ''})

    # 编号卡片：匹配同编号文本（01.jpg + 01.txt → 图+文一张卡）
    for num in order_nums:
        g = numbered_groups[num]
        for tname, tcontent in text_by_name.items():
            tbase = os.path.splitext(os.path.basename(tname))[0]
            tm = re.match(r'^(\d{1,4})', tbase)
            if tm and (tm.group(1).lstrip('0') or '0') == num and tcontent:
                g['text'] = tcontent
                break

    # 最终顺序：编号升序在前，无编号按原序在后
    order_nums.sort(key=lambda x: int(x))
    groups = [numbered_groups[n] for n in order_nums] + plain
    numbered_all = (len(plain) == 0)

    # 预览阶段先压缩保存图片，确认导入时直接复用路径
    for g in groups:
        if g.get('image'):
            g['image'] = _save_zip_image(g['image'], request.user.username)

    tip = None
    if not numbered_all:
        tip = '未检测到文件名编号，已按顺序每张图一张卡片；如需「图片+文字」自动合并，请用「编号.图片.jpg + 编号.文字.txt」同名命名后重新导入'

    return JsonResponse({
        'status': 'ok',
        'numbered': numbered_all,
        'total': len(groups),
        'groups': groups,
        'tip': tip,
    })


@csrf_exempt
def pro_custom_import_confirm(request):
    """确认导入：创建专业版模块 + 文件夹 + 卡片（需登录 + 专业人员权限）"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if not _profile_can_pro(request.user):
        return JsonResponse({'error': '无权限'}, status=403)
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)

    name = request.POST.get('name', '').strip()
    groups_raw = request.POST.get('groups', '')
    if not name:
        return JsonResponse({'error': '模块名不能为空'}, status=400)
    try:
        groups = json.loads(groups_raw)
    except (json.JSONDecodeError, TypeError):
        return JsonResponse({'error': '数据格式错误'}, status=400)
    if not isinstance(groups, list) or not groups:
        return JsonResponse({'error': '没有可导入的内容'}, status=400)

    module = CustomModule.objects.create(user=request.user, name=name[:50], scope='pro')
    folder = CustomFolder.objects.create(
        user=request.user, name=name[:50], scope='pro',
        custom_module=module, sort_order=1,
    )
    count = 0
    for idx, g in enumerate(groups[:ZIP_MAX_IMAGES], start=1):
        if not isinstance(g, dict):
            continue
        image = (g.get('image') or '').strip()
        text = (g.get('text') or '').strip()
        # 图片必须指向本站 media（防止注入外链）
        if image and not image.startswith('/media/custom/'):
            image = ''
        if not image and not text:
            continue
        CustomEntry.objects.create(
            folder=folder, image=image or None, text=text[:2000] or None,
            entry_type='card', sort_order=idx,
        )
        count += 1

    if count == 0:
        module.delete()
        return JsonResponse({'error': '导入内容为空'}, status=400)
    return JsonResponse({'status': 'ok', 'id': module.id, 'count': count})


# ====================== 新增：手势密码（专业救援解锁） ======================
GESTURE_UNLOCK_TTL = 6 * 3600  # 解锁有效期：6 小时
GESTURE_MAX_FAIL = 5           # 连续失败次数上限
GESTURE_LOCK_SECONDS = 30      # 超限后锁定秒数


def _hash_gesture(pattern, username):
    """手势密码哈希（加盐防彩虹表，不存明文）"""
    salt = f'ep_gesture::{username}'
    return hashlib.sha256((salt + '|' + pattern).encode('utf-8')).hexdigest()


def _validate_gesture_pattern(pattern):
    """校验手势序列：返回 (是否有效, 规范化后的序列)"""
    if not pattern:
        return False, None
    try:
        nums = [int(x) for x in pattern.split(',')]
    except (ValueError, AttributeError):
        return False, None
    if not (4 <= len(nums) <= 16):
        return False, None
    if len(set(nums)) != len(nums):   # 不允许重复经过同一点
        return False, None
    if any(n < 0 or n > 15 for n in nums):  # 4×4 共 16 个点，编号 0-15
        return False, None
    return True, ','.join(str(n) for n in nums)


def _get_user_profile(user):
    profile, _ = UserProfile.objects.get_or_create(user=user)
    return profile


@csrf_exempt
def gesture_status(request):
    """查询手势密码状态：是否已设置、当前会话是否已解锁"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    profile = _get_user_profile(request.user)
    unlocked = False
    at = request.session.get('gesture_unlocked_at', 0)
    if at and (time.time() - at) < GESTURE_UNLOCK_TTL:
        unlocked = True
    return JsonResponse({
        'has_pattern': bool(profile.gesture_pattern),
        'unlocked': unlocked,
    })


@csrf_exempt
def gesture_set(request):
    """设置 / 重新设置手势密码（需登录；已设置过则需提供原手势验证）"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)

    profile = _get_user_profile(request.user)
    pattern = request.POST.get('pattern', '').strip()
    ok, norm = _validate_gesture_pattern(pattern)
    if not ok:
        return JsonResponse({'error': '手势不合法：请连接至少 4 个点'}, status=400)

    # 已设置过手势密码时，必须先验证原手势
    if profile.gesture_pattern:
        old = request.POST.get('old_pattern', '').strip()
        if _hash_gesture(old, request.user.username) != profile.gesture_pattern:
            return JsonResponse({'error': '原手势密码验证失败'}, status=403)

    profile.gesture_pattern = _hash_gesture(norm, request.user.username)
    profile.gesture_updated_at = timezone.now()
    profile.save(update_fields=['gesture_pattern', 'gesture_updated_at'])

    # 设置成功后直接视为已解锁
    request.session['gesture_unlocked_at'] = time.time()
    request.session['gesture_fail'] = 0
    request.session['gesture_lock_until'] = 0
    return JsonResponse({'status': 'ok'})


@csrf_exempt
def gesture_verify(request):
    """验证手势密码并解锁（需登录，含失败次数限制）"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)

    profile = _get_user_profile(request.user)
    if not profile.gesture_pattern:
        return JsonResponse({'error': '尚未设置手势密码'}, status=400)

    now = time.time()
    lock_until = request.session.get('gesture_lock_until', 0)
    if lock_until and now < lock_until:
        return JsonResponse({'status': 'locked', 'wait': int(lock_until - now),
                             'msg': '错误次数过多，请稍后再试'})

    pattern = request.POST.get('pattern', '').strip()
    if _hash_gesture(pattern, request.user.username) == profile.gesture_pattern:
        request.session['gesture_unlocked_at'] = now
        request.session['gesture_fail'] = 0
        request.session['gesture_lock_until'] = 0
        return JsonResponse({'status': 'ok'})

    fail = request.session.get('gesture_fail', 0) + 1
    if fail >= GESTURE_MAX_FAIL:
        request.session['gesture_lock_until'] = now + GESTURE_LOCK_SECONDS
        request.session['gesture_fail'] = 0
        return JsonResponse({'status': 'locked', 'wait': GESTURE_LOCK_SECONDS,
                             'msg': f'错误次数过多，请 {GESTURE_LOCK_SECONDS} 秒后再试'})
    request.session['gesture_fail'] = fail
    return JsonResponse({'status': 'error', 'msg': f'手势密码错误，还可尝试 {GESTURE_MAX_FAIL - fail} 次'})


@csrf_exempt
def gesture_clear(request):
    """清除手势密码（需登录，需验证原手势）"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)

    profile = _get_user_profile(request.user)
    if not profile.gesture_pattern:
        return JsonResponse({'error': '尚未设置手势密码'}, status=400)

    pattern = request.POST.get('pattern', '').strip()
    if _hash_gesture(pattern, request.user.username) != profile.gesture_pattern:
        return JsonResponse({'error': '手势密码验证失败'}, status=403)

    profile.gesture_pattern = None
    profile.gesture_updated_at = None
    profile.save(update_fields=['gesture_pattern', 'gesture_updated_at'])

    request.session['gesture_unlocked_at'] = 0
    request.session['gesture_fail'] = 0
    request.session['gesture_lock_until'] = 0
    return JsonResponse({'status': 'ok'})


@csrf_exempt
def gesture_forgot(request):
    """忘记手势密码：验证账号密码后清除手势密码（需登录）。
    用于手势解锁页 / 个人中心忘记手势时的找回措施。"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '未登录'}, status=401)
    if request.method != 'POST':
        return JsonResponse({'error': '请求方法错误'}, status=400)

    profile = _get_user_profile(request.user)
    password = request.POST.get('password', '')
    if not request.user.check_password(password):
        return JsonResponse({'error': '账号密码错误'}, status=403)

    profile.gesture_pattern = None
    profile.gesture_updated_at = None
    profile.save(update_fields=['gesture_pattern', 'gesture_updated_at'])

    request.session['gesture_unlocked_at'] = 0
    request.session['gesture_fail'] = 0
    request.session['gesture_lock_until'] = 0
    return JsonResponse({'status': 'ok'})
