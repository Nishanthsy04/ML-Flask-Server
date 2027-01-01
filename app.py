from flask import render_template, Flask, request

import pickle
from functools import lru_cache
from pathlib import Path

app = Flask(__name__)




# Load models for each city
subdivisions = ['ANDAMAN & NICOBAR ISLANDS', 'ARUNACHAL PRADESH', 'ASSAM & MEGHALAYA', 'BIHAR', 'CHHATTISGARH', 'COASTAL ANDHRA PRADESH', 'COASTAL KARNATAKA', 'EAST MADHYA PRADESH', 'EAST RAJASTHAN', 'EAST UTTAR PRADESH', 'GANGETIC WEST BENGAL', 'GUJARAT REGION', 'HARYANA DELHI & CHANDIGARH', 'HIMACHAL PRADESH', 'JAMMU & KASHMIR', 'JHARKHAND', 'KERALA', 'KONKAN & GOA', 'LAKSHADWEEP', 'MADHYA MAHARASHTRA', 'MATATHWADA', 'NAGA MANI MIZO TRIPURA', 'NORTH INTERIOR KARNATAKA', 'ORISSA', 'PUNJAB', 'RAYALSEEMA', 'SAURASHTRA & KUTCH', 'SOUTH INTERIOR KARNATAKA', 'SUB HIMALAYAN WEST BENGAL & SIKKIM', 'TAMIL NADU', 'TELANGANA', 'UTTARAKHAND', 'VIDARBHA', 'WEST MADHYA PRADESH', 'WEST RAJASTHAN', 'WEST UTTAR PRADESH']


@lru_cache(maxsize=4)
def load_model(subdivision):
    path = Path(__file__).parent / "models" / f"{subdivision}.pkl"
    with path.open("rb") as model_file:
        return pickle.load(model_file)


from weather import CITIES, normals, forecast


@app.get("/")
def dashboard():
    cities = {city: {"region": region, "averages": normals(region)}
              for city, (_, _, region) in CITIES.items()}
    return render_template("dashboard.html", cities=cities)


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


@app.get("/regions")
@app.post("/")
def home():
    if request.method == "GET":
        return render_template("index.html", subdivisions=subdivisions)

    month = request.form.get("Month", "")
    year = request.form.get("Year", "")
    subdivision = request.form.get("Subdivision")
    if not (month.isdecimal() and len(month) <= 2 and 1 <= int(month) <= 12):
        error = "Enter a month from 1 to 12."
    elif not (len(year) == 4 and year.isdecimal() and int(year) >= 1000):
        error = "Enter a four-digit year from 1000 to 9999."
    elif subdivision not in subdivisions:
        error = "Choose a subdivision from the list."
    else:
        model = load_model(subdivision)
        prediction = model.predict([[int(year), int(month)]])[0]
        return render_template(
            "result.html", Month=int(month), Year=int(year),
            subdivision=subdivision, res=round(prediction, 2)
        )

    return render_template("index.html", subdivisions=subdivisions, error=error), 400


if __name__ == "__main__":
    app.run()
