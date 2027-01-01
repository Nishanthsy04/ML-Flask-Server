import unittest
from unittest.mock import Mock, patch

import app


class PredictionTests(unittest.TestCase):
    def setUp(self):
        self.client = app.app.test_client()
        self.form = {"Month": "7", "Year": "2027", "Subdivision": "KERALA"}

    def test_home(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"KERALA", response.data)

    @patch("app.load_model")
    def test_invalid_requests_never_load_models(self, load):
        for data in [{}, *({**self.form, key: value} for key, value in [
            ("Month", "0"), ("Month", "13"), ("Month", "July"),
            ("Year", ""), ("Year", "2027.5"), ("Year", "-1"),
            ("Subdivision", "UNKNOWN"),
        ])]:
            with self.subTest(data=data):
                response = self.client.post("/", data=data)
                self.assertEqual(response.status_code, 400)
                self.assertIn(b'role="alert"', response.data)
        load.assert_not_called()

    @patch("app.load_model")
    def test_prediction(self, load):
        model = Mock()
        load.return_value = model
        model.predict.return_value = [123.456]
        response = self.client.post("/", data=self.form)
        self.assertEqual(response.status_code, 200)
        load.assert_called_once_with("KERALA")
        model.predict.assert_called_once_with([[2027, 7]])
        self.assertIn(b"123.46", response.data)
