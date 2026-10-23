import { Router } from "express";
import { sendMessage, getMessages } from "../controllers/message.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const messageRoutes = Router();

messageRoutes.post("/messages", authMiddleware, sendMessage);
messageRoutes.get("/messages/:chatId", authMiddleware, getMessages);

export default messageRoutes;
