from unittest import TestCase
from unittest.mock import patch
from app import app


class AirTests(TestCase):
    @patch("weather.air", side_effect=TimeoutError)
    def test_air_outage(self, air):
        client = app.test_client()
        self.assertEqual(client.get("/api/air?lat=91&lon=10").status_code, 400)
        self.assertEqual(client.get("/api/air?lat=12&lon=77").status_code, 503)
        air.assert_called_once()
