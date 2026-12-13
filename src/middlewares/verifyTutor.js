
export const verifyTutor = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized! Please login first.",
    });
  }

  if (req.user.role !== "tutor") {
    return res.status(403).json({
      success: false,
      message: "Forbidden! Tutor access only.",
    });
  }

  return next();
};
