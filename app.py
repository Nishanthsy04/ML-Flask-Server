import json
from pathlib import Path

from flask import Flask, render_template, request
from weather import CITIES, normals, forecast, point

app = Flask(__name__, static_folder="public", static_url_path="")
TABLE = json.loads(Path(__file__).with_name("estimates.json").read_text())
subdivisions = list(TABLE)
REPORT = json.loads(Path(__file__).with_name("evaluation.json").read_text())


class RegionalModel:
    def __init__(self, region):
        self.values = TABLE[region]

    def predict(self, samples):
        return [self.values[(min(2015, max(1901, y)) - 1901) * 12 + m - 1]
                for y, m in samples]


def load_model(region):
    return RegionalModel(region)


def page(regional=False, **context):
    return render_template("dashboard.html", regional=regional, report=REPORT["regions"] if regional else {},
                           coords={k: v[:2] for k,v in CITIES.items()}, cities={k: v[2] for k, v in CITIES.items()},
                           regions={r: normals(r) for r in subdivisions}, **context)


@app.get("/")
def dashboard():
    return page()


@app.get("/api/history")
def history():
    from weather import observations
    region = request.args.get("region")
    if region not in TABLE:
        return {"error": "Unknown subdivision"}, 404
    return {"years": observations()[region]}


@app.get("/regions")
def regions():
    return page(True)


@app.get("/api/weather/<city>")
def city_weather(city):
    if city not in CITIES:
        return {"error": "Unknown city"}, 404
    try:
        return forecast(city)
    except (OSError, ValueError):
        return {"error": "Forecast unavailable"}, 503


@app.get("/api/estimate/<city>/<int:month>/<int:year>")
def estimate(city, month, year):
    if city not in CITIES or not 1 <= month <= 12 or not 1000 <= year <= 9999:
        return {"error": "Invalid location or date"}, 400
    model = load_model(CITIES[city][2])
    return {"mm": round(float(model.predict([[year, month]])[0]), 2)}


@app.post("/")
@app.post("/regions")
def predict():
    month = request.form.get("Month", "")
    year = request.form.get("Year", "")
    region = request.form.get("Subdivision")
    if not (month.isdecimal() and len(month) <= 2 and 1 <= int(month) <= 12):
        error = "Choose a month from January to December."
    elif not (len(year) == 4 and year.isdecimal() and int(year) >= 1000):
        error = "Enter a four-digit year."
    elif region not in subdivisions:
        error = "Choose a region from the list."
    else:
        value = load_model(region).predict([[int(year), int(month)]])[0]
        data = dict(mm=round(float(value), 2), region=region, year=int(year), month=int(month))
        if request.accept_mimetypes.best == "application/json":
            return data
        return page(True, prediction=data)
    return page(True, error=error), 400



@app.get("/api/air")
@app.get("/api/point")
def point_weather():
    import time
    lat = request.args.get("lat", type=float)
    lon = request.args.get("lon", type=float)
    if lat is None or lon is None or not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return {"error": "Invalid coordinates"}, 400
    try:
        if request.path == "/api/air":
            from weather import air
            return air(round(lat, 4), round(lon, 4), int(time.time() // 600))
        return point(round(lat, 4), round(lon, 4), int(time.time() // 600))
    except (OSError, ValueError):
        return {"error": "Weather unavailable"}, 503


@app.get("/api/search")
def search():
    from urllib.parse import urlencode
    from urllib.request import urlopen

    name = request.args.get("q", "").strip()
    if not 2 <= len(name) <= 80:
        return {"error": "Enter 2 to 80 characters"}, 400
    params = urlencode(dict(name=name, count=8, language="en"))
    try:
        with urlopen("https://geocoding-api.open-meteo.com/v1/search?" + params, timeout=7) as source:
            return {"results": json.load(source).get("results", [])}
    except (ValueError, OSError):
        return {"error": "Search unavailable"}, 503


if __name__ == "__main__":
    app.run()
