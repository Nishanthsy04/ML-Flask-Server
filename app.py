from flask import render_template, Flask, request
from flask_cors import CORS
import pickle
from functools import lru_cache
from pathlib import Path

app = Flask(__name__)
CORS(app, origins="*")



# Load models for each city
subdivisions = ['ANDAMAN & NICOBAR ISLANDS', 'ARUNACHAL PRADESH', 'ASSAM & MEGHALAYA', 'BIHAR', 'CHHATTISGARH', 'COASTAL ANDHRA PRADESH', 'COASTAL KARNATAKA', 'EAST MADHYA PRADESH', 'EAST RAJASTHAN', 'EAST UTTAR PRADESH', 'GANGETIC WEST BENGAL', 'GUJARAT REGION', 'HARYANA DELHI & CHANDIGARH', 'HIMACHAL PRADESH', 'JAMMU & KASHMIR', 'JHARKHAND', 'KERALA', 'KONKAN & GOA', 'LAKSHADWEEP', 'MADHYA MAHARASHTRA', 'MATATHWADA', 'NAGA MANI MIZO TRIPURA', 'NORTH INTERIOR KARNATAKA', 'ORISSA', 'PUNJAB', 'RAYALSEEMA', 'SAURASHTRA & KUTCH', 'SOUTH INTERIOR KARNATAKA', 'SUB HIMALAYAN WEST BENGAL & SIKKIM', 'TAMIL NADU', 'TELANGANA', 'UTTARAKHAND', 'VIDARBHA', 'WEST MADHYA PRADESH', 'WEST RAJASTHAN', 'WEST UTTAR PRADESH']


@lru_cache(maxsize=4)
def load_model(subdivision):
    path = Path(__file__).parent / "models" / f"{subdivision}.pkl"
    with path.open("rb") as model_file:
        return pickle.load(model_file)


@app.route("/", methods=["GET", "POST"])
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
