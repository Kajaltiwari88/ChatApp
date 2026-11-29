import jwt from "jsonwebtoken";
import type { Request, Response } from "express";
import { randomInt } from "node:crypto";
import bcrypt from "bcrypt";

import { HashPassword, UserModel } from "../models/users.model.js";
import { TryCatch } from "../helpers/TryCatch.js";
import redisClient from "../config/redis.js";
import { publishToQueue } from "../config/rabbitmq.js";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../services/generateTokens.js";

type PendingRegistration = {
  name: string;
  email: string;
  password: string;
};

export const userRegister = TryCatch(async (req: Request, res: Response) => {
  const { name, email, password } = req.body;

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      message: "Name, email, and password are required",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await UserModel.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    return res.status(409).json({
      message: "Email already exists",
    });
  }

  const otpKey = `otp:${normalizedEmail}`;
  const rateLimitKey = `register:${normalizedEmail}`;
  const pendingKey = `pending-registration:${normalizedEmail}`;

  const rateLimit = await redisClient.get(rateLimitKey);

  if (rateLimit) {
    return res.status(429).json({
      message: "Too many requests. Please try again later.",
    });
  }

  const otp = randomInt(100000, 1000000).toString();

  const hashedPassword = await HashPassword(password);

  const pendingRegistration: PendingRegistration = {
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
  };

  await redisClient.set(pendingKey, JSON.stringify(pendingRegistration), {
    EX: 300,
  });

  await redisClient.set(otpKey, otp, { EX: 300 });
  await redisClient.set(rateLimitKey, "true", { EX: 60 });

  try {
    await publishToQueue("sendOtpQueue", {
      to: normalizedEmail,
      subject: "Your OTP Code",
      text: `Your OTP is ${otp}. It expires in 5 minutes.`,
    });
  } catch (error) {
    await redisClient.del([otpKey, rateLimitKey, pendingKey]);

    throw error;
  }

  return res.status(200).json({
    message: "OTP sent successfully. Verify it to complete registration.",
  });
});

export const verifyOtp = TryCatch(async (req: Request, res: Response) => {
  const { email, otp: enteredOtp } = req.body;

  if (
    typeof email !== "string" ||
    !email.trim() ||
    enteredOtp === undefined ||
    enteredOtp === null ||
    !/^\d{6}$/.test(String(enteredOtp))
  ) {
    return res.status(400).json({
      message: "A valid email and 6-digit OTP are required",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  const otpKey = `otp:${normalizedEmail}`;
  const rateLimitKey = `register:${normalizedEmail}`;
  const pendingKey = `pending-registration:${normalizedEmail}`;

  const [storedOtp, pendingData] = await Promise.all([
    redisClient.get(otpKey),
    redisClient.get(pendingKey),
  ]);

  if (!storedOtp || storedOtp !== String(enteredOtp)) {
    return res.status(400).json({
      message: "Invalid or expired OTP",
    });
  }

  if (!pendingData) {
    return res.status(400).json({
      message: "Registration expired. Please register again.",
    });
  }

  const registration = JSON.parse(pendingData) as PendingRegistration;

  const existingUser = await UserModel.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    await redisClient.del([otpKey, rateLimitKey, pendingKey]);

    return res.status(409).json({
      message: "Email already exists. Please log in.",
    });
  }

  const newUser = await UserModel.create({
    name: registration.name,
    email: registration.email,
    password: registration.password,
  });

  const accessToken = generateAccessToken(newUser._id.toString());
  const refreshToken = generateRefreshToken(newUser._id.toString());

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "none",
    maxAge: 15 * 60 * 1000,
    path: "/",
  });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "none",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });

  await redisClient.del([otpKey, rateLimitKey, pendingKey]);

  return res.status(201).json({
    message: "Registration successful",
    user: {
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
    },
  });
});

export const userLogin = TryCatch(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    return res.status(400).json({
      message: "Email and password are required",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  const user = await UserModel.findOne({
    email: normalizedEmail,
  }).select("+password");

  if (!user) {
    return res.status(401).json({
      message: "Invalid email or password",
    });
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    return res.status(401).json({
      message: "Invalid email or password",
    });
  }

  const accessToken = generateAccessToken(user._id.toString());
  const refreshToken = generateRefreshToken(user._id.toString());

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "none",
    maxAge: 15 * 60 * 1000,
    path: "/",
  });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "none",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });

  return res.status(200).json({
    message: "Login successful",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  });
});

export const refreshToken = TryCatch(async (req: Request, res: Response) => {
  const oldRefreshToken = req.cookies.refreshToken;

  if (!oldRefreshToken) {
    return res.status(401).json({
      message: "Refresh token missing. Please log in again.",
    });
  }

  // Reject revoked refresh tokens.
  const isBlacklisted = await redisClient.get(`blacklist:${oldRefreshToken}`);

  if (isBlacklisted) {
    return res.status(401).json({
      message: "Refresh token revoked. Please log in again.",
    });
  }

  const decoded = jwt.verify(
    oldRefreshToken,
    process.env.REFRESH_TOKEN_SECRET as string,
  );

  if (typeof decoded === "string" || typeof decoded.userId !== "string") {
    return res.status(401).json({
      message: "Invalid refresh token.",
    });
  }

  const user = await UserModel.findById(decoded.userId);

  if (!user) {
    return res.status(401).json({
      message: "User not found. Please log in again.",
    });
  }

  // Revoke the old refresh token before rotating it.
  const remainingTime = (decoded.exp ?? 0) - Math.floor(Date.now() / 1000);

  if (remainingTime > 0) {
    await redisClient.set(`blacklist:${oldRefreshToken}`, "1", {
      EX: remainingTime,
    });
  }

  const accessToken = generateAccessToken(user._id.toString());
  const newRefreshToken = generateRefreshToken(user._id.toString());

  const isProduction = process.env.NODE_ENV === "production";

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "none",
    maxAge: 15 * 60 * 1000,
    path: "/",
  });

  res.cookie("refreshToken", newRefreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "none",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });

  return res.status(200).json({
    success: true,
    message: "Tokens refreshed successfully",
  });
});

export const userLogout = TryCatch(async (req: Request, res: Response) => {
  const accessToken = req.cookies.accessToken;
  const refreshToken = req.cookies.refreshToken;

  if (accessToken) {
    const decoded = jwt.decode(accessToken) as jwt.JwtPayload;

    const remainingTime = (decoded?.exp ?? 0) - Math.floor(Date.now() / 1000);

    if (remainingTime > 0) {
      await redisClient.set(`blacklist:${accessToken}`, "1", {
        EX: remainingTime,
      });
    }
  }

  if (refreshToken) {
    const decoded = jwt.decode(refreshToken) as jwt.JwtPayload;

    const remainingTime = (decoded?.exp ?? 0) - Math.floor(Date.now() / 1000);

    if (remainingTime > 0) {
      await redisClient.set(`blacklist:${refreshToken}`, "1", {
        EX: remainingTime,
      });
    }
  }

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  };

  res.clearCookie("accessToken", cookieOptions);
  res.clearCookie("refreshToken", cookieOptions);

  return res.status(200).json({
    message: "Logged out successfully",
  });
});
