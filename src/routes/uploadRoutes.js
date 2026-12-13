
import express from "express";
import { uploadImage } from "../controllers/uploadController.js";
import { verifyToken } from "../middlewares/verifyToken.js";
import { upload } from "../middlewares/upload.js";

const router = express.Router();

router.post(
  "/image",
  verifyToken,
  upload.single("image"),
  uploadImage
);

export default router;
