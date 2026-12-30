from django.db import models
from django.contrib.auth.models import User



# 新增：应急预案备忘录模型（memo=普通备忘录 / profile=应急档案）
class EmergencyMemo(models.Model):
    # 字段名、类型 必须和你 MySQL 表完全一致！
    id = models.AutoField(primary_key=True)  # 添加自增主键
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    # 类型：memo=备忘录（原功能）/ profile=应急档案（结构化问卷，供卡片变量注入）
    mtype = models.CharField(max_length=10, default='memo', verbose_name='类型')
    title = models.CharField(max_length=100)  # 去掉 primary_key=True
    todo = models.TextField()
    custom = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True, null=True, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, null=True, verbose_name='更新时间')

    # ===================== 应急档案结构化字段（mtype='profile' 时使用）=====================
    real_name = models.CharField(max_length=50, blank=True, null=True, verbose_name='姓名/称呼')   # 如：爷爷、张三
    relation = models.CharField(max_length=20, blank=True, null=True, verbose_name='与本人关系')   # 自己/父亲/母亲/祖父/祖母/孩子/其他
    age = models.IntegerField(blank=True, null=True, verbose_name='年龄')                          # ≥60 视为老人
    blood_type = models.CharField(max_length=10, blank=True, null=True, verbose_name='血型')       # A型/B型/AB型/O型/未知
    allergies = models.TextField(blank=True, null=True, verbose_name='过敏史')
    diseases = models.TextField(blank=True, null=True, verbose_name='慢性病史')
    medication = models.TextField(blank=True, null=True, verbose_name='日常用药')
    address = models.TextField(blank=True, null=True, verbose_name='详细住址（选填）')             # 120报警自动带出
    id_card = models.CharField(max_length=18, blank=True, null=True, verbose_name='身份证号（选填）')  # 仅身份核验
    emergency_contact = models.CharField(max_length=50, blank=True, null=True, verbose_name='紧急联系人')
    emergency_phone = models.CharField(max_length=20, blank=True, null=True, verbose_name='紧急联系人电话')
    gestational_week = models.CharField(max_length=20, blank=True, null=True, verbose_name='孕周（孕妇档案）')  # 120 报警自动带出

    class Meta:
        # 关键！告诉 Django 直接用你手动建的 `memo` 表，不要自己建
        db_table = "memo"
        unique_together = ('user', 'title')  # 用户+标题唯一
        ordering = ['-created_at', '-id']    # 按时间倒序（新的在前）

    def __str__(self):
        return self.title


# 新增：应急档案图片附件（病历 / 检查报告等，紧急时可出示给医生）
class ProfileAttachment(models.Model):
    profile = models.ForeignKey(EmergencyMemo, on_delete=models.CASCADE, related_name='attachments')
    image = models.CharField(max_length=255, verbose_name='图片路径')   # 如 /media/medical/<user_id>/<file>
    name = models.CharField(max_length=100, blank=True, null=True, verbose_name='说明')
    created_at = models.DateTimeField(auto_now_add=True, null=True, verbose_name='创建时间')

    class Meta:
        db_table = "profile_attachment"
        ordering = ['id']


# 新增：用户扩展信息（用于存储认证信息）
class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')

    # 权限等级：1=管理员, 2=专业人员账号, 3=证书认证, 4=普通用户
    permission_level = models.IntegerField(default=4, verbose_name='权限等级')

    is_certified = models.BooleanField(default=False, verbose_name='是否已认证')
    certificate_number = models.CharField(max_length=50, blank=True, null=True, verbose_name='证书编号')
    certified_at = models.DateTimeField(auto_now_add=True, null=True, verbose_name='认证时间')

    # 真实姓名（可选）
    real_name = models.CharField(max_length=50, blank=True, null=True, verbose_name='真实姓名')

    # 手势密码（专业救援解锁，SHA256 加盐哈希，不存明文）
    gesture_pattern = models.CharField(max_length=128, blank=True, null=True, verbose_name='手势密码哈希')
    gesture_updated_at = models.DateTimeField(null=True, blank=True, verbose_name='手势密码设置时间')

    class Meta:
        db_table = "user_profile"
        verbose_name = "用户档案"
        verbose_name_plural = "用户档案"

    def __str__(self):
        return f"{self.user.username}的档案"

    def get_permission_label(self):
        """获取权限等级标签"""
        labels = {
            1: '管理员',
            2: '专业人员（账号认证）',
            3: '专业人员（证书认证）',
            4: '普通用户'
        }
        return labels.get(self.permission_level, '未知')

    def can_access_pro(self):
        """是否可以访问专业模块（1-3级可以）"""
        return self.permission_level <= 3

    def is_admin(self):
        """是否为管理员"""
        return self.permission_level == 1

    @staticmethod
    def is_professional_username(username):
        """判断用户名是否符合专业人员格式（lmy_dizhen_XXXX 或 lmy_eexd_XXXX）"""
        import re
        # 支持两种格式：lmy_dizhen_XXXX 或 lmy_eexd_XXXX
        pattern = r'^(lmy_dizhen_\d{4}|lmy_eexd_\d{4})$'
        return bool(re.match(pattern, username))

    def update_permission_by_username(self):
        """根据用户名自动更新权限等级"""
        if self.is_professional_username(self.user.username):
            self.permission_level = 2
            self.save(update_fields=['permission_level'])
            return True
        return False


