import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  getMyProfile,
  updateProfile,
} from "../controllers/profile.controller.js";

const profileRoute = Router();

profileRoute.get("/auth/me", authMiddleware, getMyProfile);
profileRoute.patch("/auth/update-profile", authMiddleware, updateProfile);

export default profileRoute;
