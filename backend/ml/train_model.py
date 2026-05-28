"""
Trains a multi-label Random Forest classifier for health risk prediction.

Run once before starting the API:
    python ml/train_model.py

Output: ml/artifacts/health_model.joblib

Why synthetic data:
- We don't have a labeled medical dataset locally.
- The clinical thresholds below come from standard reference ranges:
    * Fasting glucose >= 126 mg/dL -> diabetes risk (ADA)
    * Haemoglobin < 12 g/dL (women) / < 13 (men, simplified to 12) -> anemia (WHO)
    * Total cholesterol > 240 mg/dL -> high cholesterol (NIH)
- We generate samples around these thresholds with realistic Gaussian noise,
  then train an RF to learn the (non-linear) decision regions. This makes the
  ML layer a real model and not just a thin wrapper over if/else logic.
"""
from __future__ import annotations

import os
from pathlib import Path

import numpy as np
import pandas as pd
import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
from sklearn.multioutput import MultiOutputClassifier

RNG = np.random.default_rng(42)
N_SAMPLES = 5000

ARTIFACT_DIR = Path(__file__).resolve().parent / "artifacts"
ARTIFACT_PATH = ARTIFACT_DIR / "health_model.joblib"

# Risk labels — used as multi-label targets.
LABELS = ["diabetes_risk", "anemia_risk", "high_cholesterol"]


def generate_synthetic_dataset(n: int) -> pd.DataFrame:
    """Build a 3-feature dataset with realistic distributions + noise."""
    # Glucose: bimodal — most people normal (~90), some elevated (~140)
    glucose_normal = RNG.normal(loc=90, scale=12, size=int(n * 0.7))
    glucose_high = RNG.normal(loc=145, scale=20, size=n - int(n * 0.7))
    glucose = np.concatenate([glucose_normal, glucose_high])
    RNG.shuffle(glucose)
    glucose = np.clip(glucose, 50, 400)

    # Haemoglobin: mostly normal, some low
    hb_normal = RNG.normal(loc=14, scale=1.2, size=int(n * 0.8))
    hb_low = RNG.normal(loc=10, scale=1.0, size=n - int(n * 0.8))
    haemoglobin = np.concatenate([hb_normal, hb_low])
    RNG.shuffle(haemoglobin)
    haemoglobin = np.clip(haemoglobin, 4, 20)

    # Cholesterol
    chol_normal = RNG.normal(loc=180, scale=25, size=int(n * 0.7))
    chol_high = RNG.normal(loc=260, scale=30, size=n - int(n * 0.7))
    cholesterol = np.concatenate([chol_normal, chol_high])
    RNG.shuffle(cholesterol)
    cholesterol = np.clip(cholesterol, 90, 500)

    df = pd.DataFrame({
        "glucose": glucose,
        "haemoglobin": haemoglobin,
        "cholesterol": cholesterol,
    })

    # Labels — clinical thresholds with a little noise on the boundary to make
    # the problem non-trivial for the model.
    boundary_noise = RNG.normal(0, 3, size=n)
    df["diabetes_risk"] = ((df["glucose"] + boundary_noise) >= 126).astype(int)
    boundary_noise = RNG.normal(0, 0.3, size=n)
    df["anemia_risk"] = ((df["haemoglobin"] + boundary_noise) < 12).astype(int)
    boundary_noise = RNG.normal(0, 5, size=n)
    df["high_cholesterol"] = ((df["cholesterol"] + boundary_noise) > 240).astype(int)

    return df


def train_and_save() -> None:
    print(f"[train] generating {N_SAMPLES} synthetic samples...")
    df = generate_synthetic_dataset(N_SAMPLES)

    X = df[["glucose", "haemoglobin", "cholesterol"]].values
    y = df[LABELS].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    print("[train] fitting MultiOutput RandomForest...")
    base_clf = RandomForestClassifier(
        n_estimators=120,
        max_depth=10,
        random_state=42,
        n_jobs=-1,
    )
    model = MultiOutputClassifier(base_clf)
    model.fit(X_train, y_train)

    print("[train] evaluating on hold-out set:")
    y_pred = model.predict(X_test)
    for i, label in enumerate(LABELS):
        print(f"\n--- {label} ---")
        print(classification_report(y_test[:, i], y_pred[:, i], digits=3))

    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "model": model,
            "labels": LABELS,
            "feature_order": ["glucose", "haemoglobin", "cholesterol"],
        },
        ARTIFACT_PATH,
    )
    print(f"\n[train] saved model -> {ARTIFACT_PATH}")


if __name__ == "__main__":
    train_and_save()
