
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../config/auth.js";

export const verifyToken = async (req, res, next) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (
      !session ||
      !session.user ||
      !session.session ||
      !session.user.id
    ) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized! Please login first.",
      });
    }

    req.user = session.user;
    req.session = session.session;

    return next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Authentication verification failed.",
    });
  }
};
