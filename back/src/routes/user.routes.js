
import { Router } from "express";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

import {
  registerUser,
  updateProfileDetails,
  updateUserAvatar,
  updateUserBanner,
  loginUser,
  logoutUser,
  searchUsers,
  followUser,
  unfollowUser,
  getCurrentUser,
  getUserById
} from "../controllers/user.controller.js";

const router = Router();

router.post("/register", registerUser);

router.post("/login", loginUser);
router.post("/logout", verifyJWT, logoutUser);


router.get("/me", verifyJWT, getCurrentUser);  


router.patch("/profile-details", verifyJWT, updateProfileDetails);


router.patch(
  "/profile-picture",
  verifyJWT,
  upload.single("avatar"),
  updateUserAvatar
);


router.patch(
  "/banner",
  verifyJWT,
  upload.single("banner"),  
  updateUserBanner
);


router.get("/search", verifyJWT, searchUsers);
router.get("/:id", verifyJWT, getUserById);


router.post("/:id/follow", verifyJWT, followUser);
router.delete("/:id/follow", verifyJWT, unfollowUser);

export default router;
