"""Offline, fixed-parameter expanding-window evaluation. Does not update production."""
import json
from pathlib import Path
from statistics import mean
from math import sqrt

from weather import observations


def score(actual, predicted):
    errors = [x-y for x, y in zip(actual, predicted)]
    mse = mean(e*e for e in errors)
    center = mean(actual)
    variance = mean((x-center)**2 for x in actual)
    return dict(n=len(actual), mae=round(mean(map(abs, errors)), 2),
                rmse=round(sqrt(mse), 2), r2=round(1-mse/variance, 4) if variance else None)


def split(rows, start):
    available = [(year, m, value) for year, values in sorted(rows.items())
                 for m, value in enumerate(values, 1) if value is not None]
    return ([r for r in available if r[0] < start],
            [r for r in available if start <= r[0] < start+5])


def evaluate():
    from sklearn.ensemble import RandomForestRegressor
    results = {}
    pooled = []
    for region, rows in observations().items():
        records = []
        for start in (2001, 2006, 2011):
            train, test = split(rows, start)
            baseline = {month: mean(v for _, m, v in train if month == m)
                        for month in range(1, 13)}
            model = RandomForestRegressor(n_estimators=100, min_samples_leaf=4,
                                          min_samples_split=10, max_features="sqrt",
                                          random_state=42)
            model.fit([[y, m] for y, m, _ in train], [v for _, _, v in train])
            predictions = model.predict([[y, m] for y, m, _ in test])
            records.extend((start, v, baseline[m], float(pred))
                           for (_, m, v), pred in zip(test, predictions))
        results[region] = summarize(records)
        pooled.extend(records)
    report = {"regions": results, "overall": summarize(pooled),
              "folds": {start: summarize([r for r in pooled if r[0] == start])
                        for start in (2001, 2006, 2011)}}
    Path("evaluation.json").write_bytes((json.dumps(report, indent=2)+"\n").encode())
    print(report["overall"])


def summarize(records):
    _, actual, monthly, forest = zip(*records)
    return {"monthly": score(actual, monthly), "forest": score(actual, forest)}


if __name__ == "__main__":
    evaluate()
