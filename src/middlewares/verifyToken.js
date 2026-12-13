
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../config/auth.js";

export const verifyToken = async (req, res, next) => {
  try {
    // Get session from BetterAuth
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    // Check authentication
    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized! Please login first.",
      });
    }

    // Store authenticated user and session
    req.user = session.user;
    req.session = session.session;

    next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Authentication verification failed.",
    });
  }
};
