import dotenv from 'dotenv';
dotenv.config();

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true,
  })
);

app.use(express.json());

app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
app.use(cookieParser());


import userRouter from "./routes/user.routes.js";
import postRouter from "./routes/post.routes.js";
import commentRouter from "./routes/comment.routes.js";
import pulseRouter from "./routes/pulse.routes.js";
import notificationRouter from "./routes/notification.routes.js";
import chatbotRouter from "./routes/chatbot.routes.js";






app.use("/api/v1/users", userRouter);
app.use("/api/v1/posts", postRouter);
app.use("/api/v1/comments", commentRouter);
app.use("/api/v1/pulses", pulseRouter);
app.use("/api/v1/notifications", notificationRouter);

app.use('/', chatbotRouter);




import { ApiError } from "./utils/ApiError.js";



app.use((err, req, res, next) => {
  console.error(err); 

  if (err instanceof ApiError) {
    return res
      .status(err.statusCode)
      .json({ success: false, message: err.message, errors: err.errors });
  }

  res
    .status(500)
    .json({ success: false, message: err.message || "Internal Server Error" });
});

// http://localhost:8000/api/v1/users/register

export { app };
