import express from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import {
  createPulse,
  getPulseCount,
  hasUserLiked,
  deletePulse
} from "../controllers/pulse.controller.js";

const router = express.Router();


router.post("/", verifyJWT, createPulse);
router.get("/post/:postId/count", getPulseCount);
router.get("/post/:postId/status", verifyJWT, hasUserLiked);
router.delete("/post/:postId", verifyJWT, deletePulse);

export default router;
