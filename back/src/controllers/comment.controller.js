import { Comment } from "../models/comment.model.js";
import { Post } from "../models/post.model.js";             
import { Notification } from "../models/notification.model.js";


import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";


export const createComment = asyncHandler(async (req, res) => {
  const { post, content, commentType } = req.body;
  if (!post) throw new ApiError(400, "Post ID is required");
  if (commentType === 'text' && !content) {
    throw new ApiError(400, "Content is required for text comments");
  }
  


  let voiceNoteUrl;
  if (commentType === 'voice') {
    if (!req.file) throw new ApiError(400, "Voice note file is required");
    voiceNoteUrl = `/temp/${req.file.filename}`;
  }

  const newComment = await Comment.create({
    user: req.user._id,
    post,
    content,
    commentType,
    voiceNoteUrl
  });


  await Post.findByIdAndUpdate(post, {
    $push: { comments: newComment._id }
  });



 
    const postDoc = await Post.findById(post);
    if (postDoc.user.toString() !== req.user._id.toString()) {
      await Notification.create({
        recipient: postDoc.user,  
        actor: req.user._id,  
        type: "comment",  
        post: postDoc._id,  
        comment: newComment._id,  
      });
    }


  res.status(201).json(new ApiResponse(201, newComment, "Comment created successfully"));
});


export const getCommentsForPost = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const page  = parseInt(req.query.page)  || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip  = (page - 1) * limit;

  const comments = await Comment.find({ post: postId })
    .populate("user", "username avatar fullName")
    .sort({ createdAt: -1 })
    .skip(skip)                           
    .limit(limit);                       

  const total = await Comment.countDocuments({ post: postId });  

  res.status(200).json(new ApiResponse(200, { comments, page, limit, total }, "Comments fetched successfully"));
});



export const getCommentById = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  const comment = await Comment.findById(commentId)
    .populate("user", "username avatar fullName");
  if (!comment) throw new ApiError(404, "Comment not found");
  res.status(200).json(new ApiResponse(200, comment, "Comment fetched successfully"));
});


export const updateComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  const { content, commentType } = req.body;
  const comment = await Comment.findById(commentId);
  if (!comment) throw new ApiError(404, "Comment not found");
  if (comment.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Not authorized to update this comment");
  }
  if (commentType === 'text' && !content) {
    throw new ApiError(400, "Content is required for text comments");
  }

  comment.content = content ?? comment.content;
  comment.commentType = commentType ?? comment.commentType;
  if (commentType === 'voice' && req.file) {
    comment.voiceNoteUrl = `/temp/${req.file.filename}`;
  }
  await comment.save();
  res.status(200).json(new ApiResponse(200, comment, "Comment updated successfully"));
});


export const deleteComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  const comment = await Comment.findById(commentId);
  if (!comment) throw new ApiError(404, "Comment not found");
  if (comment.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Not authorized to delete this comment");
  }

  await comment.remove();

 
  await Post.findByIdAndUpdate(comment.post, {
    $pull: { comments: comment._id }
  });

  res.status(200).json(new ApiResponse(200, null, "Comment deleted successfully"));
});
