from django.test import SimpleTestCase

from rescue.content_audit import audit


class ContentConsistencyTests(SimpleTestCase):
    """内容单源与官方目录/知识库场景包的一致性校验。

    新增或修改内容后请运行：python manage.py test rescue.tests
    出现断链、ready 缺绑定、引用不存在时会直接失败。
    """

    def test_no_broken_links_or_missing_refs(self):
        report = audit()
        self.assertEqual(
            report['errors'], [],
            '内容一致性核对发现错误：\n' + '\n'.join(report['errors']),
        )

    def test_no_suspicious_pending_with_existing_content(self):
        report = audit()
        self.assertEqual(
            report['warnings'], [],
            '存在疑似「已收录但 UNITS 仍为 pending」的条目，请核对绑定：\n'
            + '\n'.join(report['warnings']),
        )
