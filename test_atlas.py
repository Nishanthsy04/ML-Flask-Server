import unittest

from app import app, subdivisions, TABLE
from weather import normals


class AtlasTests(unittest.TestCase):
    def test_distinct_pages(self):
        client = app.test_client()
        self.assertIn(b'Next 12 hours', client.get('/').data)
        self.assertIn(b'Rank all regions', client.get('/regions').data)

    def test_complete_history(self):
        self.assertEqual(len(subdivisions), 36)
        for region in subdivisions:
            self.assertEqual(len(normals(region)), 12)
            self.assertEqual(len(TABLE[region]), 115 * 12)

    def test_kerala_export(self):
        client = app.test_client()
        for year in (2015, 2027, 9999):
            response = client.post('/regions', headers={'Accept': 'application/json'},
                                   data={'Subdivision': 'KERALA', 'Year': year, 'Month': 7})
            self.assertEqual(response.json['mm'], 577.23)
