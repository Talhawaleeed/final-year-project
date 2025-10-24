# predict_keywords.py

import joblib
import sys

# Load artifacts
model = joblib.load("models/ikigai_model.pkl")
vectorizer = joblib.load("models/tfidf_vectorizer.pkl")
mlb = joblib.load("models/label_encoder.pkl")

# Take input
text = sys.argv[1]
X_test = vectorizer.transform([text])
y_pred = model.predict(X_test)
keywords = mlb.inverse_transform(y_pred)

print("🔍 Extracted keywords:", list(keywords[0]))
