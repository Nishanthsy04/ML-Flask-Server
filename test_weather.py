import unittest
from unittest.mock import patch

from app import app, subdivisions
from weather import CITIES, normals


class DashboardTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_history(self):
        for _, _, region in CITIES.values():
            self.assertIn(region, subdivisions)
            self.assertEqual(len(normals(region)), 12)

    def test_unknown_city(self):
        self.assertEqual(self.client.get("/api/weather/Unknown").status_code, 404)

    @patch("app.forecast", side_effect=TimeoutError)
    def test_outage(self, _):
        self.assertEqual(self.client.get("/api/weather/Kochi").status_code, 503)
        self.assertEqual(self.client.get("/").status_code, 200)

    @patch("app.load_model")
    def test_estimate(self, load):
        load.return_value.predict.return_value = [123.45]
        response = self.client.get("/api/estimate/Kochi/7/2027")
        self.assertEqual(response.json["mm"], 123.45)
        load.assert_called_once_with("KERALA")
        self.assertEqual(self.client.get("/api/estimate/Kochi/13/2027").status_code, 400)
