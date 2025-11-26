"""
SQLite helper utilities for persisting user feedback.
"""

from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Generator, List, Tuple

DB_PATH = Path(__file__).parent / "feedback.db"


def init_db() -> None:
    """
    Ensure the feedback table exists.
    """
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS feedback (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                text TEXT NOT NULL,
                predicted_label TEXT NOT NULL,
                user_label TEXT NOT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            );
            """
        )


@contextmanager
def get_connection() -> Generator[sqlite3.Connection, None, None]:
    """
    Context manager for SQLite connections with row factory enabled.
    """
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


def save_feedback(text: str, predicted_label: str, user_label: str) -> None:
    """
    Insert a feedback record.
    """
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO feedback (text, predicted_label, user_label)
            VALUES (?, ?, ?);
            """,
            (text, predicted_label, user_label),
        )
        conn.commit()


def load_feedback() -> List[Tuple[str, str]]:
    """
    Retrieve feedback samples for retraining.
    """
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT text, user_label FROM feedback WHERE text != ''"
        ).fetchall()
    return [(row["text"], row["user_label"]) for row in rows]

