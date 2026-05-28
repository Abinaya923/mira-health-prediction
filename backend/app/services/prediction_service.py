"""
Prediction layer for the health app.

Flow:
1. Try to load the trained scikit-learn model from disk.
2. If it loads, predict risks using the model.
3. If the artifact is missing or fails to load, fall back to rule-based
   clinical thresholds so the API never returns empty Remarks.

The function returns a single human-readable string that goes straight into
the Patient.remarks column.
"""
from __future__ import annotations

import logging
from pathlib import Path
from typing import Optional

import numpy as np
import joblib

logger = logging.getLogger(__name__)

ARTIFACT_PATH = (
    Path(__file__).resolve().parent.parent.parent / "ml" / "artifacts" / "health_model.joblib"
)

# Clinical reference ranges (used both for the fallback and for human-readable explanations)
REFERENCE_RANGES = {
    "glucose": {"low": 70, "high": 100, "risk": 126, "unit": "mg/dL"},
    "haemoglobin": {"low": 12, "high": 17, "unit": "g/dL"},
    "cholesterol": {"low": 0, "high": 200, "risk": 240, "unit": "mg/dL"},
}

_model_cache: Optional[dict] = None


def _load_model() -> Optional[dict]:
    """Load the trained model once and cache it."""
    global _model_cache
    if _model_cache is not None:
        return _model_cache
    if not ARTIFACT_PATH.exists():
        logger.warning("Model artifact not found at %s — using rule-based fallback.", ARTIFACT_PATH)
        return None
    try:
        _model_cache = joblib.load(ARTIFACT_PATH)
        logger.info("Loaded ML model with labels: %s", _model_cache.get("labels"))
        return _model_cache
    except Exception as exc:
        logger.exception("Failed to load model: %s", exc)
        return None


def _model_predict(glucose: float, haemoglobin: float, cholesterol: float) -> Optional[dict]:
    bundle = _load_model()
    if bundle is None:
        return None
    model = bundle["model"]
    labels = bundle["labels"]
    feature_order = bundle["feature_order"]
    feature_map = {"glucose": glucose, "haemoglobin": haemoglobin, "cholesterol": cholesterol}
    X = np.array([[feature_map[f] for f in feature_order]])
    preds = model.predict(X)[0]
    return {label: int(value) for label, value in zip(labels, preds)}


def _rule_based_predict(glucose: float, haemoglobin: float, cholesterol: float) -> dict:
    """Direct clinical thresholds — used as a safety net."""
    return {
        "diabetes_risk": int(glucose >= REFERENCE_RANGES["glucose"]["risk"]),
        "anemia_risk": int(haemoglobin < REFERENCE_RANGES["haemoglobin"]["low"]),
        "high_cholesterol": int(cholesterol > REFERENCE_RANGES["cholesterol"]["risk"]),
    }


def _format_remarks(
    risks: dict, glucose: float, haemoglobin: float, cholesterol: float, source: str
) -> str:
    """Convert the risk flag dict + raw values into a readable remarks string."""
    notes: list[str] = []

    if risks.get("diabetes_risk"):
        notes.append(f"Possible diabetes risk (glucose {glucose:.1f} mg/dL >= 126).")
    elif glucose < REFERENCE_RANGES["glucose"]["low"]:
        notes.append(f"Glucose is low ({glucose:.1f} mg/dL < 70). Consult a physician.")
    else:
        notes.append(f"Glucose is in the normal range ({glucose:.1f} mg/dL).")

    if risks.get("anemia_risk"):
        notes.append(f"Possible anemia (haemoglobin {haemoglobin:.1f} g/dL < 12).")
    elif haemoglobin > REFERENCE_RANGES["haemoglobin"]["high"]:
        notes.append(f"Haemoglobin is high ({haemoglobin:.1f} g/dL > 17).")
    else:
        notes.append(f"Haemoglobin is in the normal range ({haemoglobin:.1f} g/dL).")

    if risks.get("high_cholesterol"):
        notes.append(f"High cholesterol detected ({cholesterol:.1f} mg/dL > 240).")
    elif cholesterol > REFERENCE_RANGES["cholesterol"]["high"]:
        notes.append(f"Borderline cholesterol ({cholesterol:.1f} mg/dL, ideal < 200).")
    else:
        notes.append(f"Cholesterol is in the desirable range ({cholesterol:.1f} mg/dL).")

    flagged = [k for k, v in risks.items() if v]
    if flagged:
        summary = "AT RISK"
    else:
        summary = "No significant risks detected"

    return f"[{summary}] " + " ".join(notes) + f" (Source: {source})"


def predict_remarks(glucose: float, haemoglobin: float, cholesterol: float) -> str:
    """Public entry point — used by the routes layer."""
    risks = _model_predict(glucose, haemoglobin, cholesterol)
    source = "ML model"
    if risks is None:
        risks = _rule_based_predict(glucose, haemoglobin, cholesterol)
        source = "rule-based fallback"
    return _format_remarks(risks, glucose, haemoglobin, cholesterol, source)
