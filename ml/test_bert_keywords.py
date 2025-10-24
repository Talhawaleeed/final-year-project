from models.bert_keyword_extractor import extract_keywords

# Simulated keyword list (you'll later pull from dataset or DB)
all_keywords = [
    "design", "photography", "startup", "volunteering", "entrepreneurship",
    "UI", "education", "music", "coding", "animation", "storytelling"
]

# Sample user response
text = "I love building beautiful UI and working on open-source projects."

# Extract keywords
keywords = extract_keywords(text, all_keywords)
print("🔑 Extracted Keywords:")
for word, score in keywords:
    print(f"{word} ({score:.4f})")
