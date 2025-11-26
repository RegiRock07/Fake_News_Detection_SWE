# Fake News & Misinformation Detection System

End-to-end fake news detection prototype powered by a classical ML pipeline (TF-IDF + Logistic Regression), a Flask backend with SQLite feedback storage, and a responsive HTML/CSS/JS frontend.

## Project Structure

```
backend/
    app.py              # Flask entry point
    routes.py           # REST endpoints
    inference.py        # Model loading + prediction helper
    preprocess.py       # Text cleaning + TF-IDF helpers
    train_model.py      # Training / retraining script
    database.py         # SQLite helpers
    utils.py            # Shared validation helpers
    model/              # Saved Logistic Regression + TF-IDF artifacts
datasets/
    dataset.csv         # Kaggle Fake/Real dataset (merged)
frontend/
    index.html
    styles.css
    script.js
```

## Getting Started

1. **Install backend dependencies**

   ```bash
   cd backend
   python -m pip install -r requirements.txt
   ```

2. **Download dataset from Kaggle (already merged into `datasets/dataset.csv` using kagglehub)**

   If you need to refresh it:

   ```python
   import kagglehub
   path = kagglehub.dataset_download("clmentbisaillon/fake-and-real-news-dataset")
   ```

3. **Train / Retrain the model**

   ```bash
   cd backend
   python train_model.py
   ```

   - Uses `datasets/dataset.csv`
   - Automatically appends user feedback from SQLite when retraining
   - Saves artifacts to `backend/model/`

4. **Run the backend API**

   ```bash
   cd backend
   python app.py
   ```

   The API exposes:

   - `POST /predict` → `{ "label": "Fake|Real", "confidence": 0.93 }`
   - `POST /feedback` → stores `{ text, prediction, user_label }` in SQLite (`feedback.db`)
   - `GET /health` → simple readiness probe

5. **Serve the frontend**

   Open `frontend/index.html` directly (or use Live Server). The JS calls the backend at `http://127.0.0.1:5000` by default; override via `window.API_BASE_URL`.

## Feedback & Retraining Flow

1. Users classify text via the frontend (`/predict` backend call).
2. They confirm or correct results; corrections collect the true label via dropdown and send it to `/feedback`.
3. Feedback rows are stored in SQLite (`backend/feedback.db`).
4. Re-run `python train_model.py` to include feedback-backed samples in the next training cycle.

## Tech Stack

- **Backend:** Python, Flask, Flask-CORS
- **Model:** TF-IDF + Logistic Regression (scikit-learn)
- **Frontend:** HTML5, CSS3, Vanilla JS
- **Database:** SQLite (feedback persistence)

## Development Notes

- All modules follow PEP 8 and include docstrings for maintainability.
- User inputs are sanitized server-side; frontend also validates before hitting the API.
- LocalStorage persists UI stats (history, theme, notifications) for demo purposes only.

Enjoy experimenting with the detector! 🎯

