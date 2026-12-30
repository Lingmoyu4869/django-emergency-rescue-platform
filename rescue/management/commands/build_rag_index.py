from django.core.management.base import BaseCommand

from rescue import kb_corpus


class Command(BaseCommand):
    help = '从 folderContents.js / rescueCards.js 重新构建知识库 RAG 语料与索引'

    def handle(self, *args, **options):
        payload = kb_corpus.build_index(verbose=True)
        stats = payload.get('stats', {})
        self.stdout.write(self.style.SUCCESS(
            f"完成：条目 {stats.get('items')}，切块 {stats.get('chunks')}，"
            f"手册 {stats.get('guides')}，图鉴 {stats.get('folders')}，引导卡 {stats.get('cards')}"
        ))
