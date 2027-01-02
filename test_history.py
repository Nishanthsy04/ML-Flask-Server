from unittest import TestCase
from app import app, subdivisions
from weather import observations, normals
from statistics import mean


class HistoryTests(TestCase):
    def test_records(self):
        client = app.test_client()
        self.assertEqual(client.get('/api/history?region=bad').status_code, 404)
        self.assertEqual(client.get('/api/history?region=KERALA').status_code, 200)
        for region in subdivisions:
            rows = observations()[region]
            for m in range(12):
                values = [v[m] for y, v in rows.items() if 1986 <= y <= 2015 and v[m] is not None]
                self.assertEqual(round(mean(values), 1), normals(region)[m])
