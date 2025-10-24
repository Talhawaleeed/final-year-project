import { Notification } from "../models/notification.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getNotifications = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const [notifications, total] = await Promise.all([
    Notification.find({ recipient: req.user._id })
      .populate("actor", "username avatar")
      .populate("post", "content")
      .populate("comment", "content")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments({ recipient: req.user._id })
  ]);

  res.status(200).json(new ApiResponse(200, { notifications, page, limit, total }, "Notifications fetched"));
});


export const markAsRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const notif = await Notification.findOneAndUpdate(
    { _id: id, recipient: req.user._id },
    { isRead: true },
    { new: true }
  );
  if (!notif) throw new ApiError(404, "Notification not found");
  res.status(200).json(new ApiResponse(200, notif, "Notification marked as read"));
});



export const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({
    recipient: req.user._id,
    isRead: false
  });
  res.status(200).json(new ApiResponse(200, { count }, "Unread count fetched"));
});
