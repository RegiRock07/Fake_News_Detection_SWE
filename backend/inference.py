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
    classes = list(_MODEL.classes_)

    # Find indices for the explicit "Fake" and "Real" classes
    fake_idx = classes.index("Fake") if "Fake" in classes else int(np.argmax(proba))
    real_idx = classes.index("Real") if "Real" in classes else int(np.argmax(proba))

    fake_proba = float(proba[fake_idx])
    real_proba = float(proba[real_idx])

    # Be conservative about calling something "Fake":
    # - require high probability
    # - and a clear margin over the "Real" probability
    FAKE_THRESHOLD = 0.7
    MARGIN = 0.15

    if fake_proba >= FAKE_THRESHOLD and (fake_proba - real_proba) >= MARGIN:
        label = "Fake"
        confidence = fake_proba
    else:
        label = "Real"
        confidence = real_proba

    return label, confidence

