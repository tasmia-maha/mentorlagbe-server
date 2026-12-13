
import express from "express";

import {
  getMyProfile,
  updateMyProfile,
  getAllUsers,
  getAdminStats,
} from "../controllers/userController.js";

import { verifyToken } from "../middlewares/verifyToken.js";
import { verifyAdmin } from "../middlewares/verifyAdmin.js";

const router = express.Router();

// Get logged-in user's profile
router.get("/me", verifyToken, getMyProfile);

// Update logged-in user's profile
router.patch("/me", verifyToken, updateMyProfile);

// Admin: Get dashboard statistics
router.get("/admin/stats", verifyToken, verifyAdmin, getAdminStats);

// Get all users (admin only)
router.get("/", verifyToken, verifyAdmin, getAllUsers);

export default router;

