from django.urls import path
from . import views

urlpatterns = [
    # 登录注册
    path('login/', views.user_login, name='login'),
    path('register/', views.user_register, name='register'),
    path('logout/', views.user_logout, name='logout'),

    # 首页 = 紧急引导（原 AI 识别页面移到 /ai/）
    path('', views.self_rescue, name='index'),
    path('ai/', views.index, name='ai_index'),
    path('upload/', views.upload_and_recognize, name='upload'),
    path('analyze/', views.analyze_final, name='analyze'),

    # 自救指南
    path('self-rescue/', views.self_rescue, name='self_rescue'),

    # 知识库：搜索与分类浏览急救资料 / 官方场景包 / 我的内容
    path('knowledge/', views.knowledge_page, name='knowledge'),
    path('api/kb/ask/', views.kb_ask, name='kb_ask'),

    # 专业救援页面
    path('pro/', views.pro_rescue, name='pro'),
    path('certify/', views.certify_page, name='certify'),

    # 备忘录
    path('memo/', views.memo_page, name='memo_page'),
    path('api/recommend/', views.get_recommend, name='get_recommend'),
    path('api/save/', views.save_memo, name='save_memo'),
    path('api/get/', views.get_memo, name='get_memo'),
    path('api/delete/', views.delete_memo, name='delete_memo'),
    path('api/list/', views.list_memo, name='list_memo'),
    path('api/search/', views.search_memo, name='search_memo'),
    path('api/profile/list/', views.profile_list, name='profile_list'),
    path('api/profile/upload/', views.profile_upload, name='profile_upload'),
    path('api/profile/attachment/delete/', views.profile_attachment_delete, name='profile_attachment_delete'),

    # 应急清单（待办）
    path('api/checklist/list/', views.checklist_list, name='checklist_list'),
    path('api/checklist/create/', views.checklist_create, name='checklist_create'),
    path('api/checklist/delete/', views.checklist_delete, name='checklist_delete'),
    path('api/checklist/toggle/', views.checklist_toggle, name='checklist_toggle'),
    path('api/checklist/item/delete/', views.checklist_item_delete, name='checklist_item_delete'),
 # 个人中心
    path('profile/', views.user_profile, name='profile'),

    # 人脸识别
    path('api/face/register/', views.face_register, name='face_register'),
    path('api/face/login/', views.face_login, name='face_login'),
    path('api/face/status/', views.face_status, name='face_status'),
    path('api/face/toggle/', views.face_toggle, name='face_toggle'),
    path('api/face/delete/', views.face_delete, name='face_delete'),

    # 用户自定义离线内容
    path('api/custom/my/', views.custom_my, name='custom_my'),
    path('api/custom/module/create/', views.custom_module_create, name='custom_module_create'),
    path('api/custom/folder/create/', views.custom_folder_create, name='custom_folder_create'),
    path('api/custom/entry/add/', views.custom_entry_add, name='custom_entry_add'),
    path('api/custom/entry/edit/', views.custom_entry_edit, name='custom_entry_edit'),
    path('api/custom/delete/', views.custom_delete, name='custom_delete'),
    path('api/custom/official/download/', views.custom_official_download, name='custom_official_download'),

    # 专业版自定义（与普通版存储隔离，需专业人员权限）
    path('api/custom/pro/my/', views.pro_custom_my, name='pro_custom_my'),
    path('api/custom/pro/import/zip/', views.pro_custom_import_zip, name='pro_custom_import_zip'),
    path('api/custom/pro/import/confirm/', views.pro_custom_import_confirm, name='pro_custom_import_confirm'),

    # 手势密码（专业救援解锁）
    path('api/gesture/status/', views.gesture_status, name='gesture_status'),
    path('api/gesture/set/', views.gesture_set, name='gesture_set'),
    path('api/gesture/verify/', views.gesture_verify, name='gesture_verify'),
    path('api/gesture/clear/', views.gesture_clear, name='gesture_clear'),
    path('api/gesture/forgot/', views.gesture_forgot, name='gesture_forgot'),

]
