import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import { TryCatch } from "../helpers/TryCatch.js";
import redisClient from "../config/redis.js";

export const authMiddleware = TryCatch(
  async (req: Request, res: Response, next: NextFunction) => {
    const accessToken =
      req.cookies.accessToken || req.headers.authorization?.split(" ")[1];

    if (!accessToken) {
      return res.status(401).json({
        message: "Access token is missing",
      });
    }

    const isBlacklisted = await redisClient.get(`blacklist:${accessToken}`);

    if (isBlacklisted) {
      return res.status(401).json({
        message: "Access token revoked. Please log in again.",
      });
    }

    const decoded = jwt.verify(
      accessToken,
      process.env.ACCESS_TOKEN_SECRET as string,
    ) as {
      userId: string;
    };

    if (typeof decoded === "string" || typeof decoded.userId !== "string") {
      return res.status(401).json({
        message: "Invalid access token",
      });
    }

    res.locals.userId = decoded.userId;

    next();
  },
);
