
import axios from 'axios';
import { extractKeywordsWithKeyBERT } from './keywordService.js';

const RAKE_URL = process.env.RAKE_URL;

export async function extractCombinedKeywords(text) {
  const keywords = new Set();

  try {
    const { data } = await axios.post(RAKE_URL, { text }, { timeout: 5000 });
    if (Array.isArray(data.passions)) {
      data.passions.forEach(k => keywords.add(k.toLowerCase()));
    }
  } catch (err) {
    console.error('[RAKE] error:', err.message);
  }

  try {
    const keybertKeywords = await extractKeywordsWithKeyBERT(text);
    keybertKeywords.forEach(k => keywords.add(k.toLowerCase()));
  } catch (err) {
    console.error('[KeyBERT] error:', err.message);
  }

  return Array.from(keywords);
}
