import type { Request, Response } from "express";
import { TryCatch } from "../helpers/TryCatch.js";
import { chatModel } from "../models/chat.model.js";

export const createNewChat = TryCatch(async (req: Request, res: Response) => {
  const userId = res.locals.userId;
  const { otherUserId } = req.body;

  if (!otherUserId) {
    return res.status(400).json({
      message: "Other user id is required",
    });
  }
  const existingChat = await chatModel.findOne({
    users: { $all: [userId, otherUserId], $size: 2 },
  });

  if (existingChat) {
    return res.status(400).json({
      message: "Chat already exists",
      chatId: existingChat._id,
    });
  }

  const newChat = await chatModel.create({
    users: [userId, otherUserId],
  });

  res.status(201).json({
    message: "New Chat Created",
    chatId: newChat._id,
  });
});
