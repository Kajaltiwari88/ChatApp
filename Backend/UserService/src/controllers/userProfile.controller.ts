import type { Request, Response } from "express";
import { TryCatch } from "../helpers/TryCatch.js";
import { UserModel } from "../models/users.model.js";

export const getAllUsers = TryCatch(async (req: Request, res: Response) => {
  const users = await UserModel.find();
  if (!users) {
    return res.status(404).json({ message: "Users not found" });
  }

  res.status(200).json({ message: "Users fetched successfully", users });
});

export const getUserById = TryCatch(async (req: Request, res: Response) => {
  const userId = req.params.id;
  const user = await UserModel.findById(userId);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.status(200).json({ message: "User fetched successfully", user });
});
