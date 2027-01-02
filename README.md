# Rainatlas

Plan the next few hours worldwide, with 12 Indian city presets or compare rainfall patterns across 36 meteorological subdivisions.

- **Forecast** shows current conditions, hourly chances of rain, the two consecutive hours with the lowest peak probability, and a seven-day outlook. Save cities and temperature units in this browser.
- **Regions** compares two subdivisions by month, ranks all 36, and exports monthly averages as CSV. Copy the URL to share a comparison.
- **Model comparison** shows an experimental random forest estimate alongside historical averages. Forecast skill has not been established.

## Run locally

Use Python 3.12 in a virtual environment.

```sh
python -m pip install -r requirements.txt
python -m unittest
python -m flask --app app run --port 5004
```

Open http://127.0.0.1:5004/ or http://127.0.0.1:5004/regions. Worldwide search, forecasts, map tiles and air quality require internet access. The regional explorer works with local data.

## Deploy on Vercel

Import this repository with the Flask preset and the repository root as the project root. Leave build and output overrides empty. The entry point is app.py and public/ holds the browser assets. No API key is needed for non-commercial usage on the public weather endpoint. Review the [provider terms](https://open-meteo.com/en/terms) before a commercial launch. Check /, /regions, /atlas.js and /api/weather/Kochi on the preview.

## Data and limitations

[Open-Meteo](https://open-meteo.com/) supplies weather model data, refreshed every ten minutes per running server instance. Times are IST. Probabilities describe precipitation in each preceding hour. The planning suggestion minimizes the higher of two hourly probabilities. It cannot guarantee dry weather.

Regional averages use available monthly readings in rainfall_data.csv from 1986 through 2015, excluding missing values. City-to-region assignments are approximate. Historical averages and model estimates are regional totals, not city forecasts.

## Offline model workflow

The web process reads estimates.json without importing scikit-learn or opening pickle files. It contains two-decimal outputs for each month in 1901–2015. The saved trees split only within this interval, so earlier and later years use the boundary values. In particular, changing a future year cannot change the estimate.

Use a separate Python 3.9–3.11 environment with requirements-training.txt and trusted model files only. Run python export_models.py after model updates. The exporter verifies split bounds and boundary predictions. The original make_model.py retrains and overwrites models. Keep training files outside the runtime bundle.

## Weather and history

Search via Open-Meteo and GeoNames, or open the Leaflet map and select coordinates. OpenStreetMap provides tiles on demand. See https://operations.osmfoundation.org/policies/tiles/ before scaling. Current US AQI and particle concentrations are modelled by CAMS via Open-Meteo. Weather and air endpoints cache by rounded coordinates in ten-minute buckets. Saved favourites are limited to Indian presets. The history slider covers 1901–2015.

## Reproduce the backtest

Run python backtest.py from the project root with the training dependencies. This generates evaluation.json without touching any production estimates. Each of 36 regions gets a separate 100-tree random forest (seed 42) using year and month. The baseline is each calendar month’s training mean. Missing targets are excluded. Train through 2000, 2005 and 2010 respectively, evaluating the next five years in each fold. No future observations enter training.

Pooled over 6,476 held-out region-months, the baseline wins on MAE (41.74 vs 48.60 mm) and RMSE (71.92 vs 76.53 mm). Pooled R-squared is 0.8093 vs 0.7841. These are retrospective results for fresh models, not evidence of current forecasting skill. The original saved models used a random split and are not evaluated here.
