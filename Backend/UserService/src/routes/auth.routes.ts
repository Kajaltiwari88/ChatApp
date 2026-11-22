import { Router } from "express";
import {
  refreshToken,
  userLogin,
  userLogout,
  userRegister,
  verifyOtp,
} from "../controllers/auth.controller.js";

const userRoutes = Router();

userRoutes.post("/auth/register", userRegister);
userRoutes.post("/auth/verify-otp", verifyOtp);
userRoutes.post("/auth/login", userLogin);
userRoutes.post("/auth/refresh-token", refreshToken);
userRoutes.post("/auth/logout", userLogout);

export default userRoutes;
