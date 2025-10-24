import axios from 'axios';

const LLM_URL = process.env.LLM_API_URL || 'http://localhost:1234/v1/chat/completions';

export async function runTinyLlama(prompt) {
  try {
    const response = await axios.post(LLM_URL, {
      model: "tinyllama",
      messages: [
        {
          role: "user",
          content: prompt
        }
      ]
    }, {
      headers: {
        "Content-Type": "application/json"
      }
    });

    const data = response.data;

    if (data.choices && data.choices.length > 0) {
      return data.choices[0].message.content;
    } else {
      console.warn("TinyLlama: No choices returned");
      return "Vague: Please share a specific activity you’re passionate about.";
    }
  } catch (err) {
    console.error("TinyLlama Error:", err.message || err);
    return "Vague: Please share a specific activity you’re passionate about.";
  }
}



