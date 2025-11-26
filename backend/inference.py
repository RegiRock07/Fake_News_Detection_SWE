"""
Model loading and prediction helpers.
"""

from __future__ import annotations

from pathlib import Path
from typing import Tuple

import joblib
import numpy as np

from preprocess import clean_text

MODEL_DIR = Path(__file__).parent / "model"
MODEL_PATH = MODEL_DIR / "model.pkl"
VECTORIZER_PATH = MODEL_DIR / "tfidf.pkl"

_MODEL = None
_VECTORIZER = None


def load_artifacts() -> None:
    """
    Load model and vectorizer into memory.
    """
    global _MODEL, _VECTORIZER

    if not MODEL_PATH.exists() or not VECTORIZER_PATH.exists():
        raise FileNotFoundError(
            "Model artifacts missing. Run backend/train_model.py first."
        )

    _MODEL = joblib.load(MODEL_PATH)
    _VECTORIZER = joblib.load(VECTORIZER_PATH)


def _ensure_loaded() -> None:
    if _MODEL is None or _VECTORIZER is None:
        load_artifacts()


def predict(text: str) -> Tuple[str, float]:
    """
    Generate a prediction for a single article.
    """
    _ensure_loaded()
    cleaned = clean_text(text)
    vector = _VECTORIZER.transform([cleaned])
    proba = _MODEL.predict_proba(vector)[0]
    idx = int(np.argmax(proba))
    label = _MODEL.classes_[idx]
    confidence = float(proba[idx])
    return label, confidence

