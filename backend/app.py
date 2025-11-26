"""
Flask application factory.
"""

from __future__ import annotations

from flask import Flask
from flask_cors import CORS

from database import init_db
from inference import load_artifacts
from routes import bp as api_blueprint


def create_app() -> Flask:
    """
    Application factory for the Fake News backend.
    """
    app = Flask(__name__)
    CORS(app)

    init_db()
    try:
        load_artifacts()
    except FileNotFoundError:
        app.logger.warning("Model artifacts missing. Run train_model.py.")

    app.register_blueprint(api_blueprint)
    return app


app = create_app()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)

