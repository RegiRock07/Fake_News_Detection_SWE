"""
Training script for the Fake News detector.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Dict, Tuple

import joblib
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split

from database import load_feedback, init_db
from preprocess import create_vectorizer, preprocess_texts, save_vectorizer

BASE_DIR = Path(__file__).resolve().parents[1]
DATASET_PATH = BASE_DIR / "datasets" / "dataset.csv"
MODEL_DIR = Path(__file__).parent / "model"
MODEL_PATH = MODEL_DIR / "model.pkl"
VECTORIZER_PATH = MODEL_DIR / "tfidf.pkl"
METRICS_PATH = MODEL_DIR / "metrics.json"


def load_dataset() -> pd.DataFrame:
    """
    Load Kaggle dataset and append feedback rows if they exist.
    """
    if not DATASET_PATH.exists():
        raise FileNotFoundError(f"Dataset not found at {DATASET_PATH}")

    df = pd.read_csv(DATASET_PATH)[["text", "label"]].dropna()

    feedback_rows = load_feedback()
    if feedback_rows:
        fb_df = pd.DataFrame(feedback_rows, columns=["text", "label"])
        df = pd.concat([df, fb_df], ignore_index=True)

    return df


def train() -> Tuple[LogisticRegression, Dict[str, float]]:
    """
    Train the Logistic Regression classifier and compute evaluation metrics.
    """
    df = load_dataset()
    texts = preprocess_texts(df["text"])
    labels = df["label"]

    vectorizer = create_vectorizer()
    features = vectorizer.fit_transform(texts)

    x_train, x_test, y_train, y_test = train_test_split(
        features, labels, test_size=0.2, random_state=42, stratify=labels
    )

    # Use class_weight="balanced" to compensate for any class imbalance
    # and make the classifier less biased toward the majority class.
    model = LogisticRegression(max_iter=200, class_weight="balanced")
    model.fit(x_train, y_train)

    preds = model.predict(x_test)

    metrics = {
        "accuracy": round(accuracy_score(y_test, preds), 4),
        "precision": round(precision_score(y_test, preds, pos_label="Real"), 4),
        "recall": round(recall_score(y_test, preds, pos_label="Real"), 4),
        "f1": round(f1_score(y_test, preds, pos_label="Real"), 4),
        "samples": len(df),
    }

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    save_vectorizer(vectorizer, VECTORIZER_PATH)

    with METRICS_PATH.open("w", encoding="utf-8") as fp:
        json.dump(metrics, fp, indent=2)

    return model, metrics


if __name__ == "__main__":
    init_db()
    _, metrics = train()
    print("Training complete:", metrics)

