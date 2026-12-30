# ============================================
# 人脸识别工具模块（零数据库改动，人脸数据存文件）
# 目录：media/faces/<用户名>/
#   model.yml            - 人脸模型（LBPH 有 cv2.face 时；否则存样本图走 dHash）
#   sample.jpg           - 录入时保存的照片
#   face_login_enabled   - 存在该文件 = 允许使用人脸登录
#
# 引擎自动选择：
#   1. 有 cv2.face（opencv-contrib-python）→ LBPH 识别器（更准确）
#   2. 无 cv2.face → dHash 感知哈希比对（零额外依赖，开箱即用）
# ============================================
import os

import cv2
import numpy as np

FACE_DIR_NAME = 'faces'
FACE_SIZE = (200, 200)
MODEL_FILE = 'model.yml'
SAMPLE_FILE = 'sample.jpg'
ENABLE_FILE = 'face_login_enabled'

# 匹配阈值（分数越低越像，可按实际效果微调）
LBPH_THRESHOLD = 75.0   # LBPH 置信度阈值（低于该值视为同一人）
DHASH_THRESHOLD = 12    # dHash 汉明距离阈值（小于等于该值视为同一人）

_cascade = None


def _get_cascade():
    """Haar 人脸检测器（OpenCV 自带级联文件）"""
    global _cascade
    if _cascade is None:
        _cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    return _cascade


def has_face_module():
    """是否有 cv2.face（LBPH 需要 opencv-contrib-python）"""
    return hasattr(cv2, 'face')


def get_face_dir(username):
    """当前用户的人脸数据目录"""
    from django.conf import settings
    return os.path.join(settings.MEDIA_ROOT, FACE_DIR_NAME, username)


def detect_face(img):
    """检测图片中最大的人脸，返回 200x200 灰度图；检测不到返回 None"""
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    faces = _get_cascade().detectMultiScale(gray, 1.1, 5, minSize=(80, 80))
    if len(faces) == 0:
        return None
    x, y, w, h = max(faces, key=lambda f: f[2] * f[3])
    face = gray[y:y + h, x:x + w]
    return cv2.resize(face, FACE_SIZE)


def register_face(img, save_dir):
    """录入人脸：检测 + 保存模型与照片。返回 (是否成功, 提示消息)"""
    face = detect_face(img)
    if face is None:
        return False, '未检测到人脸，请正对摄像头后重试'
    os.makedirs(save_dir, exist_ok=True)
    model_path = os.path.join(save_dir, MODEL_FILE)
    if has_face_module():
        try:
            recognizer = cv2.face.LBPHFaceRecognizer_create()
            recognizer.train([face], np.array([0]))
            recognizer.write(model_path)
        except Exception:
            # LBPH 训练/保存失败时回退到 dHash：保存人脸灰度图作为模型
            cv2.imwrite(model_path, face)
    else:
        # 无 LBPH 时：直接保存灰度人脸样本，比对时用 dHash
        cv2.imwrite(model_path, face)
    cv2.imwrite(os.path.join(save_dir, SAMPLE_FILE), img)
    return True, '人脸录入成功'


def ensure_model(save_dir):
    """自愈：当 sample.jpg 存在但 model.yml 缺失时，用样本图重建模型。
    解决历史遗留 / 部分写入导致「已录入却无法登录、状态不更新」的问题。
    返回目录是否具备可用的模型。"""
    model_path = os.path.join(save_dir, MODEL_FILE)
    if os.path.exists(model_path):
        return True
    sample_path = os.path.join(save_dir, SAMPLE_FILE)
    if not os.path.exists(sample_path):
        return False
    img = cv2.imread(sample_path, cv2.IMREAD_COLOR)
    if img is None:
        return False
    face = detect_face(img)
    if face is None:
        return False
    os.makedirs(save_dir, exist_ok=True)
    if has_face_module():
        try:
            recognizer = cv2.face.LBPHFaceRecognizer_create()
            recognizer.train([face], np.array([0]))
            recognizer.write(model_path)
            return True
        except Exception:
            pass
    cv2.imwrite(model_path, face)
    return True


def match_face(img, save_dir):
    """与已录入人脸比对。返回 (是否匹配, 分数[越低越像])"""
    face = detect_face(img)
    if face is None:
        return False, float('inf')
    model_path = os.path.join(save_dir, MODEL_FILE)
    if not os.path.exists(model_path):
        return False, float('inf')
    if has_face_module():
        recognizer = cv2.face.LBPHFaceRecognizer_create()
        recognizer.read(model_path)
        _, confidence = recognizer.predict(face)
        return confidence <= LBPH_THRESHOLD, float(confidence)
    stored = cv2.imread(model_path, cv2.IMREAD_GRAYSCALE)
    if stored is None:
        return False, float('inf')
    stored = cv2.resize(stored, FACE_SIZE)
    dist = _dhash_distance(stored, face)
    return dist <= DHASH_THRESHOLD, float(dist)


def _dhash(gray):
    """感知哈希：缩放到 9x8，相邻像素亮度比较生成 64 位哈希"""
    resized = cv2.resize(gray, (9, 8))
    return resized[:, 1:] > resized[:, :-1]


def _dhash_distance(a, b):
    """两张人脸 dHash 的汉明距离（0-64，越小越像）"""
    return int(np.count_nonzero(_dhash(a) != _dhash(b)))
