
import { stripe } from "../config/stripe.js";
import { getCollections } from "../config/collections.js";

// Expected Pro plan prices in cents
const PLAN_PRICES = {
  student: 1000, // $10
  tutor: 1500,   // $15
};

// Shared function: Validate payment, save payment and upgrade user
const processSuccessfulPayment = async (session) => {
  // Verify completed payment
  if (
    session.status !== "complete" ||
    session.payment_status !== "paid" ||
    session.mode !== "payment"
  ) {
    throw new Error("Payment is not completed or valid.");
  }

  const {
    userEmail,
    userRole,
    planName,
  } = session.metadata || {};

  // Validate metadata
  if (
    !userEmail ||
    !["student", "tutor"].includes(userRole) ||
    planName !== "pro"
  ) {
    throw new Error("Invalid payment metadata.");
  }

  // Validate amount and currency
  const expectedAmount = PLAN_PRICES[userRole];

  if (
    session.amount_total !== expectedAmount ||
    session.currency !== "usd"
  ) {
    throw new Error("Payment amount or currency is invalid.");
  }

  const { users, payments } = getCollections();

  // Find user and verify role
  const user = await users.findOne({
    email: userEmail,
    role: userRole,
  });

  if (!user) {
    throw new Error("Payment user not found.");
  }

  const transactionId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id || session.id;

  // Save payment record first (idempotent)
  try {
    await payments.insertOne({
      userEmail: user.email,
      userName: user.name || "",
      userRole,
      planName,
      amount: session.amount_total / 100,
      currency: session.currency,
      transactionId,
      stripeSessionId: session.id,
      paymentStatus: "paid",
      paidAt: new Date(),
    });
  } catch (error) {
    if (error.code === 11000) {
      const existingPayment = await payments.findOne({
        stripeSessionId: session.id,
      });
      if (!existingPayment) {
        throw error;
      }
    } else {
      throw error;
    }
  }


  // Upgrade user after payment record is saved
  const updateResult = await users.updateOne(
    { _id: user._id },
    {
      $set: {
        plan: "pro",
        updatedAt: new Date(),
      },
    }
  );

  if (updateResult.matchedCount === 0) {
    throw new Error("Payment user not found.");
  }

  return { alreadyVerified: updateResult.modifiedCount === 0 };
};

// 1. Create Checkout Session
export const createCheckoutSession = async (req, res) => {
  try {
    const { users } = getCollections();

    const user = await users.findOne({
      email: req.user.email,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (!["student", "tutor"].includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only students and tutors can upgrade.",
      });
    }

    if (user.plan === "pro") {
      return res.status(400).json({
        success: false,
        message: "You already have a Pro plan.",
      });
    }

    // Tutor: $15, Student: $10
    const amount = PLAN_PRICES[user.role];

    const clientUrl =
      process.env.CLIENT_URL || "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
      allowed_payment_method_types: ["card"],
      mode: "payment",

      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "MentorLagbe Pro Plan",
              description: `${user.role} Pro membership`,
            },
            unit_amount: amount,
          },
          quantity: 1,
        },
      ],

      customer_email: user.email,

      metadata: {
        userEmail: user.email,
        userName: user.name || "",
        userRole: user.role,
        planName: "pro",
      },

      success_url: `${clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/payment/cancel`,
    });

    return res.status(200).json({
      success: true,
      message: "Checkout session created successfully.",
      url: session.url,
    });
  } catch (error) {
    console.error("Create checkout session error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create checkout session.",
    });
  }
};

// 2. Stripe Webhook
export const handleStripeWebhook = async (req, res) => {
  const signature = req.headers["stripe-signature"];

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (error) {
    console.error("Webhook signature error:", error.message);

    return res.status(400).send(
      `Webhook Error: ${error.message}`
    );
  }

  try {
    if (event.type === "checkout.session.completed") {
      await processSuccessfulPayment(event.data.object);
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("Webhook processing error:", error);

    return res.status(500).json({
      success: false,
      message: "Webhook processing failed.",
    });
  }
};


// 3. Verify Checkout Session
export const verifyCheckoutSession = async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (
      typeof sessionId !== "string" ||
      !sessionId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid session ID is required.",
      });
    }

    // Retrieve session directly from Stripe
    const session =
      await stripe.checkout.sessions.retrieve(sessionId);

    // Verify session ownership
    if (session.metadata?.userEmail !== req.user.email) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this payment.",
      });
    }

    // Validate payment and upgrade user
    const result = await processSuccessfulPayment(session);

    return res.status(200).json({
      success: true,
      message: result.alreadyVerified
        ? "Payment already verified."
        : "Payment verified successfully.",
      alreadyVerified: result.alreadyVerified,
      paymentStatus: session.payment_status,
      planName: session.metadata.planName,
    });
  } catch (error) {
    console.error("Verify checkout session error:", error);

    const isValidationError = [
      "Payment is not completed or valid.",
      "Invalid payment metadata.",
      "Payment amount or currency is invalid.",
      "Payment user not found.",
    ].includes(error.message);

    return res.status(isValidationError ? 400 : 500).json({
      success: false,
      message: isValidationError
        ? error.message
        : "Failed to verify payment session.",
    });
  }
};

// Admin: Get all payment transactions
export const getAllPayments = async (req, res) => {
  try {
    const { payments } = getCollections();

    const allPayments = await payments
      .find({})
      .sort({ paidAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      message: "Payment transactions retrieved successfully.",
      totalPayments: allPayments.length,
      payments: allPayments,
    });
  } catch (error) {
    console.error("Get all payments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve payment transactions.",
    });
  }
};
