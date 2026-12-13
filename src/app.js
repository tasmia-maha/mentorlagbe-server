
import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./config/auth.js";
import { verifyToken } from "./middlewares/verifyToken.js";
import { verifyStudent } from "./middlewares/verifyStudent.js";
import { verifyTutor } from "./middlewares/verifyTutor.js";
import { verifyAdmin } from "./middlewares/verifyAdmin.js";
import userRoutes from "./routes/userRoutes.js";
import tuitionRoutes from "./routes/tuitionRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import { handleStripeWebhook } from "./controllers/paymentController.js";
import uploadRoutes from "./routes/uploadRoutes.js";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

// BetterAuth route
app.all("/api/auth/*splat", toNodeHandler(auth));

// Stripe Webhook - must be before express.json()
app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  handleStripeWebhook
);

// JSON middleware
app.use(express.json());

// User API routes
app.use("/api/users", userRoutes);
app.use("/api/uploads", uploadRoutes);
// Tuition API routes
app.use("/api/tuitions", tuitionRoutes);
// Application API routes
app.use("/api/applications", applicationRoutes);
// Payment API routes
app.use("/api/payments", paymentRoutes);
// protected route
app.get("/api/protected", verifyToken, (req, res) => {
  res.status(200).json({
    success: true,
    message: "You are authenticated and can access this protected route.",
    user:{
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        plan: req.user.plan,
    }
  });
});

//student protected route
app.get("/api/student/dashboard", verifyToken, verifyStudent, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to the student dashboard! You have access to student-specific resources.",
    role: req.user.role,
  });
});

//tutor protected route
app.get("/api/tutor/dashboard", verifyToken, verifyTutor, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to the tutor dashboard! You have access to tutor-specific resources.",
    role: req.user.role,
  });
});

//admin protected route
app.get("/api/admin/dashboard", verifyToken, verifyAdmin, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to the admin dashboard! You have access to admin-specific resources.",
    role: req.user.role,
  });
});

// Main API
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to MentorLagbe API!",
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "MentorLagbe API is healthy",
    timestamp: new Date().toISOString(),
  });
});

export default app;
