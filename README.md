# Monsoon | India weather and rainfall

Choose one of 12 cities to see current conditions and a seven-day forecast from [Open-Meteo](https://open-meteo.com/). Weather is cached for ten minutes. Only preset city coordinates are sent to the provider. For commercial deployment check provider licensing.

Select a bar to compare the 1986-2015 regional monthly average with an experimental random forest estimate. Year and month alone cannot capture current storms. The training data ends in 2015 and the model has no verified future-year accuracy. The full 36-region form is at /regions.

## Run locally

Use a virtual environment with Python 3.9-3.11 and trusted model files only.

```sh
python -m pip install -r requirements.txt
python -m unittest
python -m flask --app app run --port 5002
```

Visit http://127.0.0.1:5002/. Forecasts need internet access. Historical charts and estimates work offline.

## Project structure

- app.py serves the dashboard, regional form and JSON endpoints.
- weather.py maps cities to subdivisions, aggregates CSV data and caches forecasts.
- templates/dashboard.html and static/monsoon.* provide the interface.
- models/ contains the existing regional estimators.
- make_model.py is the original training script. It requires pandas and overwrites existing models when run.
- test_app.py and test_weather.py cover form validation, regional mappings, forecast outages and simulated predictions.

## Contributing


    Fork the repository.
    Create a new branch for your feature or bug fix.
    Make your changes and commit them.
    Push your changes to your fork.
    Open a pull request to the main branch of this repository.


## Test the prediction form

Run `python -m unittest -v test_app` with Flask and Flask-Cors installed. The tests use a simulated predictor to verify input validation, feature order and result formatting. They do not measure forecast accuracy.
