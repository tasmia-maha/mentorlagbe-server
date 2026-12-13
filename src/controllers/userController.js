
import { getCollections } from "../config/collections.js";

// Get logged-in user's profile
export const getMyProfile = async (req, res) => {
  try {
    const { users } = getCollections();

    const user = await users.findOne(
      { email: req.user.email },
      {
        projection: {
          _id: 0,
          id: 1,
          name: 1,
          email: 1,
          image: 1,
          role: 1,
          plan: 1,
          phone: 1,
          bio: 1,
          createdAt: 1,
        },
      }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User profile not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Profile retrieved successfully.",
      user,
    });
  } catch (error) {
    console.error("Get profile error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve profile.",
    });
  }
};

// Update logged-in user's profile
export const updateMyProfile = async (req, res) => {
  try {
    const { users } = getCollections();

    const { name, image, phone, bio } = req.body;

    if (
      req.body.role !== undefined ||
      req.body.plan !== undefined ||
      req.body.email !== undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Role, plan and email cannot be changed through profile update.",
      });
    }

    const allowedFields = {};

    if (typeof name === "string") {
      const trimmedName = name.trim();

      if (!trimmedName || trimmedName.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Name must be between 1 and 100 characters.",
        });
      }

      allowedFields.name = trimmedName;
    }

    if (typeof image === "string") {
      const trimmedImage = image.trim();

      if (trimmedImage.length > 2048) {
        return res.status(400).json({
          success: false,
          message: "Image URL is too long.",
        });
      }

      try {
        const imageUrl = new URL(trimmedImage);

        if (imageUrl.protocol !== "https:") {
          throw new Error("Invalid image URL");
        }

        allowedFields.image = trimmedImage;
      } catch {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid HTTPS image URL.",
        });
      }
    }

    if (typeof phone === "string") {
      const trimmedPhone = phone.trim();

      if (trimmedPhone.length > 20) {
        return res.status(400).json({
          success: false,
          message: "Phone number cannot exceed 20 characters.",
        });
      }

      allowedFields.phone = trimmedPhone;
    }

    if (typeof bio === "string") {
      const trimmedBio = bio.trim();

      if (trimmedBio.length > 500) {
        return res.status(400).json({
          success: false,
          message: "Bio cannot exceed 500 characters.",
        });
      }

      allowedFields.bio = trimmedBio;
    }

    if (Object.keys(allowedFields).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid profile fields provided.",
      });
    }

    allowedFields.updatedAt = new Date();

    const result = await users.updateOne(
      { email: req.user.email },
      { $set: allowedFields }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const updatedUser = await users.findOne(
      { email: req.user.email },
      {
        projection: {
          _id: 0,
          id: 1,
          name: 1,
          email: 1,
          image: 1,
          role: 1,
          plan: 1,
          phone: 1,
          bio: 1,
          createdAt: 1,
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update profile.",
    });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const { users } = getCollections();

    const allUsers = await users
      .find(
        {},
        {
          projection: {
            _id: 0,
            id: 1,
            name: 1,
            email: 1,
            image: 1,
            role: 1,
            plan: 1,
            phone: 1,
            createdAt: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json({
      success: true,
      message: "All users retrieved successfully.",
      totalUsers: allUsers.length,
      users: allUsers,
    });
  } catch (error) {
    console.error("Get all users error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve users.",
    });
  }
};

// Admin: Get dashboard statistics
export const getAdminStats = async (req, res) => {
  try {
    const {
      users,
      tuitions,
      applications,
      payments,
    } = getCollections();

    const [
      totalUsers,
      totalStudents,
      totalTutors,
      totalTuitions,
      pendingTuitions,
      approvedTuitions,
      totalApplications,
      totalPayments,
    ] = await Promise.all([
      users.countDocuments(),
      users.countDocuments({ role: "student" }),
      users.countDocuments({ role: "tutor" }),
      tuitions.countDocuments(),
      tuitions.countDocuments({ approvalStatus: "pending" }),
      tuitions.countDocuments({ approvalStatus: "approved" }),
      applications.countDocuments(),
      payments.countDocuments({ paymentStatus: "paid" }),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalStudents,
        totalTutors,
        totalTuitions,
        pendingTuitions,
        approvedTuitions,
        totalApplications,
        totalPayments,
      },
    });
  } catch (error) {
    console.error("Get admin stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve dashboard statistics.",
    });
  }
};
