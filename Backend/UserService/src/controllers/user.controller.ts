import type { Request, Response } from "express";
import { randomInt } from "node:crypto";
import bcrypt from "bcrypt";

import { HashPassword, UserModel } from "../models/users.model.js";

import { TryCatch } from "../helpers/TryCatch.js";
import redisClient from "../config/redis.js";
import { publishToQueue } from "../config/rabbitmq.js";
import { generateAccessToken } from "../services/generateTokens.js";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: (process.env.NODE_ENV === "production" ? "none" : "lax") as
    | "none"
    | "lax",
  maxAge: 15 * 60 * 1000,
  path: "/",
};

export const userRegister = TryCatch(async (req: Request, res: Response) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({
      message: "All fields are required",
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

  const rateLimitKey = `register:${normalizedEmail}`;

  const rateLimit = await redisClient.get(rateLimitKey);

  if (rateLimit) {
    return res.status(429).json({
      message: "Too many requests. Please try again later.",
    });
  }

  const otp = randomInt(100000, 1000000).toString();
  const otpKey = `otp:${normalizedEmail}`;

  await redisClient.set(otpKey, otp, {
    EX: 300,
  });

  await redisClient.set(rateLimitKey, "true", {
    EX: 60,
  });

  try {
    await publishToQueue("sendOtpQueue", {
      to: normalizedEmail,
      subject: "Your OTP Code",
      text: `Your OTP is ${otp}. It expires in 5 minutes.`,
    });
  } catch (error) {
    await redisClient.del([otpKey, rateLimitKey]);
    throw error;
  }

  return res.status(200).json({
    message: "OTP sent successfully. Verify it to complete registration.",
  });
});

export const verifyOtp = TryCatch(async (req: Request, res: Response) => {
  const { name, email, password, otp: enteredOtp } = req.body;

  if (!name || !email || !password || !enteredOtp) {
    return res.status(400).json({
      message: "name, email, password, and OTP are required",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const otpKey = `otp:${normalizedEmail}`;

  const storedOtp = await redisClient.get(otpKey);

  if (!storedOtp || enteredOtp.toString() !== storedOtp) {
    return res.status(400).json({
      message: "Invalid or expired OTP",
    });
  }

  const existingUser = await UserModel.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    await redisClient.del([otpKey, `register:${normalizedEmail}`]);

    return res.status(409).json({
      message: "Email already exists",
    });
  }

  const hashedPassword = await HashPassword(password);

  const newUser = new UserModel({
    name,
    email: normalizedEmail,
    password: hashedPassword,
  });

  await newUser.save();

  const accessToken = await generateAccessToken(newUser._id.toString());

  await redisClient.del([otpKey, `register:${normalizedEmail}`]);
  res.cookie("accessToken", accessToken, cookieOptions);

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

  if (!email || !password) {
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

  const isPasswordValid = await bcrypt.compare(password, user?.password);

  if (!isPasswordValid) {
    return res.status(401).json({
      message: "Invalid email or password",
    });
  }

  const accessToken = await generateAccessToken(user._id.toString());
  res.cookie("accessToken", accessToken, cookieOptions);

  return res.status(200).json({
    message: "Login successful",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  });
});
