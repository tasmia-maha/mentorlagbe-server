
import { ObjectId } from "mongodb";
import { getCollections } from "../config/collections.js";

// Escape special regex characters in search input
const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Create a new tuition
export const createTuition = async (req, res) => {
  try {
    const {
      title,
      subject,
      classLevel,
      mode,
      location,
      monthlyFee,
      daysPerWeek,
      bannerImage,
      description,
    } = req.body;

    // Validate required text fields
    const requiredFields = [
      title,
      subject,
      classLevel,
      description,
    ];

    if (
      !requiredFields.every(
        (field) =>
          typeof field === "string" && field.trim().length > 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields.",
      });
    }

    // Validate text length
    if (
      title.trim().length > 150 ||
      subject.trim().length > 100 ||
      classLevel.trim().length > 100 ||
      description.trim().length > 5000
    ) {
      return res.status(400).json({
        success: false,
        message: "One or more fields exceed the allowed length.",
      });
    }

    // Validate optional fields
    if (
      (location !== undefined && typeof location !== "string") ||
      (bannerImage !== undefined && typeof bannerImage !== "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid location or banner image.",
      });
    }

    if (
      (location?.length || 0) > 200 ||
      (bannerImage?.length || 0) > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Location or banner image is too long.",
      });
    }

    // Validate tuition mode
    if (!["Online", "Offline"].includes(mode)) {
      return res.status(400).json({
        success: false,
        message: "Mode must be Online or Offline.",
      });
    }

    // Validate fee and days
    const fee = Number(monthlyFee);
    const days = Number(daysPerWeek);

    if (
      monthlyFee === undefined ||
      monthlyFee === null ||
      monthlyFee === "" ||
      !Number.isFinite(fee) ||
      fee <= 0 ||
      !Number.isInteger(days) ||
      days < 1 ||
      days > 7
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid monthly fee or days per week.",
      });
    }

    const { users, tuitions } = getCollections();

    // Find logged-in tutor
    const tutor = await users.findOne({
      email: req.user.email,
      role: "tutor",
    });

    if (!tutor) {
      return res.status(404).json({
        success: false,
        message: "Tutor profile not found.",
      });
    }

    // Check Free plan tuition limit
    if (tutor.plan === "free") {
      const tuitionCount = await tuitions.countDocuments({
        tutorEmail: tutor.email,
        approvalStatus: { $in: ["pending", "approved"] },
      });

      if (tuitionCount >= 2) {
        return res.status(403).json({
          success: false,
          message: "Free plan allows only 2 tuition posts. Upgrade to Pro.",
        });
      }
    }

    const newTuition = {
      title: title.trim(),
      subject: subject.trim(),
      classLevel: classLevel.trim(),
      mode,
      location: location?.trim() || "",
      monthlyFee: fee,
      daysPerWeek: days,
      bannerImage: bannerImage?.trim() || "",
      description: description.trim(),
      tutorName: tutor.name,
      tutorEmail: tutor.email,
      approvalStatus: "pending",
      isActive: true,
      createdAt: new Date(),
    };

    const result = await tuitions.insertOne(newTuition);

    return res.status(201).json({
      success: true,
      message: "Tuition posted successfully. Waiting for admin approval.",
      tuitionId: result.insertedId,
      tuition: newTuition,
    });
  } catch (error) {
    console.error("Create tuition error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create tuition.",
    });
  }
};


// Get all approved and active tuitions
export const getAllTuitions = async (req, res) => {
  try {
    const { tuitions } = getCollections();

    const {
      search,
      subject,
      classLevel,
      mode,
    } = req.query;

    // Validate query parameters
    if (
      (search !== undefined && typeof search !== "string") ||
      (subject !== undefined && typeof subject !== "string") ||
      (classLevel !== undefined && typeof classLevel !== "string") ||
      (mode !== undefined && typeof mode !== "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid search or filter parameters.",
      });
    }

    if (
      (search?.length || 0) > 100 ||
      (subject?.length || 0) > 100 ||
      (classLevel?.length || 0) > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Search parameters are too long.",
      });
    }

    // Only show approved and active tuitions
    const filter = {
      approvalStatus: "approved",
      isActive: true,
    };

    // Search by title, subject, or description
    if (search?.trim()) {
      const safeSearch = escapeRegex(search.trim());

      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { subject: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
      ];
    }

    // Filter by subject
    if (subject?.trim()) {
      filter.subject = {
        $regex: escapeRegex(subject.trim()),
        $options: "i",
      };
    }

    // Filter by class level
    if (classLevel?.trim()) {
      filter.classLevel = {
        $regex: escapeRegex(classLevel.trim()),
        $options: "i",
      };
    }

    // Filter by mode
    if (mode) {
      if (!["Online", "Offline"].includes(mode)) {
        return res.status(400).json({
          success: false,
          message: "Mode must be Online or Offline.",
        });
      }

      filter.mode = mode;
    }

    const tuitionList = await tuitions
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      totalTuitions: tuitionList.length,
      tuitions: tuitionList,
    });
  } catch (error) {
    console.error("Get all tuitions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve tuitions.",
    });
  }
};


// Get a single approved tuition by ID
export const getTuitionById = async (req, res) => {
  try {
    const { tuitions } = getCollections();
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid tuition ID.",
      });
    }

    const tuition = await tuitions.findOne({
      _id: new ObjectId(id),
      approvalStatus: "approved",
      isActive: true,
    });

    if (!tuition) {
      return res.status(404).json({
        success: false,
        message: "Tuition not found.",
      });
    }

    return res.status(200).json({
      success: true,
      tuition,
    });
  } catch (error) {
    console.error("Get tuition details error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve tuition details.",
    });
  }
};


// Admin: Approve or reject a tuition
export const updateTuitionApproval = async (req, res) => {
  try {
    const { tuitions } = getCollections();

    const { id } = req.params;
    const { approvalStatus } = req.body;

    // Validate tuition ID
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid tuition ID.",
      });
    }

    // Validate approval status
    if (!["approved", "rejected"].includes(approvalStatus)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved or rejected.",
      });
    }

    // Update tuition approval
    const result = await tuitions.updateOne(
      { _id: new ObjectId(id),
        approvalStatus: "pending"
       },
      {
        $set: {
          approvalStatus,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Tuition not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Tuition ${approvalStatus} successfully.`,
      tuitionId: id,
      approvalStatus,
    });
  } catch (error) {
    console.error("Update tuition approval error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update tuition approval.",
    });
  }
};


// Tutor: Get my own tuitions
export const getMyTuitions = async (req, res) => {
  try {
    const { tuitions } = getCollections();

    const myTuitions = await tuitions
      .find({
        tutorEmail: req.user.email,
      })
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      totalTuitions: myTuitions.length,
      tuitions: myTuitions,
    });
  } catch (error) {
    console.error("Get my tuitions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve your tuitions.",
    });
  }
};


// Admin: Get pending tuitions
export const getPendingTuitions = async (req, res) => {
  try {
    const { tuitions } = getCollections();

    const pendingTuitions = await tuitions
      .find({
        approvalStatus: "pending",
      })
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      totalTuitions: pendingTuitions.length,
      tuitions: pendingTuitions,
    });
  } catch (error) {
    console.error("Get pending tuitions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve pending tuitions.",
    });
  }
};
