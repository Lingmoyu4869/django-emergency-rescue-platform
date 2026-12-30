# rescue/middleware.py
from django.shortcuts import redirect
from django.conf import settings

class LoginRequiredMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # 不需要登录就能访问的页面（白名单）
        allowed_urls = [
            '/login/',
            '/register/',
            '/admin/',
            '/media/',  # 添加这一行：允许访问媒体文件
            '/static/',  # 可选：允许访问静态文件
            '/api/face/login/',  # 人脸登录接口（未登录也可调用）
        ]

        # 如果用户未登录，且不在白名单 → 强制跳登录
        if not request.user.is_authenticated:
            if not any(request.path.startswith(url) for url in allowed_urls):
                return redirect('login')

        return self.get_response(request)
