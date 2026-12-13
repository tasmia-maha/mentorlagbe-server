
export const verifyStudent = (req, res, next) => {
  if (req.user?.role !== "student") {
    return res.status(403).json({
      success: false,
      message: "Forbidden! Student access only.",
    });
  }

  next();
};
