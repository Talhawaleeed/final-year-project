import axios from 'axios';

const KEYBERT_URL = process.env.KEYBERT_URL || 'http://localhost:5001/extract';

export async function extractKeywordsWithKeyBERT(text) {
  try {
    console.log('🔑 Calling KeyBERT with text:', text);
    const res = await axios.post(KEYBERT_URL, { text });
    console.log('🔑 KeyBERT raw response:', res.data.keywords);
    const data = res.data.keywords;
    if (!Array.isArray(data)) return [];
    // map [phrase, score] → phrase
    return data.map(item => (Array.isArray(item) ? item[0] : item));
  } catch (err) {
    console.error('KeyBERT error:', err.message);
    return [];
  }
}
