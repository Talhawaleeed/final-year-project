import express from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";
import {
  createPost,
  getAllPosts,
  getPostById,
  deletePost,
  searchPosts,
  getPostsByUser,
  getFollowingFeed,
} from "../controllers/post.controller.js";

const router = express.Router();


router.post("/", verifyJWT, upload.array("media", 5), createPost);


router.get("/search", verifyJWT, searchPosts);
router.get("/user/:userId", verifyJWT, getPostsByUser);
router.get("/feed", verifyJWT, getFollowingFeed);


router.get("/:postId", verifyJWT, getPostById);
router.delete("/:postId", verifyJWT, deletePost);

router.get("/", verifyJWT, getAllPosts);


export default router;


