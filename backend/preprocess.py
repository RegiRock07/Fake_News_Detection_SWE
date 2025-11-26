"""
Utilities for cleansing raw news text and managing TF-IDF vectorizers.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Iterable, List

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer

CLEAN_HTML = re.compile(r"<[^>]+>")
NON_ALPHA = re.compile(r"[^a-z\s]")
MULTI_SPACE = re.compile(r"\s+")


def clean_text(text: str) -> str:
    """
    Normalize a news article by removing markup, punctuation, and extra whitespace.
    """
    if not isinstance(text, str):
        return ""

    text = text.lower()
    text = CLEAN_HTML.sub(" ", text)
    text = NON_ALPHA.sub(" ", text)
    text = MULTI_SPACE.sub(" ", text)
    return text.strip()


def preprocess_texts(texts: Iterable[str]) -> List[str]:
    """
    Clean a sequence of texts for downstream modeling.
    """
    return [clean_text(text) for text in texts]


def create_vectorizer(max_features: int = 5000) -> TfidfVectorizer:
    """
    Build a TF-IDF vectorizer with sensible defaults for news data.
    """
    return TfidfVectorizer(
        stop_words="english",
        max_features=max_features,
        ngram_range=(1, 2),
        min_df=2,
    )


def save_vectorizer(vectorizer: TfidfVectorizer, path: Path) -> None:
    """
    Persist a fitted vectorizer to disk.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(vectorizer, path)


def load_vectorizer(path: Path) -> TfidfVectorizer:
    """
    Load a previously saved vectorizer.
    """
    return joblib.load(path)

