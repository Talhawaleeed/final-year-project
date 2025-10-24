import { detectIntent } from "../services/dialogflow.js";
import axios from "axios";
import { runTinyLlama } from "../services/tinyllama.service.js";
import winston from "winston";
import { Ikigai } from "../models/ikigai.model.js";
import { IkigaiPriorities } from "../models/ikigaiPriorities.model.js";
import { IkigaiFinal } from "../models/ikigaiFinal.model.js";

import { generateIkigaiStatements } from '../services/ikigaiStatement.service.js';

import { IkigaiStatement } from '../models/ikigaiStatement.model.js';


const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/app.log' }),
    new winston.transports.Console()
  ]
});

const chipMappings = {
  "Let's Start": { event: "LOVE_START", context: null },
  "Let's do it": { event: "GOODAT_START", context: "love-q6" },
  "Next category": { event: "WORLDNEEDS_START", context: "goodat-q7" }
};

async function handleRequest({ message, eventName, sessionId, contexts = [], user }, res, next) {
  try {
    if (!sessionId) {
      logger.error("❌ Missing sessionId");
      return res.status(400).json({ message: "Missing sessionId" });
    }

    const cleanSessionId = sessionId.split("/").pop();
    logger.info(`[handleRequest] 🟢 Processing: eventName=${eventName}, message=${message}, sessionId=${cleanSessionId}`);

    // Chip mapping
    if (message && chipMappings[message] && (!chipMappings[message].context || contexts.some(c => c.name.includes(chipMappings[message].context)))) {
      eventName = chipMappings[message].event;
      logger.info(`[handleRequest] 🔁 Mapped "${message}" to event: ${eventName}`);
      message = null;
    }

    const qr = await detectIntent(process.env.GOOGLE_CLOUD_PROJECT, cleanSessionId, {
      message,
      eventName,
      contexts
    });

    const fulfillmentText = qr.fulfillmentText || "Sorry, I didn't understand that.";
    const intentName = qr.intent?.displayName || "unknown";
    const text = (message || eventName || "").trim();
    const outputContexts = qr.outputContexts?.map(ctx => ({
      name: ctx.name,
      lifespanCount: ctx.lifespanCount,
      parameters: ctx.parameters
    })) || contexts;

    // Check payload
    let rawPayload = null;
    if (Array.isArray(qr.fulfillmentMessages)) {
      const foundPayload = qr.fulfillmentMessages.find(m => m.payload);
      if (foundPayload) rawPayload = foundPayload.payload;
    }

    let payload = null;
    if (eventName === "WELCOME" && !rawPayload) {
      payload = {
        fields: {
          richContent: {
            listValue: {
              values: [
                {
                  listValue: {
                    values: [
                      {
                        structValue: {
                          fields: {
                            type: { stringValue: "description" },
                            title: { stringValue: "Start your Reason of Being journey" },
                            text: {
                              listValue: {
                                values: [
                                  {
                                    stringValue:
                                      "I’m here to help you discover your purpose using the Ikigai framework. Let’s explore what you love, what you’re good at, what the world needs, and what you can be paid for."
                                  }
                                ]
                              }
                            }
                          }
                        }
                      },
                      {
                        structValue: {
                          fields: {
                            type: { stringValue: "chips" },
                            options: {
                              listValue: {
                                values: [
                                  {
                                    structValue: {
                                      fields: {
                                        text: { stringValue: "Let's Start" },
                                        event: { stringValue: "LOVE_START" }
                                      }
                                    }
                                  },
                                  {
                                    structValue: {
                                      fields: {
                                        text: { stringValue: "Why It Matters" },
                                        event: { stringValue: "why-it-matters" }
                                      }
                                    }
                                  }
                                ]
                              }
                            }
                          }
                        }
                      }
                    ]
                  }
                }
              ]
            }
          }
        }
      };

      outputContexts.push({
        name: `projects/${process.env.GOOGLE_CLOUD_PROJECT}/locations/global/agent/environments/default/users/default/sessions/${cleanSessionId}/contexts/start`,
        lifespanCount: 5
      });
    }

    const knownChips = Object.keys(chipMappings).concat(Object.values(chipMappings).map(m => m.event));
    const isChip = eventName ? knownChips.includes(eventName) : knownChips.includes(text);

    // Vague detection
    let isVague = false;
    let vagueMsg = "Please share a specific, concrete answer so we can proceed.";

    if (text && intentName !== "Default Welcome Intent" && !isChip) {
      const vaguePatterns = [/\b(hmm|idk|no idea|nothing|skip|don't know|not sure|whatever|dunno)\b/i, /\bi don'?t know\b/i];
      isVague = vaguePatterns.some(p => p.test(text.toLowerCase()));

      if (!isVague && /^love-|^good-|^world-/.test(intentName)) {
        const prompt = `Is this a valid, specific answer for intent '${intentName}'? If yes return 'Valid: ${text}'. If no return 'Vague: ${vagueMsg}'.\nResponse: ${text}`;
        const llm = await runTinyLlama(prompt);
        if (llm.startsWith("Vague:")) {
          isVague = true;
          vagueMsg = llm.replace(/^Vague:\s*/, "");
        }
      }

      if (isVague) {
        return res.json({ reply: vagueMsg, vague: true, contexts: outputContexts, intent: intentName });
      }
    }

    // Keyword extraction
    let keywords = [];
    let category = "other";
    const lower = intentName.toLowerCase();
    if (lower.startsWith("love")) category = "love";
    else if (lower.startsWith("good")) category = "goodAt";
    else if (lower.startsWith("world")) category = "worldNeeds";

    if (text && !isChip) {
      try {
        const { data } = await axios.post(
          "http://localhost:8001/keywords",
          { sessionId: cleanSessionId, category, text },
          { timeout: 5000 }
        );
        keywords = Array.isArray(data.keywords) ? data.keywords : [];
      } catch (err) {
        logger.error(`❌ Keyword extraction API error: ${err.message}`);
      }
    }

    // Save to DB (robust version)
    if (user?._id && text && !isChip) {
      const update = {
        $setOnInsert: {
          sessionId: cleanSessionId,
          user: user._id,
          createdAt: new Date()
        },
        $push: {
          messages: {
            $each: [
              { sender: "user", text, intentName, category, keywords, createdAt: new Date() },
              { sender: "bot", text: fulfillmentText, keywords: [], createdAt: new Date() }
            ]
          }
        }
      };

      if (keywords.length > 0) {
        if (category === "love") update.$addToSet = { loves: { $each: keywords } };
        if (category === "goodAt") update.$addToSet = { goodAts: { $each: keywords } };
        if (category === "worldNeeds") update.$addToSet = { worldNeeds: { $each: keywords } };
      }

      try {
        await Ikigai.findOneAndUpdate(
          { sessionId: cleanSessionId, user: user._id },
          update,
          { upsert: true, new: true }
        );
      } catch (err) {
        logger.error("❌ MongoDB error during conversation save:", err.message);
      }
    } else if (!user?._id) {
      logger.warn("⚠️ Skipped saving: No user._id found");
    }

    // Final payload processing
    if (rawPayload?.richContent) {
      const normalizedRichContent = rawPayload.richContent.map(row =>
        row.map(item => {
          if (item.type === "chips") {
            return {
              ...item,
              options: item.options.map(opt => ({
                text: opt.text,
                event: opt.event || chipMappings[opt.text]?.event ? { name: chipMappings[opt.text].event } : null
              }))
            };
          }
          return item;
        })
      );

      payload = {
        fields: {
          richContent: {
            listValue: {
              values: normalizedRichContent.map(row => ({
                listValue: {
                  values: row.map(item => ({
                    structValue: {
                      fields: {
                        type: { stringValue: item.type },
                        ...(item.title && { title: { stringValue: item.title } }),
                        ...(item.text && {
                          text: {
                            listValue: {
                              values: item.text.map(t => ({ stringValue: t }))
                            }
                          }
                        }),
                        ...(item.options && {
                          options: {
                            listValue: {
                              values: item.options.map(opt => ({
                                structValue: {
                                  fields: {
                                    text: { stringValue: opt.text },
                                    ...(opt.event && { event: { stringValue: opt.event.name } })
                                  }
                                }
                              }))
                            }
                          }
                        })
                      }
                    }
                  }))
                }
              }))
            }
          }
        }
      };
    }

    return res.json({
      reply: fulfillmentText,
      intent: intentName,
      contexts: outputContexts,
      ...(payload || rawPayload ? { payload: payload || rawPayload } : {}),
      vague: isVague
    });
  } catch (error) {
    logger.error(`❌ Controller error: ${error.message}`, { stack: error.stack });
    return res.status(500).json({ message: "Internal Server Error", error: error.message });
  }
}


export async function chatWithBot(req, res, next) {
  let sessionId = req.body.sessionId || "";
  sessionId = sessionId.split("/").pop();

  if (!sessionId.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
    logger.error('Invalid sessionId format');
    return res.status(400).json({ message: "Invalid sessionId format" });
  }

  return handleRequest({
    message: req.body.message,
    eventName: req.body.eventName,
    sessionId,
    contexts: req.body.contexts || [],
    user: req.user
  }, res, next);
}

export async function webhookHandler(req, res, next) {
  const qr = req.body.queryResult || {};
  const sessionPath = qr.session || "";
  const sessionId = sessionPath.split("/").pop() || "";

  if (!sessionId.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
    logger.error('Invalid sessionId format in webhook');
    return res.status(400).json({ message: "Invalid sessionId format in webhook" });
  }

  const contexts = qr.outputContexts?.map(c => ({
    name: c.name,
    lifespanCount: c.lifespanCount,
    parameters: c.parameters
  })) || [];

  return handleRequest({
    message: qr.queryText,
    eventName: null,
    sessionId,
    contexts,
    user: req.user
  }, res, next);
}




export async function getIkigaiSummary(req, res, next) {
  try {
    const sessionId = req.params.sessionId;
    const userId = req.user?._id;

    if (!sessionId || !userId) {
      return res.status(400).json({ message: "Missing sessionId or user" });
    }

    // Fetch both priorities and raw entries
    const [prioritized, entries] = await Promise.all([
      IkigaiPriorities.findOne({ sessionId, user: userId }),
      Ikigai.find({ sessionId, user: userId }),
    ]);

    // Decide values for each category:
    const loves = prioritized?.loves?.length
      ? prioritized.loves
      : entries.filter(e => Array.isArray(e.loves)).flatMap(e => e.loves);

    const goodAts = prioritized?.goodAts?.length
      ? prioritized.goodAts
      : entries.filter(e => Array.isArray(e.goodAts)).flatMap(e => e.goodAts);

    const worldNeeds = prioritized?.worldNeeds?.length
      ? prioritized.worldNeeds
      : entries.filter(e => Array.isArray(e.worldNeeds)).flatMap(e => e.worldNeeds);

    return res.json({ loves, goodAts, worldNeeds });
  } catch (err) {
    console.error("❌ Error in getIkigaiSummary:", err);
    next(err);
  }
}


export async function saveIkigaiPriorities(req, res, next) {
  try {
    const { sessionId, priorities } = req.body;
    const userId = req.user?._id;

    // 🔒 Basic validation
    if (!sessionId || !userId || !priorities) {
      return res.status(400).json({ message: "Missing sessionId, userId, or priorities" });
    }

    // 🔍 Check if a document already exists
    let existing = await IkigaiPriorities.findOne({ sessionId, user: userId });
    if (!existing) {
      // Create a blank one if it doesn't exist
      existing = new IkigaiPriorities({ sessionId, user: userId });
    }

    // 🧠 Determine what was submitted and what step is next
    let nextStep = null;

    if (priorities.loves) {
      existing.loves = priorities.loves;
      nextStep = "goodAt";
    } else if (priorities.goodAts) {
      existing.goodAts = priorities.goodAts;
      nextStep = "worldNeeds";
    } else if (priorities.worldNeeds) {
      existing.worldNeeds = priorities.worldNeeds;
      nextStep = "chatbot";
    }

    // 💾 Save updated priorities
    const saved = await existing.save();

    res.json({
      success: true,
      data: saved,
      next: nextStep,
    });
  } catch (err) {
    console.error("❌ Error in saveIkigaiPriorities:", err);
    res.status(500).json({ message: "Something went wrong", error: err.message });
  }
}



export async function getFinalIkigaiChoices(req, res, next) {
  try {
    const sessionId = req.params.sessionId;
    const userId = req.user?._id;

    if (!sessionId || !userId) {
      return res.status(400).json({ message: "Missing sessionId or user" });
    }

    const result = await IkigaiFinal.findOne({ user: userId, sessionId });

    if (!result) {
      return res.status(404).json({ message: "No final choices found" });
    }

    return res.json({ success: true, data: result });
  } catch (err) {
    console.error("❌ Error in getFinalIkigaiChoices:", err);
    return res.status(500).json({ message: "Something went wrong" });
  }
}


export async function saveFinalIkigaiChoices(req, res, next) {
  try {
    const { sessionId, topLove, topGoodAt, topWorldNeed } = req.body;
    const userId = req.user?._id;

    if (!sessionId || !userId || !topLove || !topGoodAt || !topWorldNeed) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const update = {
      user: userId,
      sessionId,
      topLove,
      topGoodAt,
      topWorldNeed,
    };

    const saved = await IkigaiFinal.findOneAndUpdate(
      { user: userId, sessionId },
      update,
      { upsert: true, new: true }
    );

    return res.json({ success: true, data: saved });
  } catch (err) {
    console.error("❌ Error in saveFinalIkigaiChoices:", err);
    return res.status(500).json({ message: "Something went wrong" });
  }
}



export const generateStatement = async (req, res) => {
  const { love, goodAt, worldNeed } = req.body;

  // Step 1: Validate input
  if (!love || !goodAt || !worldNeed) {
    return res.status(400).json({ error: 'Missing input fields: love, goodAt, or worldNeed' });
  }

  try {
    // Step 2: Call LLM service
    const result = await generateIkigaiStatements({ love, goodAt, worldNeed });

    // Step 3: Check for errors
    if (!result || result.length === 0) {
      return res.status(500).json({ error: 'Failed to generate Ikigai statements' });
    }

    // Step 4: Success
    return res.status(200).json({ statements: result });
  } catch (error) {
    console.error('🚨 generateStatement error:', error.message || error);
    return res.status(500).json({ error: 'Internal server error while generating statements' });
  }
};



export async function saveIkigaiStatement(req, res, next) {
  try {
    const { sessionId, finalStatement } = req.body;
    const userId = req.user?._id;

    if (!sessionId || !finalStatement || !userId) {
      return res.status(400).json({ message: 'Missing sessionId, statement or user' });
    }

    const saved = await IkigaiStatement.findOneAndUpdate(
      { sessionId, user: userId },
      {
        $set: {
          statement: finalStatement,
          createdAt: new Date()
        }
      },
      { upsert: true, new: true }
    );

    return res.json({ success: true, data: saved });
  } catch (err) {
    console.error('❌ Error saving Ikigai statement:', err);
    res.status(500).json({ message: 'Failed to save statement' });
  }
}


export const getIkigaiStatement = async (req, res) => {
  try {
    const sessionId = req.params.sessionId;
    const userId = req.user?._id;

    if (!sessionId || !userId) {
      return res.status(400).json({ message: "Missing sessionId or user ID." });
    }

    const result = await IkigaiStatement.findOne({ sessionId, user: userId });

    if (!result) {
      return res.status(404).json({ message: "No Ikigai statement found for this session." });
    }

    // ✅ Show result in console
    console.log("✅ Ikigai statement found:", result);

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    console.error("❌ Error in getIkigaiStatement:", err);
    return res.status(500).json({ message: "Failed to fetch Ikigai statement" });
  }
};




export async function getConversationHistory(req, res, next) {
  try {
    const sessionId = req.params.sessionId;
    const userId = req.user?._id;

    if (!sessionId || !userId) {
      return res.status(400).json({ message: "Missing sessionId or user" });
    }

    const doc = await Ikigai.findOne({ sessionId, user: userId }, 'messages').lean();

    if (!doc) {
      return res.status(404).json({ message: "No conversation found." });
    }

    return res.json({ messages: doc.messages || [] });
  } catch (err) {
    console.error("❌ Error in getConversationHistory:", err);
    next(err);
  }
}


export async function clearConversationHistory(req, res, next) {
  try {
    const sessionId = req.params.sessionId;
    const userId = req.user?._id;

    if (!sessionId || !userId) {
      return res.status(400).json({ message: "Missing sessionId or user" });
    }

    await Ikigai.deleteOne({ sessionId, user: userId });

    return res.json({ message: "Conversation reset successfully." });
  } catch (err) {
    console.error("❌ Error in clearConversationHistory:", err);
    next(err);
  }
}





