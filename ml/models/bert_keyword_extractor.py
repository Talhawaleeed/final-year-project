# from sentence_transformers import SentenceTransformer, util
# import torch

# # Load pretrained model
# model = SentenceTransformer('all-MiniLM-L6-v2')

# def extract_keywords(user_input, keyword_list, top_k=5):
#     """
#     Given a user_input string and a list of possible keywords,
#     return top_k most relevant keywords using cosine similarity.
#     """
#     # Embed user input and keyword candidates
#     user_embedding = model.encode(user_input, convert_to_tensor=True)
#     keyword_embeddings = model.encode(keyword_list, convert_to_tensor=True)

#     # Calculate cosine similarities
#     cos_scores = util.cos_sim(user_embedding, keyword_embeddings)[0]

#     # Get top-k keywords
#     top_results = torch.topk(cos_scores, k=top_k)
    
#     results = []
#     for score, idx in zip(top_results[0], top_results[1]):
#         results.append((keyword_list[idx], float(score)))
    
#     return results





# spacy here


import spacy
from spacy.lang.en.stop_words import STOP_WORDS

# Load English NLP model
nlp = spacy.load("en_core_web_sm")

# Custom domain-specific stopwords
custom_stopwords = {
    "thing", "things", "stuff", "something", "anything", "everything", "nothing",
    "someone", "anyone", "passion", "interest", "hobby", "love", "like", "enjoy", "fun", "really"
}

# Combine spaCy + custom stopwords
all_stopwords = STOP_WORDS.union(custom_stopwords)

def extract_keywords(text, _=None):
    doc = nlp(text.lower())

    keywords = set()

    for chunk in doc.noun_chunks:
        kw = chunk.text.strip().lower()

        # Ignore if too short or only stopwords
        if len(kw) < 3:
            continue
        if all(word in all_stopwords for word in kw.split()):
            continue

        # Extra filtering to remove generic fluff
        if any(word in all_stopwords for word in kw.split()):
            continue

        keywords.add(kw)

    return [(kw, 1.0) for kw in sorted(keywords)]
