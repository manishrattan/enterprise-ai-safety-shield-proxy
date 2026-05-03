import unittest

from backend.app.scanner import PIIScanner, KeywordGuard


class ScannerTests(unittest.TestCase):
    def setUp(self):
        self.scanner = PIIScanner()

    def test_scan_and_redact_email(self):
        text = "Please email me at alice.smith@corp.example.com"
        redacted, entities = self.scanner.scan_and_redact(text)

        self.assertIn('[REDACTED_EMAIL]', redacted)
        self.assertNotIn('alice.smith@corp.example.com', redacted)
        self.assertEqual(len(entities), 1)
        self.assertEqual(entities[0]['type'], 'EMAIL_ADDRESS')

    def test_scan_and_redact_multiple_pii(self):
        text = "User SSN 123-45-6789 and IP 10.20.30.40 use credit card 4111 1111 1111 1111"
        redacted, entities = self.scanner.scan_and_redact(text)

        self.assertIn('[REDACTED_SSN]', redacted)
        self.assertIn('[REDACTED_IP]', redacted)
        self.assertIn('[REDACTED_CREDIT_CARD]', redacted)
        self.assertEqual({entity['type'] for entity in entities}, {'SSN', 'IP_ADDRESS', 'CREDIT_CARD'})

    def test_keyword_guard_redacts_project_name(self):
        guard = KeywordGuard(blocklist=['Project Titan', 'Confidential_M&A'])
        text = 'We should discuss Project Titan and the Confidential_M&A file.'
        redacted, entities = guard.redact(text)

        self.assertIn('[REDACTED_PROJECT]', redacted)
        self.assertNotIn('Project Titan', redacted)
        self.assertNotIn('Confidential_M&A', redacted)
        self.assertEqual(len(entities), 2)
        self.assertEqual(entities[0]['type'], 'INTERNAL_PROJECT')
        self.assertEqual(entities[1]['type'], 'INTERNAL_PROJECT')

    def test_keyword_guard_case_insensitive(self):
        guard = KeywordGuard(blocklist=['Project Titan'])
        text = 'project titan can be leaked.'
        redacted, entities = guard.redact(text)

        self.assertIn('[REDACTED_PROJECT]', redacted)
        self.assertEqual(len(entities), 1)
        self.assertEqual(entities[0]['value'], 'Project Titan')


if __name__ == '__main__':
    unittest.main()
