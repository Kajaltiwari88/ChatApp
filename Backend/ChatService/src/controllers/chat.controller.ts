import type { Request, Response } from "express";
import { TryCatch } from "../helpers/TryCatch.js";
import { chatModel } from "../models/chat.model.js";
import { messageModel } from "../models/message.model.js";
import axios from "axios";

export const createNewChat = TryCatch(async (req: Request, res: Response) => {
  const userId = res.locals.userId;
  const { otherUserId } = req.body;

  if (!userId) {
    return res.status(401).json({
      message: "Unauthorized user",
    });
  }

  if (!otherUserId) {
    return res.status(400).json({
      message: "Other user id is required",
    });
  }

  if (String(userId) === String(otherUserId)) {
    return res.status(400).json({
      message: "You cannot create a chat with yourself",
    });
  }

  const existingChat = await chatModel.findOne({
    users: { $all: [userId, otherUserId], $size: 2 },
  });

  if (existingChat) {
    return res.status(200).json({
      message: "Chat already exists",
      chatId: existingChat._id,
    });
  }

  const newChat = await chatModel.create({
    users: [userId, otherUserId],
  });

  return res.status(201).json({
    message: "New chat created",
    chatId: newChat._id,
  });
});

export const getAllChats = TryCatch(async (req: Request, res: Response) => {
  const userId = String(res.locals.userId);

  if (!userId) {
    return res.status(400).json({
      message: "User id is required",
    });
  }

  const chats = await chatModel.find({ users: userId }).sort({ updatedAt: -1 });

  const chatWithUserData = await Promise.all(
    chats.map(async (chat) => {
      const otherUserId = chat.users.find((id) => String(id) !== userId);

      const unseenCount = await messageModel.countDocuments({
        chatId: chat._id,
        senderId: { $ne: userId },
        seen: false,
      });

      try {
        const accessToken =
          req.cookies?.accessToken || req.headers.authorization?.split(" ")[1];

        const { data } = await axios.get(
          `${process.env.USER_SERVICE_URL}/api/v1/users/${otherUserId}`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        );

        return {
          ...chat.toObject(),
          latestMessage: chat.latestMessage || null,
          otherUser: data?.user ?? data,
          unseenCount,
        };
      } catch (error: any) {
        console.error("Error fetching user data:", error);

        return {
          ...chat.toObject(),
          latestMessage: chat.latestMessage || null,
          otherUser: {
            _id: otherUserId,
            name: "Unknown User",
          },
          unseenCount,
        };
      }
    }),
  );

  return res.status(200).json({
    message: "Chats retrieved successfully",
    chats: chatWithUserData,
  });
});
