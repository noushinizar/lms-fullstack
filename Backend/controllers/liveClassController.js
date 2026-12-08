
import mongoose from "mongoose";

import LiveClass from "../models/LiveClass.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";

// =====================================================
// VALIDATE SELECTED STUDENTS
// Students must have approved enrollment in the course
// =====================================================
const validateSelectedStudents = async (studentIds, courseId) => {
  if (!Array.isArray(studentIds)) {
    return {
      valid: false,
      message: "Student selection must be an array.",
    };
  }

  const uniqueStudentIds = [...new Set(studentIds.map(String))];

  // Validate MongoDB ObjectIds
  const invalidIds = uniqueStudentIds.filter(
    (id) => !mongoose.Types.ObjectId.isValid(id)
  );

  if (invalidIds.length > 0) {
    return {
      valid: false,
      message: "One or more student IDs are invalid.",
    };
  }

  // Empty selection means all approved enrolled students
  if (uniqueStudentIds.length === 0) {
    return {
      valid: true,
      studentIds: [],
    };
  }

  // Check approved enrollments for the selected course
  const approvedEnrollments = await Enrollment.find({
    courseId,
    studentId: { $in: uniqueStudentIds },
    status: "approved",
  }).select("studentId");

  const approvedStudentIds = approvedEnrollments.map(
    (enrollment) => enrollment.studentId.toString()
  );

  const unapprovedStudents = uniqueStudentIds.filter(
    (id) => !approvedStudentIds.includes(id)
  );

  if (unapprovedStudents.length > 0) {
    return {
      valid: false,
      message:
        "All selected students must have approved enrollment in this course.",
    };
  }

  return {
    valid: true,
    studentIds: uniqueStudentIds,
  };
};


