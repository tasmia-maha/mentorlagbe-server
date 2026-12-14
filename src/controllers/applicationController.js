
import { ObjectId } from "mongodb";
import { getCollections } from "../config/collections.js";

// Student: Apply for a tuition
export const createApplication = async (req, res) => {
  try {
    const {
      tuitionId,
      studentPhone,
      preferredSchedule,
      studentNote,
    } = req.body;

    // Validate required fields
    if (
      typeof tuitionId !== "string" ||
      typeof studentPhone !== "string" ||
      typeof preferredSchedule !== "string" ||
      !studentPhone.trim() ||
      !preferredSchedule.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields.",
      });
    }

    if (
      studentNote !== undefined &&
      typeof studentNote !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid student note.",
      });
    }

    // Validate input lengths
    if (
      studentPhone.trim().length > 20 ||
      preferredSchedule.trim().length > 200 ||
      (studentNote && studentNote.trim().length > 1000)
  ) {
    return res.status(400).json({
      success: false,
      message: "One or more fields exceed the allowed length.",
    });
  }
    // Validate tuition ID
    if (!/^[0-9a-fA-F]{24}$/.test(tuitionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid tuition ID.",
      });
    }

    const { users, tuitions, applications } = getCollections();

    // Find student profile
    const student = await users.findOne({
      email: req.user.email,
      role: "student",
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found.",
      });
    }

    const tuitionObjectId = new ObjectId(tuitionId);

    // Find approved and active tuition
    const tuition = await tuitions.findOne({
      _id: tuitionObjectId,
      approvalStatus: "approved",
      isActive: true,
    });

    if (!tuition) {
      return res.status(404).json({
        success: false,
        message: "Tuition not found or not available.",
      });
    }

    // Check duplicate application
    const existingApplication = await applications.findOne({
      tuitionId: tuitionObjectId,
      studentEmail: student.email,
    });

    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: "You have already applied for this tuition.",
      });
    }

    // Create application document
    const newApplication = {
      tuitionId: tuitionObjectId,
      tuitionTitle: tuition.title,
      subject: tuition.subject,
      monthlyFee: tuition.monthlyFee,
      tutorEmail: tuition.tutorEmail,
      studentName: student.name,
      studentEmail: student.email,
      studentPhone: studentPhone.trim(),
      preferredSchedule: preferredSchedule.trim(),
      studentNote: studentNote?.trim() || "",
      status: "pending",
      appliedAt: new Date(),
    };

    const result = await applications.insertOne(newApplication);

    return res.status(201).json({
      success: true,
      message: "Application submitted successfully.",
      applicationId: result.insertedId,
      application: newApplication,
    });
  } catch (error) {
    // Handle duplicate application race condition
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already applied for this tuition.",
      });
    }

    console.error("Create application error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit application.",
    });
  }
};


// Student: Get my applications
export const getMyApplications = async (req, res) => {
  try {
    const { applications } = getCollections();

    const myApplications = await applications
      .find({
        studentEmail: req.user.email,
      })
      .sort({ appliedAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      totalApplications: myApplications.length,
      applications: myApplications,
    });
  } catch (error) {
    console.error("Get my applications error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve your applications.",
    });
  }
};


// Tutor: Get applicants for my tuitions
export const getTutorApplicants = async (req, res) => {
  try {
    const { applications } = getCollections();

    const myApplicants = await applications
      .find({
        tutorEmail: req.user.email,
      })
      .sort({ appliedAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      totalApplicants: myApplicants.length,
      applicants: myApplicants,
    });
  } catch (error) {
    console.error("Get tutor applicants error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve applicants.",
    });
  }
};


// Tutor: Accept or reject an application
export const updateApplicationStatus = async (req, res) => {
  try {
    const { applications } = getCollections();

    const { id } = req.params;
    const { status } = req.body;

    // Validate application ID
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
    }

    // Validate status
    if (!["accepted", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be accepted or rejected.",
      });
    }

    const applicationId = new ObjectId(id);

    // Update only if the application is still pending
    const result = await applications.updateOne(
      {
        _id: applicationId,
        tutorEmail: req.user.email,
        status: "pending",
      },
      {
        $set: {
          status,
          updatedAt: new Date(),
        },
      }
    );

    if (result.modifiedCount === 0) {
      const application = await applications.findOne({
        _id: applicationId,
        tutorEmail: req.user.email,
      });

      if (!application) {
        return res.status(404).json({
          success: false,
          message: "Application not found.",
        });
      }

      return res.status(409).json({
        success: false,
        message: "This application has already been processed.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Application ${status} successfully.`,
      applicationId: id,
      status,
    });
  } catch (error) {
    console.error("Update application status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update application status.",
    });
  }
};
