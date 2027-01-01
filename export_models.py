"""Offline only. Run with trusted project models and scikit-learn 1.2.2."""
import json
import pickle
from pathlib import Path


def export():
    table = {}
    samples = [[y, m] for y in range(1901, 2016) for m in range(1, 13)]
    for path in sorted(Path("models").glob("*.pkl")):
        with path.open("rb") as source:
            model = pickle.load(source)
        # Trees cannot split beyond the observed training range.
        for tree in model.estimators_:
            years = tree.tree_.threshold[tree.tree_.feature == 0]
            assert all(1901 <= value < 2015 for value in years)
        values = model.predict(samples)
        edges = model.predict([[y, m] for y in (1000, 2027, 9999) for m in range(1, 13)])
        assert list(edges) == list(values[:12]) + list(values[-12:]) * 2
        table[path.stem] = [round(float(value), 2) for value in values]
    assert len(table) == 36
    Path("estimates.json").write_text(json.dumps(table, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    export()
