import express from "express";
import http from "http";
import { Server, Socket } from "socket.io";
import dotenv from "dotenv";

dotenv.config();

const app = express();

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ["http://localhost:3000", process.env.FRONTEND_URL!],
    methods: ["GET", "POST"],
    credentials: true,
  },
});

const userSocketMap: Record<string, string> = {};

export const getReceiverSocketId = (receiverId: string): string | undefined => {
  return userSocketMap[receiverId];
};

io.on("connection", (socket: Socket) => {
  console.log("A user connected:", socket?.id);

  const userId = socket.handshake.query.userId as string;

  if (userId && userId !== undefined) {
    userSocketMap[userId] = socket?.id;
    console.log(`User ${userId} connected with socket ID: ${socket?.id}`);
  }

  io.emit("getOnlineUsers", Object.keys(userSocketMap));

  if (userId) {
    socket.join(userId);
  }

  socket.on("typing", (data) => {
    console.log(`User ${data?.userId} is typing in chat ${data?.chatId}`);

    socket.to(data?.chatId).emit("userTyping", {
      userId: data?.userId,
      chatId: data?.chatId,
    });
  });

  socket.on("stopTyping", (data) => {
    console.log(`User ${data?.userId} stopped typing in chat ${data?.chatId}`);

    socket.to(data?.chatId).emit("userStopTyping", {
      userId: data?.userId,
      chatId: data?.chatId,
    });
  });

  socket.on("joinChat", (chatId) => {
    socket.join(chatId);
    console.log(`User ${userId} joined chat ${chatId}`);
  });

  socket.on("leaveChat", (chatId) => {
    socket.leave(chatId);
    console.log(`User ${userId} left chat ${chatId}`);
  });

  socket.on("disconnect", () => {
    console.log("A user disconnected:", socket?.id);

    if (userId && userSocketMap[userId] === socket?.id) {
      delete userSocketMap[userId];
    }

    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  });

  socket.on("connect_error", (err) => {
    console.error("Socket connection error:", err);
  });
});

export { server, app, io, userSocketMap };
