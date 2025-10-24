import axios from 'axios';

const LLM_URL = process.env.LLM_API_URL || 'http://localhost:1234/v1/chat/completions';

/**
 * Generates 3 human-like, purpose-driven Ikigai statements using LLM based on the user's inputs.
 * @param {object} params - The input parameters.
 * @param {string} params.love - What the user loves.
 * @param {string} params.goodAt - What the user is good at.
 * @param {string} params.worldNeed - What the world needs.
 * @returns {Promise<string[] | null>} - Array of 3 statements or null if failed.
 */
export async function generateIkigaiStatements({ love, goodAt, worldNeed }) {
  const prompt = `
tinyllama You act like an expert Ikigai coach. Based on the following reflections:

- What I love: ${love}
- What I am good at: ${goodAt}
- What the world needs: ${worldNeed}

Generate 3 unique and concise Ikigai statements that follow this human-like pattern:

"I am really passionate about [combine love + goodAt naturally], and I am on a mission to help [worldNeed]."

OR

"I am really passionate about [combine love + goodAt naturally], and I deeply care about [worldNeed]."

Guidelines:
- Write in first person.
- Make sure the combination of "love" and "good at" sounds natural and human, not just a direct copy-paste.
- The statement should feel inspiring yet conversational.
- Do NOT add any extra explanation, headers, or commentary.

Return the 3 statements in this strict format:
1. "First statement"
2. "Second statement"
3. "Third statement"
`;

  try {
    const response = await axios.post(
      LLM_URL,
      {
        model: 'tinyllama',
        messages: [{ role: 'user', content: prompt }],
      },
      {
        headers: { 'Content-Type': 'application/json' },
      }
    );

    const data = response.data;

    if (data.choices && data.choices.length > 0) {
      return data.choices[0].message.content;
    } else {
      console.warn('TinyLlama (Ikigai): No choices returned');
      return null;
    }
  } catch (err) {
    console.error('TinyLlama Ikigai Statement Error:', err.message || err);
    return null;
  }
}



















