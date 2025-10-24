# train_keyword_model.py

import pandas as pd
import os
import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.multioutput import MultiOutputClassifier
from sklearn.preprocessing import MultiLabelBinarizer
from sklearn.linear_model import LogisticRegression

# Load data
df = pd.read_csv("data/mock_data.csv")

# Clean + prepare
df["keywords"] = df["keywords"].apply(lambda x: [kw.strip().lower() for kw in x.split(",")])
X = df["response"]
y = df["keywords"]

# TF-IDF vectorizer
vectorizer = TfidfVectorizer(max_features=1000)
X_vec = vectorizer.fit_transform(X)

# Binarize labels
mlb = MultiLabelBinarizer()
y_bin = mlb.fit_transform(y)

# Model
model = MultiOutputClassifier(LogisticRegression(solver='liblinear'))
model.fit(X_vec, y_bin)

# Save everything in /models folder
os.makedirs("models", exist_ok=True)
joblib.dump(model, "models/ikigai_model.pkl")
joblib.dump(vectorizer, "models/tfidf_vectorizer.pkl")
joblib.dump(mlb, "models/label_encoder.pkl")

print("✅ Model trained and saved in models/")
