import mongoose from "mongoose";
import type { Request, Response } from "express";

import { TryCatch } from "../helpers/TryCatch.js";
import { chatModel } from "../models/chat.model.js";
import { messageModel } from "../models/message.model.js";

export const sendMessage = TryCatch(async (req: Request, res: Response) => {
  const senderId = res.locals.userId;
  const { chatId, text } = req.body;

  if (typeof chatId !== "string" || !mongoose.Types.ObjectId.isValid(chatId)) {
    return res.status(400).json({
      message: "Valid chat ID is required",
    });
  }

  if (typeof text !== "string" || !text.trim()) {
    return res.status(400).json({
      message: "Message text is required",
    });
  }

  const chat = await chatModel.findOne({
    _id: chatId,
    users: senderId,
  });

  if (!chat) {
    return res.status(404).json({
      message: "Chat not found",
    });
  }

  const message = await messageModel.create({
    chatId,
    senderId,
    text: text.trim(),
  });

  chat.latestMessage = {
    sender: senderId,
    text: text.trim(),
  };

  await chat.save();

  return res.status(201).json({
    success: true,
    message: "Message sent successfully",
    data: message,
  });
});

export const getMessages = TryCatch(async (req: Request, res: Response) => {
  const userId = res.locals.userId;
  const chatId = req.params.chatId;

  if (typeof chatId !== "string" || !chatId.trim()) {
    return res.status(400).json({
      message: "Chat ID is required",
    });
  }

  if (!mongoose.Types.ObjectId.isValid(chatId)) {
    return res.status(400).json({
      message: "Invalid chat ID",
    });
  }

  const chat = await chatModel.findOne({
    _id: chatId,
    users: userId,
  });

  if (!chat) {
    return res.status(404).json({
      message: "Chat not found",
    });
  }

  const messages = await messageModel.find({ chatId }).sort({ createdAt: 1 });

  return res.status(200).json({
    success: true,
    messages,
  });
});
