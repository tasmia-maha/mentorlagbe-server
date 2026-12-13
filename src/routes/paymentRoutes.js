
import express from "express";

import {
  createCheckoutSession,
  verifyCheckoutSession,getAllPayments
} from "../controllers/paymentController.js";
import { verifyAdmin } from "../middlewares/verifyAdmin.js";
import { verifyToken } from "../middlewares/verifyToken.js";

const router = express.Router();



// Create Stripe Checkout Session
router.post(
  "/create-checkout-session",
  verifyToken,
  createCheckoutSession
);

// Verify Stripe Checkout Session
router.post(
  "/checkout-verify",
  verifyToken,
  verifyCheckoutSession
);
    
// Admin: Get all payment transactions
router.get(
  "/admin/all",
  verifyToken,
  verifyAdmin,
  getAllPayments
);

//create stripe checkout session 
router.post(
  "/create-checkout-session",
  verifyToken,
  createCheckoutSession
);

// Verify Stripe Checkout Session
router.post(
  "/checkout-verify",
  verifyToken,
  verifyCheckoutSession
);
export default router;
