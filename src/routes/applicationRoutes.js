
import express from "express";

import {
  createApplication, getMyApplications, getTutorApplicants, updateApplicationStatus
} from "../controllers/applicationController.js";

import { verifyToken } from "../middlewares/verifyToken.js";
import { verifyStudent } from "../middlewares/verifyStudent.js";
import { verifyTutor } from "../middlewares/verifyTutor.js";

const router = express.Router();

// Student: Apply for a tuition
router.post("/", verifyToken, verifyStudent, createApplication);

// Student: Get my applications
router.get("/my", verifyToken, verifyStudent, getMyApplications);

// Tutor: Get applicants for my tuitions
router.get("/tutor", verifyToken,verifyTutor ,getTutorApplicants);

// Tutor: Accept or reject an application
router.patch("/:id/status", verifyToken, verifyTutor, updateApplicationStatus);
export default router;

