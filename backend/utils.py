"""
Shared helpers for request validation and formatting.
"""

from __future__ import annotations

from typing import Any, Dict

VALID_LABELS = {"Fake", "Real"}


def sanitize_text(value: Any) -> str:
    """
    Ensure incoming text is a trimmed string.
    """
    if not isinstance(value, str):
        return ""
    return value.strip()


def validate_label(value: Any) -> str:
    """
    Normalize and validate label input.
    """
    if not isinstance(value, str):
        return ""
    normalized = value.strip().capitalize()
    return normalized if normalized in VALID_LABELS else ""


def api_error(message: str, status: int = 400) -> Dict[str, Any]:
    """
    Convenience helper for API error payloads.
    """
    return {"error": message, "status": status}

