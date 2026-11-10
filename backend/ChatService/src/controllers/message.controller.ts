import mongoose from "mongoose";
import type { Request, Response } from "express";

import { TryCatch } from "../helpers/TryCatch.js";
import { chatModel } from "../models/chat.model.js";
import { messageModel } from "../models/message.model.js";
import { getReceiverSocketId, io } from "../config/socket.js";

export const sendMessage = TryCatch(async (req: Request, res: Response) => {
  const senderId = res.locals.userId;
  const { chatId, text } = req.body;
  const image = req.file;

  if (!senderId) {
    return res.status(401).json({
      message: "Unauthorized access",
    });
  }

  if (typeof chatId !== "string" || !mongoose.Types.ObjectId.isValid(chatId)) {
    return res.status(400).json({
      message: "Valid chat ID is required",
    });
  }

  if (!text && !image) {
    return res.status(400).json({
      message: "Either text or image is required",
    });
  }

  const chat = await chatModel.findById(chatId);

  if (!chat) {
    return res.status(404).json({
      message: "Chat not found",
    });
  }

  const isUserInChat = chat.users.some(
    (userId) => userId.toString() === senderId.toString(),
  );

  if (!isUserInChat) {
    return res.status(403).json({
      message: "You are not a participant of this chat",
    });
  }

  const otherUserId = chat.users.find(
    (userId) => userId.toString() !== senderId.toString(),
  );

  if (!otherUserId) {
    return res.status(401).json({
      message: "Unauthorized access",
    });
  }

  const receiverSocketId = getReceiverSocketId(otherUserId.toString());

  let isReceiverInChatRoom = false;

  if (receiverSocketId) {
    const receiverSocket = io.sockets.sockets.get(receiverSocketId);

    if (receiverSocket && receiverSocket.rooms.has(chatId.toString())) {
      isReceiverInChatRoom = true;
    }
  }

  const messageData: any = {
    chatId,
    senderId,
    seen: isReceiverInChatRoom,
    seenAt: isReceiverInChatRoom ? new Date() : null,
  };

  if (image) {
    messageData.image = {
      url: image.path,
      publicId: image.filename,
    };

    messageData.messageType = "image";
    messageData.text = text || "";
  } else {
    messageData.messageType = "text";
    messageData.text = text;
  }

  const message = new messageModel(messageData);
  const savedMessage = await message.save();

  const latestMessageText = image ? "📷 Sent an image" : text;

  await chatModel.findByIdAndUpdate(
    chatId,
    {
      latestMessage: {
        text: latestMessageText,
        sender: senderId,
      },
      updatedAt: new Date(),
    },
    { new: true },
  );

  // Send real-time message ONLY to receiver
  if (receiverSocketId) {
    io.to(receiverSocketId).emit("newMessage", savedMessage);
  }

  // Notify sender when receiver is already in the chat
  const senderSocketId = getReceiverSocketId(senderId.toString());

  if (isReceiverInChatRoom && senderSocketId) {
    io.to(senderSocketId).emit("messageSeen", {
      messageId: savedMessage._id,
      chatId,
      seenBy: otherUserId,
    });
  }

  return res.status(201).json({
    message: "Message sent successfully",
    data: savedMessage,
    sender: senderId,
  });
});

export const getMessages = TryCatch(async (req: Request, res: Response) => {
  const userId = res.locals.userId;
  const chatId = req.params.chatId;

  if (typeof chatId !== "string" || !chatId.trim()) {
    return res.status(400).json({ message: "Chat ID is required" });
  }

  if (!mongoose.Types.ObjectId.isValid(chatId)) {
    return res.status(400).json({ message: "Invalid chat ID" });
  }

  const chat = await chatModel.findOne({
    _id: chatId,
    users: userId,
  });

  if (!chat) {
    return res.status(404).json({ message: "Chat not found" });
  }

  // Find unseen messages before updating them
  const unseenMessages = await messageModel.find({
    chatId,
    senderId: { $ne: userId },
    seen: false,
  });

  if (unseenMessages.length > 0) {
    await messageModel.updateMany(
      {
        chatId,
        senderId: { $ne: userId },
        seen: false,
      },
      {
        $set: {
          seen: true,
          seenAt: new Date(),
        },
      },
    );

    // Notify each sender
    const senderIds = [
      ...new Set(unseenMessages.map((msg) => msg.senderId.toString())),
    ];

    senderIds.forEach((senderId) => {
      const senderSocketId = getReceiverSocketId(senderId);

      if (senderSocketId) {
        io.to(senderSocketId).emit("messageSeen", {
          chatId,
          seenBy: userId,
        });
      }
    });
  }

  const messages = await messageModel.find({ chatId }).sort({ createdAt: 1 });

  return res.status(200).json({
    success: true,
    messages,
  });
});
