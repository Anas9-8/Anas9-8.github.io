"""Exports HealthAlliance's trained random forest, so the browser runs the real model."""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

from src.models import FEATURES, predict_risk, risk_band, train_model

out = Path(sys.argv[1])
df = pd.read_csv("data/processed/patients.csv")
df["gender_encoded"] = (df["gender"].str.lower() == "male").astype(int)
model, scaler, metrics = train_model(df)

# All inputs are whole numbers. For every threshold we store the largest whole number that still goes left.
grid = np.arange(256)
scaled = [((grid - scaler.mean_[f]) / scaler.scale_[f]).astype(np.float32) for f in range(len(FEATURES))]
feature, cut, right, value, roots = [], [], [], [], []
for estimator in model.estimators_:
    tree = estimator.tree_
    roots.append(len(feature))
    for node in range(tree.node_count):
        f = tree.feature[node]
        if f < 0:
            counts = tree.value[node][0]
            feature.append(-1); cut.append(0); right.append(0); value.append(counts[1] / counts.sum())
        else:
            assert tree.children_left[node] == node + 1
            goes_left = np.nonzero(scaled[f].astype(np.float64) <= tree.threshold[node])[0]
            feature.append(int(f)); cut.append(int(goes_left.max()) if len(goes_left) else 0); right.append(int(tree.children_right[node])); value.append(0.0)
            assert len(goes_left), "threshold below zero"
n = len(feature)
with open(out / "forest.bin", "wb") as f:
    f.write(np.array(value, dtype="<f4").tobytes() + np.array(right, dtype="<u2").tobytes() + np.array(cut, dtype="u1").tobytes() + np.array(feature, dtype="i1").tobytes())

rng = np.random.default_rng(1)
cases = []
for _ in range(300):
    row = [int(rng.integers(0, 121)), int(rng.integers(0, 17)), int(rng.integers(0, 82)), int(rng.integers(0, 22)), int(rng.integers(0, 2))]
    p = predict_risk(model, scaler, dict(zip(FEATURES, row)))
    cases.append([*row, round(p, 6), risk_band(p)])
(tn, fp), (fn, tp) = metrics["confusion_matrix"]
json.dump({"nodes": n, "roots": roots, "rows": len(df), "roc_auc": metrics["roc_auc"], "tn": tn, "fp": fp, "fn": fn, "tp": tp}, open(out / "model.json", "w"))
json.dump(cases, open(out.parent / "tests" / "healthalliance_cases.json", "w"))
print(n, (out / "forest.bin").stat().st_size, metrics["roc_auc"])
