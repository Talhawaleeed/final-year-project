from flask import Flask, request, jsonify
from models.bert_keyword_extractor import extract_keywords
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# In-memory session cache to avoid repeating questions
session_cache = {}

@app.route('/keywords', methods=['POST'])
def get_keywords():
    data = request.get_json()
    session_id = data.get("sessionId", "")
    category = data.get("category", "")
    text = data.get("text", "").strip()

    print("🔍 Received text for extraction:\n", text)

    # Check required fields
    if not session_id or not category or not text:
        return jsonify({"error": "Missing sessionId, category, or text"}), 400

    # Avoid duplicate extractions for same session/category/text
    key = f"{session_id}:{category}"
    if session_cache.get(key) == text:
        print("⚠️ Skipped duplicate input for this session/category")
        return jsonify({
            "keywords": [],
            "note": "Duplicate input detected. Already processed."
        })

    session_cache[key] = text  # Mark as processed

    # Extract and filter keywords
    raw_keywords = extract_keywords(text)

    # You can define more complex logic here if needed
    extracted = [kw for kw, score in raw_keywords if kw.lower() not in ['i', 'the', 'and']]

    print("✅ Extracted keywords:", extracted)

    return jsonify({
        "keywords": extracted
    })

if __name__ == '__main__':
    print("✨ ML Keyword Extractor API running on http://localhost:8001")
    app.run(host='localhost', port=8001)
