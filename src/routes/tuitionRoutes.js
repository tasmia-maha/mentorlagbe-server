
import express from "express";

import {
  createTuition,
  getAllTuitions,
  getTuitionById,
  updateTuitionApproval,
  getMyTuitions,
  getPendingTuitions,
} from "../controllers/tuitionController.js";

import { verifyToken } from "../middlewares/verifyToken.js";
import { verifyTutor } from "../middlewares/verifyTutor.js";
import { verifyAdmin } from "../middlewares/verifyAdmin.js";

const router = express.Router();

// Public: Get all approved and active tuitions
router.get("/", getAllTuitions);

// Tutor: Get my own tuitions
router.get("/my", verifyToken, verifyTutor, getMyTuitions);

// Admin: Get all pending tuitions
router.get(
  "/admin/pending",
  verifyToken,
  verifyAdmin,
  getPendingTuitions
);

// Public: Get a single tuition by ID
router.get("/:id", getTuitionById);

// Tutor: Create a new tuition
router.post("/", verifyToken, verifyTutor, createTuition);

// Admin: Approve or reject a tuition
router.patch(
  "/:id/approval",
  verifyToken,
  verifyAdmin,
  updateTuitionApproval
);

export default router;
