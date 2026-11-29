import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import chatRoute from "./routes/chat.route.js";
import cookieParser from "cookie-parser";
import messageRoutes from "./routes/message.route.js";
import { app, server } from "./config/socket.js";
dotenv.config();

app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "https://chat-app-seven-sooty-xqy32vp5cy.vercel.app",
    ],
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());

const port = process.env.PORT;

app.use("/api/v1/", chatRoute);
app.use("/api/v1/", messageRoutes);

const startServer = async () => {
  try {
    await connectDB();
    server.listen(port, () => {
      console.log(`Server is running on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
