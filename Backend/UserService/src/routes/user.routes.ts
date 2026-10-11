import { Router } from "express";
import {
  userLogin,
  userRegister,
  verifyOtp,
} from "../controllers/user.controller.js";

const userRoutes = Router();

userRoutes.post("/auth/register", userRegister);
userRoutes.post("/auth/verify-otp", verifyOtp);
userRoutes.post("/auth/login", userLogin);

export default userRoutes;
