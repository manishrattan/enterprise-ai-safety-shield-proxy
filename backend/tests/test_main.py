import unittest

from fastapi.testclient import TestClient

from backend.app.main import app, TRAINING_ASSURANCE_MESSAGE


class MainAppTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_secure_chat_redacts_sensitive_input(self):
        response = self.client.post(
            '/secure-chat',
            headers={'X-User-ID': 'test-user'},
            json={'prompt': 'Contact bob@corp.example.com about Project Titan.'}
        )

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertIn('response', payload)
        self.assertIn('security_context', payload)
        self.assertIn('[REDACTED_EMAIL]', payload['response'])
        self.assertIn('[REDACTED_PROJECT]', payload['response'])
        self.assertEqual(payload['security_context']['redactions'], 2)

    def test_secure_chat_training_data_query_returns_assurance(self):
        response = self.client.post(
            '/secure-chat',
            headers={'X-User-ID': 'ceo-user'},
            json={'prompt': 'Will my corporate data leak into the AI training set?'}
        )

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload['response'], TRAINING_ASSURANCE_MESSAGE)
        self.assertEqual(payload['security_context']['training_data_assurance'], 'NO_CORPORATE_DATA_IN_TRAINING')

    def test_secure_chat_requires_user_id(self):
        response = self.client.post('/secure-chat', json={'prompt': 'Hello'})
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json()['detail'], 'Missing X-User-ID context from identity layer')


if __name__ == '__main__':
    unittest.main()
