from django.core.management.base import BaseCommand, CommandError

from rescue.content_audit import audit


class Command(BaseCommand):
    help = '核对内容单源与官方目录/知识库场景包的一致性（断链、缺绑定、新内容归位）'

    def add_arguments(self, parser):
        parser.add_argument('--strict', action='store_true', help='有 warning 也视为失败')
        parser.add_argument('--show-info', action='store_true', help='列出尚未登记进 UNITS 的新内容')

    def handle(self, *args, **options):
        report = audit()
        stats = report['stats']
        self.stdout.write(
            f"单源：手册 {stats['guides']} · 图鉴 {stats['folders']} · 引导卡 {stats['cards']} | "
            f"UNITS {stats['units']}（已收录 {stats['ready_units']} / 编制中 {stats['pending_units']}） | "
            f"已绑定 {stats['bound_refs']} · 场景包 {stats['packs']} / 知识库包 {stats['kb_packs']}"
        )

        for level, label, style in (
            ('errors', '❌ 错误', self.style.ERROR),
            ('warnings', '⚠️ 提醒', self.style.WARNING),
        ):
            items = report[level]
            if items:
                self.stdout.write(style(f'\n{label}（{len(items)}）：'))
                for it in items:
                    self.stdout.write('  ' + it)

        if options['show_info'] and report['info']:
            self.stdout.write(f"\nℹ️ 新内容 / 未登记（{len(report['info'])}）：")
            for it in report['info']:
                self.stdout.write('  ' + it)

        n_err, n_warn = len(report['errors']), len(report['warnings'])
        if n_err or (options['strict'] and n_warn):
            raise CommandError(f'核对未通过：{n_err} 个错误，{n_warn} 个提醒')
        self.stdout.write(self.style.SUCCESS(
            f'\n核对通过：0 个错误，{n_warn} 个提醒'
            + (f'（另有 {len(report["info"])} 条未登记内容，加 --show-info 查看）' if report['info'] else '')
        ))
