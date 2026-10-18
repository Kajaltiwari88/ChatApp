import { Router } from "express";
import {
  getAllUsers,
  getUserById,
} from "../controllers/userProfile.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const userProfileRoutes = Router();

userProfileRoutes.get("/users", authMiddleware, getAllUsers);
userProfileRoutes.get("/users/:id", authMiddleware, getUserById);
export default userProfileRoutes;
