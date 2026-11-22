import type { Request, Response } from "express";
import { TryCatch } from "../helpers/TryCatch.js";
import { UserModel } from "../models/users.model.js";
import validator from "validator";

export const getMyProfile = TryCatch(async (req: Request, res: Response) => {
  const userId = res.locals?.userId;

  if (!userId) {
    return res.status(401).json({
      message: "Unauthorized user",
    });
  }

  const user = await UserModel.findById(userId);

  if (!user) {
    return res.status(404).json({
      message: "User not found",
    });
  }
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({
    message: "Profile fetched successfully",
    user: {
      id: user?._id.toString(),
      name: user?.name,
      email: user?.email,
    },
  });
});

export const updateProfile = TryCatch(async (req: Request, res: Response) => {
  const userId = res.locals?.userId;

  if (!userId) {
    return res.status(401).json({
      message: "Unauthorized user",
    });
  }

  const { name } = req.body;

  if (typeof name !== "string") {
    return res.status(400).json({
      message: "Name is required",
    });
  }

  const normalizedName = name.trim();

  if (
    !validator.isLength(normalizedName, {
      min: 2,
      max: 50,
    })
  ) {
    return res.status(400).json({
      message: "Name must be between 2 and 50 characters",
    });
  }

  const updatedUser = await UserModel.findByIdAndUpdate(
    userId,
    {
      $set: { name: normalizedName },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!updatedUser) {
    return res.status(404).json({
      message: "User not found",
    });
  }

  return res.status(200).json({
    message: "Profile updated successfully",
    user: {
      id: updatedUser._id.toString(),
      name: updatedUser.name,
      email: updatedUser.email,
    },
  });
});
