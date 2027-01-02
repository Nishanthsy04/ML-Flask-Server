from unittest import TestCase
from unittest.mock import patch
from app import app


class WorldTests(TestCase):
    def test_invalid(self):
        client = app.test_client()
        for url in ['/api/search?q=a', '/api/point?lat=nan&lon=0', '/api/point?lat=2&lon=190']:
            self.assertEqual(client.get(url).status_code, 400)

    @patch('app.point', return_value={'timezone': 'Asia/Tokyo'})
    def test_point(self, point):
        r = app.test_client().get('/api/point?lat=35&lon=139')
        self.assertEqual(r.json['timezone'], 'Asia/Tokyo')
