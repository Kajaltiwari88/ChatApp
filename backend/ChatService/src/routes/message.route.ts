import { Router } from "express";
import { sendMessage, getMessages } from "../controllers/message.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const messageRoutes = Router();

messageRoutes.post(
  "/messages",
  authMiddleware,
  upload.single("image"),
  sendMessage,
);
messageRoutes.get("/messages/:chatId", authMiddleware, getMessages);

export default messageRoutes;
