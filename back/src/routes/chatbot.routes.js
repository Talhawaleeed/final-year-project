import express from "express";
import {
  chatWithBot,
  webhookHandler,
  getIkigaiSummary,
  saveIkigaiPriorities,
  getConversationHistory,
  clearConversationHistory,
  saveFinalIkigaiChoices,
  getFinalIkigaiChoices,
  generateStatement,
  saveIkigaiStatement,
  getIkigaiStatement,

} from "../controllers/chatbot.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = express.Router();


router.post("/chat", verifyJWT, chatWithBot);


router.post("/webhook", webhookHandler);

router.get("/summary/:sessionId", verifyJWT, getIkigaiSummary);
router.post("/priorities", verifyJWT, saveIkigaiPriorities);


router.post("/final", verifyJWT, saveFinalIkigaiChoices);


router.get("/final/:sessionId", verifyJWT, getFinalIkigaiChoices);

router.post('/ikigai/statement', generateStatement);

router.post("/save-statement", verifyJWT, saveIkigaiStatement);

router.get("/ikigai-statement/:sessionId", verifyJWT, getIkigaiStatement);



router.get("/history/:sessionId", verifyJWT, getConversationHistory);
router.delete("/history/:sessionId", verifyJWT, clearConversationHistory);

export default router;
