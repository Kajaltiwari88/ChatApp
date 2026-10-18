import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import { TryCatch } from "../helpers/TryCatch.js";
import dotenv from "dotenv";

dotenv.config();

export const authMiddleware = TryCatch(
  async (req: Request, res: Response, next: NextFunction) => {
    const accessToken =
      req.cookies.accessToken || req.headers.authorization?.split(" ")[1];

    if (!accessToken) {
      return res.status(401).json({
        message: "Access Token is missing",
      });
    }
    const decoded = jwt.verify(
      accessToken,
      process.env.ACCESS_TOKEN_SECRET as string,
    ) as {
      userId: string;
    };

    if (typeof decoded === "string" || typeof decoded?.userId !== "string") {
      return res.status(401).json({
        message: "Invalid token",
      });
    }

    res.locals.userId = decoded.userId;
    next();
  },
);
