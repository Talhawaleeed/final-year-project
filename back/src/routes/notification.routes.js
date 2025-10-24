import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { getNotifications, markAsRead,  getUnreadCount } from "../controllers/notification.controller.js";

const router = Router();


router.get("/", verifyJWT, getNotifications);

router.patch("/:id/read", verifyJWT, markAsRead);


router.get("/unread/count", verifyJWT, getUnreadCount);

export default router;