// =====================================================
// CREATE LIVE CLASS
// Mentor can create only for their own course
// =====================================================
export const createLiveClass = async (req, res) => {
  try {
    const {
      courseId,
      title,
      description,
      meetingLink,
      scheduledAt,
      studentIds = [],
    } = req.body;

    // Check required fields
    if (!courseId || !title || !meetingLink || !scheduledAt) {
      return res.status(400).json({
        message:
          "Course, title, meeting link and scheduled date are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        message: "Invalid course ID.",
      });
    }

    // Check course exists
    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        message: "Course not found.",
      });
    }

    // Mentor can create classes only for their own course
    if (
      req.user.role === "mentor" &&
      course.mentor.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message:
          "You can create live classes only for your own courses.",
      });
    }

    // Validate selected students
    const studentValidation = await validateSelectedStudents(
      studentIds,
      courseId
    );

    if (!studentValidation.valid) {
      return res.status(400).json({
        message: studentValidation.message,
      });
    }

    const liveClass = await LiveClass.create({
      courseId,
      title,
      description,
      meetingLink,
      scheduledAt,
      studentIds: studentValidation.studentIds,
      createdBy: req.user._id,
    });

    res.status(201).json({
      message: "Live class created successfully.",
      liveClass,
    });

  } catch (error) {
    console.error("Create Live Class Error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};


// =====================================================
// GET MENTOR LIVE CLASSES
// =====================================================
export const getMyLiveClasses = async (req, res) => {
  try {
    const liveClasses = await LiveClass.find({
      createdBy: req.user._id,
    })
      .populate("courseId", "title")
      .populate("studentIds", "name email")
      .sort({ scheduledAt: 1 });

    res.json(liveClasses);

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};


// =====================================================
// GET ALL LIVE CLASSES - ADMIN
// =====================================================
export const getAllLiveClasses = async (req, res) => {
  try {
    const now = new Date();

    // Automatically mark past scheduled classes as completed
    await LiveClass.updateMany(
      {
        scheduledAt: { $lte: now },
        status: "scheduled",
      },
      {
        $set: { status: "completed" },
      }
    );

    const liveClasses = await LiveClass.find()
      .populate("courseId", "title")
      .populate("createdBy", "name email")
      .populate("studentIds", "name email")
      .sort({ scheduledAt: 1 });

    res.json(liveClasses);

  } catch (error) {
    console.error("Get All Live Classes Error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};


// =====================================================
// GET STUDENT LIVE CLASSES
// Only approved enrollments and assigned students
// =====================================================
export const getStudentLiveClasses = async (req, res) => {
  try {
    // Find student's approved enrollments
    const enrollments = await Enrollment.find({
      studentId: req.user._id,
      status: "approved",
    });

    const courseIds = enrollments.map(
      (enrollment) => enrollment.courseId
    );

    // No approved courses
    if (courseIds.length === 0) {
      return res.json([]);
    }

    // Get classes from approved courses
    // Empty studentIds means course-wide class
    // Otherwise, the student must be specifically assigned
    const liveClasses = await LiveClass.find({
      courseId: { $in: courseIds },
      $or: [
        { studentIds: { $size: 0 } },
        { studentIds: req.user._id },
        { studentIds: { $exists: false } },
      ],
    })
      .populate("courseId", "title")
      .populate("createdBy", "name")
      .sort({ scheduledAt: 1 });

    res.json(liveClasses);

  } catch (error) {
    console.error("Get Student Live Classes Error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};


// =====================================================
// UPDATE LIVE CLASS
// Mentor can update only their own live classes
// =====================================================
export const updateLiveClass = async (req, res) => {
  try {
    const liveClass = await LiveClass.findById(
      req.params.id
    );

    if (!liveClass) {
      return res.status(404).json({
        message: "Live class not found.",
      });
    }

    // Mentor ownership check
    if (
      req.user.role === "mentor" &&
      liveClass.createdBy.toString() !==
        req.user._id.toString()
    ) {
      return res.status(403).json({
        message:
          "You can update only your own live classes.",
      });
    }

    // Update selected students if provided
    if (req.body.studentIds !== undefined) {
      const studentValidation = await validateSelectedStudents(
        req.body.studentIds,
        liveClass.courseId
      );

      if (!studentValidation.valid) {
        return res.status(400).json({
          message: studentValidation.message,
        });
      }

      liveClass.studentIds = studentValidation.studentIds;
    }

    liveClass.title =
      req.body.title ?? liveClass.title;

    liveClass.description =
      req.body.description ?? liveClass.description;

    liveClass.meetingLink =
      req.body.meetingLink ?? liveClass.meetingLink;

    liveClass.scheduledAt =
      req.body.scheduledAt ?? liveClass.scheduledAt;

    liveClass.status =
      req.body.status ?? liveClass.status;

    await liveClass.save();

    res.json({
      message: "Live class updated successfully.",
      liveClass,
    });

  } catch (error) {
    console.error("Update Live Class Error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};


// =====================================================
// DELETE / CANCEL LIVE CLASS
// =====================================================
export const deleteLiveClass = async (req, res) => {
  try {
    const liveClass = await LiveClass.findById(
      req.params.id
    );

    if (!liveClass) {
      return res.status(404).json({
        message: "Live class not found.",
      });
    }

    // Mentor ownership check
    if (
      req.user.role === "mentor" &&
      liveClass.createdBy.toString() !==
        req.user._id.toString()
    ) {
      return res.status(403).json({
        message:
          "You can delete only your own live classes.",
      });
    }

    await liveClass.deleteOne();

    res.json({
      message: "Live class deleted successfully.",
    });

  } catch (error) {
    console.error("Delete Live Class Error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

export const getEnrolledStudentsForCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        message: "Invalid course ID.",
      });
    }

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        message: "Course not found.",
      });
    }

    // Mentor can view students only in their own course
    if (
      req.user.role === "mentor" &&
      course.mentor.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "You can only view students in your own courses.",
      });
    }

    const enrollments = await Enrollment.find({
      courseId,
      status: "approved",
    }).populate("studentId", "name email");

    const students = enrollments
      .filter((enrollment) => enrollment.studentId)
      .map((enrollment) => enrollment.studentId);

    // Remove duplicate students if any
    const uniqueStudents = [
      ...new Map(
        students.map((student) => [
          student._id.toString(),
          student,
        ])
      ).values(),
    ];

    res.json(uniqueStudents);

  } catch (error) {
    console.error("Get Enrolled Students Error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