# ====================== 新增：用户自定义离线内容 ======================
# 三级结构：自定义模块(置顶) → 自定义文件夹 → 自定义卡片(图鉴条目)
class CustomModule(models.Model):
    """用户自定义的一级模块（显示在自救模块列表，且置顶）"""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='custom_modules')
    name = models.CharField(max_length=50, verbose_name='模块名')
    icon = models.CharField(max_length=10, default='📁', verbose_name='图标')
    # 所属区域：normal=普通自救版 / pro=专业救援版（两版存储完全隔离）
    scope = models.CharField(max_length=10, default='normal', verbose_name='所属区域')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='创建时间')

    class Meta:
        db_table = "custom_module"
        ordering = ['id']

    def __str__(self):
        return self.name


class CustomFolder(models.Model):
    """用户自定义文件夹（二级，可挂在内置主题下或自定义模块下）"""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='custom_folders')
    name = models.CharField(max_length=50, verbose_name='文件夹名')
    icon = models.CharField(max_length=10, default='📁', verbose_name='图标')
    # 二选一：module_key=挂在内置主题下(如 forest/fire)；custom_module=挂在自定义模块下
    module_key = models.CharField(max_length=30, blank=True, null=True, verbose_name='内置主题key')
    custom_module = models.ForeignKey(CustomModule, on_delete=models.CASCADE, blank=True, null=True,
                                      related_name='folders', verbose_name='所属自定义模块')
    # 所属区域：normal=普通自救版 / pro=专业救援版（与所属模块保持一致）
    scope = models.CharField(max_length=10, default='normal', verbose_name='所属区域')
    # 展示模式：guide=卡片引导（分步引导播放）/ album=图鉴（图文翻页）
    mode = models.CharField(max_length=10, default='album', verbose_name='展示模式')
    # 内容来源：official=官方模板 / custom=用户自制 / risk=风险生成
    source = models.CharField(max_length=10, default='custom', verbose_name='内容来源')
    # 来源模板标识（如 risk:stroke / rescue:fire），用于防重复生成
    template_key = models.CharField(max_length=40, blank=True, default='', verbose_name='来源模板key')
    sort_order = models.IntegerField(default=0, verbose_name='排序')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='创建时间')

    class Meta:
        db_table = "custom_folder"
        ordering = ['sort_order', 'id']

    def __str__(self):
        return self.name


class CustomEntry(models.Model):
    """自定义卡片（图鉴条目：图片+文字，至少一项非空；引导卡片可带完整 card_data）"""
    folder = models.ForeignKey(CustomFolder, on_delete=models.CASCADE, related_name='entries',
                               verbose_name='所属文件夹')
    image = models.CharField(max_length=255, blank=True, null=True, verbose_name='图片路径')
    text = models.TextField(blank=True, null=True, verbose_name='文字内容')
    # 条目类型：card=卡片（图/文，图鉴样式）/ doc=文档（长文，文档样式）
    entry_type = models.CharField(max_length=10, default='card', verbose_name='条目类型')
    # 引导卡片摘要：标题 / 图标 / 风险等级
    title = models.CharField(max_length=50, blank=True, default='', verbose_name='卡片标题')
    icon = models.CharField(max_length=10, blank=True, default='', verbose_name='卡片图标')
    risk_level = models.CharField(max_length=10, blank=True, default='', verbose_name='风险等级')
    # 完整引导数据（JSON）：firstAction/steps/choice/branchSteps/donts/stopSignal/items 等
    card_data = models.TextField(blank=True, null=True, verbose_name='引导卡片数据(JSON)')
    sort_order = models.IntegerField(default=0, verbose_name='排序')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='创建时间')

    class Meta:
        db_table = "custom_entry"
        ordering = ['sort_order', 'id']

    def __str__(self):
        return f'{self.folder.name}#{self.sort_order}'


# ====================== 新增：应急清单（待办） ======================
# 清单独立于备忘录存储，来源：memo=备忘推荐 / profile=档案衍生 / manual=手动创建
class Checklist(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='checklists')
    title = models.CharField(max_length=50, verbose_name='清单标题')
    # 来源：memo=从备忘推荐加入 / profile=从档案衍生 / manual=右下角自建
    source = models.CharField(max_length=10, default='manual', verbose_name='来源')
    # 来源关联（可空）：备忘清单挂 memo，档案衍生挂 profile
    memo = models.ForeignKey(EmergencyMemo, on_delete=models.SET_NULL, null=True, blank=True,
                             related_name='checklists', verbose_name='来源备忘')
    profile = models.ForeignKey(EmergencyMemo, on_delete=models.SET_NULL, null=True, blank=True,
                                related_name='profile_checklists', verbose_name='来源档案')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')

    class Meta:
        db_table = "checklist"
        ordering = ['-created_at', '-id']

    def __str__(self):
        return self.title


class ChecklistItem(models.Model):
    checklist = models.ForeignKey(Checklist, on_delete=models.CASCADE, related_name='items')
    name = models.CharField(max_length=100, verbose_name='物品名')
    qty = models.CharField(max_length=50, blank=True, null=True, verbose_name='数量建议')
    note = models.CharField(max_length=200, blank=True, null=True, verbose_name='说明')
    certified = models.BooleanField(default=False, verbose_name='官方认证/国标')
    badge = models.CharField(max_length=100, blank=True, null=True, verbose_name='认证标注')
    brand = models.CharField(max_length=100, blank=True, null=True, verbose_name='品牌参考')
    done = models.BooleanField(default=False, verbose_name='是否完成')
    sort_order = models.IntegerField(default=0, verbose_name='排序')

    class Meta:
        db_table = "checklist_item"
        ordering = ['sort_order', 'id']

    def __str__(self):
        return self.name
