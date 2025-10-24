import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import dialogflow from '@google-cloud/dialogflow';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const keyPath = join(__dirname, '..', 'config', 'chatbot-key.json');

const sessionClient = new dialogflow.SessionsClient({ keyFilename: keyPath });

/**
 * Detects intent using Dialogflow v2.
 * @param {string} projectId - Google Cloud project ID
 * @param {string} sessionId - Unique session identifier
 * @param {{ message?: string; eventName?: string; contexts?: any[] }} opts
 * @returns {Promise<object>} The Dialogflow queryResult containing fulfillmentText, intent, outputContexts, etc.
 */
export async function detectIntent(projectId, sessionId, { message, eventName, contexts = [] }) {
  
  const sessionPath = sessionClient.projectAgentSessionPath(projectId, sessionId);

 
  const queryInput = message
    ? { text: { text: message, languageCode: 'en' } }
    : { event: { name: eventName, languageCode: 'en' } };

  const request = { session: sessionPath, queryInput };

  
  if (contexts.length) {
    request.queryParams = {
      contexts: contexts.map(ctx => ({
        name: ctx.name,
        lifespanCount: ctx.lifespanCount,
        parameters: ctx.parameters,
      })),
    };
  }


  const [response] = await sessionClient.detectIntent(request);

  
  return response.queryResult;
}



