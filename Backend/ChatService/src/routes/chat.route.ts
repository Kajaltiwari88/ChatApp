import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { createNewChat, getAllChats } from "../controllers/chat.controller.js";

const chatRoute = Router();

chatRoute.post("/create-new-chat", authMiddleware, createNewChat);
chatRoute.get("/all-chats", authMiddleware, getAllChats);

export default chatRoute;
