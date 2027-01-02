"""City forecasts and regional rainfall history use different geographic scales."""
import csv
import json
import time
from functools import lru_cache
from pathlib import Path
from statistics import mean
from urllib.parse import urlencode
from urllib.request import urlopen

CITIES = {
    "Kochi": (9.93, 76.27, "KERALA"),
    "Bengaluru": (12.97, 77.59, "SOUTH INTERIOR KARNATAKA"),
    "Mumbai": (19.08, 72.88, "KONKAN & GOA"),
    "Chennai": (13.08, 80.27, "TAMIL NADU"),
    "Hyderabad": (17.39, 78.49, "TELANGANA"),
    "Delhi": (28.61, 77.21, "HARYANA DELHI & CHANDIGARH"),
    "Kolkata": (22.57, 88.36, "GANGETIC WEST BENGAL"),
    "Pune": (18.52, 73.86, "MADHYA MAHARASHTRA"),
    "Mysuru": (12.30, 76.64, "SOUTH INTERIOR KARNATAKA"),
    "Mangaluru": (12.91, 74.86, "COASTAL KARNATAKA"),
    "Thiruvananthapuram": (8.52, 76.94, "KERALA"),
    "Jaipur": (26.91, 75.79, "EAST RAJASTHAN"),
}


@lru_cache(maxsize=1)
def observations():
    series = {}
    with Path(__file__).with_name("rainfall_data.csv").open() as source:
        for row in csv.DictReader(source):
            year = int(row["YEAR"])
            values = [float(row[m]) if row[m] not in ("", "NA") else None
                      for m in "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split()]
            series.setdefault(row["SUBDIVISION"], {})[year] = values
    return series


@lru_cache(maxsize=36)
def normals(region):
    with Path(__file__).with_name("rainfall_data.csv").open() as source:
        rows = [r for r in csv.DictReader(source) if r["SUBDIVISION"] == region
                and 1986 <= int(r["YEAR"]) <= 2015]
    return [round(mean(float(r[m]) for r in rows if r[m] not in ("", "NA")), 1)
            for m in "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split()]


def forecast(city):
    return fetch(city, int(time.time() // 600))


@lru_cache(maxsize=24)
def fetch(city, interval):
    lat, lon, _ = CITIES[city]
    return point(lat, lon, interval)


@lru_cache(maxsize=96)
def point(lat, lon, interval):
    query = urlencode(dict(
        latitude=lat, longitude=lon, timezone="auto",
        current="temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,apparent_temperature",
        hourly="temperature_2m,precipitation_probability,precipitation",
        daily="sunrise,sunset,uv_index_max,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,weather_code",
        forecast_days=7))
    with urlopen("https://api.open-meteo.com/v1/forecast?" + query, timeout=9) as response:
        return json.load(response)


@lru_cache(maxsize=96)
def air(lat, lon, interval):
    params = urlencode(dict(latitude=lat, longitude=lon, timezone="auto",
                            current="us_aqi,pm2_5,pm10"))
    url = "https://air-quality-api.open-meteo.com/v1/air-quality?" + params
    with urlopen(url, timeout=9) as response:
        return json.load(response)
