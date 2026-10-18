import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { createNewChat } from "../controllers/chat.controller.js";

const chatRoute = Router();

chatRoute.post("/create-new-chat", authMiddleware, createNewChat);

export default chatRoute;
