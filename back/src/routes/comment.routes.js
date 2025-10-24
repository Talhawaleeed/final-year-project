import express from "express";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import {
  createComment,
  getCommentsForPost,
  getCommentById,
  updateComment,
  deleteComment
} from "../controllers/comment.controller.js";

const router = express.Router();


router.post("/", verifyJWT, upload.single("voiceNote"), createComment);


router.get("/post/:postId", getCommentsForPost);


router.get("/:commentId", getCommentById);
router.put("/:commentId", verifyJWT, upload.single("voiceNote"), updateComment);
router.delete("/:commentId", verifyJWT, deleteComment);

export default router;
