"""
API route definitions.
"""

from __future__ import annotations

from flask import Blueprint, jsonify, request

from database import save_feedback
from inference import predict as predict_news
from utils import api_error, sanitize_text, validate_label

bp = Blueprint("api", __name__)


@bp.get("/health")
def health_check():
    return jsonify({"status": "ok"})


@bp.post("/predict")
def predict_route():
    payload = request.get_json(silent=True) or {}
    text = sanitize_text(payload.get("text"))

    if not text:
        return jsonify(api_error("Text input is required.")), 400

    label, confidence = predict_news(text)
    return jsonify({"label": label, "confidence": round(confidence, 4)})


@bp.post("/feedback")
def feedback_route():
    payload = request.get_json(silent=True) or {}

    text = sanitize_text(payload.get("text"))
    predicted = validate_label(payload.get("prediction"))
    user_label = validate_label(payload.get("user_label"))

    if not text or not predicted or not user_label:
        return (
            jsonify(
                api_error(
                    "Text, prediction, and user_label fields are required with valid values."
                )
            ),
            400,
        )

    save_feedback(text, predicted, user_label)
    return jsonify({"status": "saved"})

