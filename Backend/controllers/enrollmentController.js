import Enrollment from "../models/Enrollment.js";
import Course from "../models/Course.js";
import Lesson from "../models/Lesson.js";
import Progress from "../models/Progress.js";
import mongoose from "mongoose";
import Quiz from "../models/Quiz.js";
import Assignment from "../models/Assignment.js";
import AssignmentSubmission from "../models/AssignmentSubmission.js";
import QuizResult from "../models/QuizResult.js";
// =====================================================
// Student - Request Enrollment
// @route POST /api/enrollment
// =====================================================
export const enrollCourse = async (req, res) => {
  try {
    const studentId = req.user._id;
    const { courseId } = req.body;

   if (!courseId) {
  return res.status(400).json({
    success: false,
    message: "Course ID is required.",
  });
}

// Validate course ID before querying MongoDB
if (!mongoose.isValidObjectId(courseId)) {
  return res.status(400).json({
    success: false,
    message: "Invalid course ID.",
  });
}

// Check course exists
const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found.",
      });
    }

    // Check existing enrollment
    const existingEnrollment = await Enrollment.findOne({
      studentId,
      courseId,
    });

    // =================================================
    // No previous enrollment
    // =================================================
    if (!existingEnrollment) {
      const enrollment = await Enrollment.create({
        studentId,
        courseId,
        status: "pending",
        requestedAt: new Date(),
      });

      return res.status(201).json({
        success: true,
        message:
          "Enrollment request submitted successfully. Waiting for admin approval.",
        enrollment,
      });
    }

    // =================================================
    // Already pending
    // =================================================
    if (existingEnrollment.status === "pending") {
      return res.status(400).json({
        success: false,
        message: "Your enrollment request is already pending.",
      });
    }

    // =================================================
    // Already approved
    // =================================================
    if (existingEnrollment.status === "approved") {
      return res.status(400).json({
        success: false,
        message: "You are already enrolled in this course.",
      });
    }

    // =================================================
    // Rejected OR Revoked
    // Allow student to request again
    // =================================================
    if (
      existingEnrollment.status === "rejected" ||
      existingEnrollment.status === "revoked"
    ) {
      existingEnrollment.status = "pending";
      existingEnrollment.requestedAt = new Date();

      // Clear previous approval information
      existingEnrollment.approvedAt = undefined;
      existingEnrollment.approvedBy = undefined;

      // Clear previous rejection information
      existingEnrollment.rejectedAt = undefined;
      existingEnrollment.rejectedBy = undefined;

      // Clear previous revoke information
      existingEnrollment.revokedAt = undefined;
      existingEnrollment.revokedBy = undefined;

      await existingEnrollment.save();

      return res.status(200).json({
        success: true,
        message:
          "Enrollment request resubmitted successfully. Waiting for admin approval.",
        enrollment: existingEnrollment,
      });
    }

    // =================================================
    // Fallback
    // =================================================
    return res.status(400).json({
      success: false,
      message: "Unable to submit enrollment request.",
    });
  } catch (error) {
    // Handle duplicate enrollment requests
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "You have already submitted an enrollment request for this course.",
      });
    }

    console.error("Enroll course error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit enrollment request. Please try again.",
    });
  }
};

// =====================================================
// Student - Get Approved Courses
// @route GET /api/enrollment/mycourses
// =====================================================
export const getMyCourses = async (req, res) => {
  try {
    const courses = await Enrollment.find({
      studentId: req.user._id,
      status: "approved",
    }).populate("courseId");

    res.status(200).json(courses);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================================
// Student - Get Enrollment Requests
// @route GET /api/enrollment/myrequests
// =====================================================
export const getMyEnrollmentRequests = async (req, res) => {
  try {
    const requests = await Enrollment.find({
      studentId: req.user._id,
    })
      .populate("courseId")
      .sort({ createdAt: -1 });

    res.status(200).json(requests);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================================
// Mentor - Get Students of Course
// @route GET /api/enrollment/course/:courseId/students
// =====================================================


export const getCourseStudents = async (req, res) => {
  try {
    const { courseId } = req.params;

    // Validate course ID
    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID.",
      });
    }

    // Check whether course exists
    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found.",
      });
    }

    // Mentors can only view students in their own courses.
    // Admins can view students in any course.
    if (
      req.user.role === "mentor" &&
      String(course.mentor) !== String(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view students for this course.",
      });
    }

    // Get only approved students
    const enrollments = await Enrollment.find({
      courseId,
      status: "approved",
    })
      .populate("studentId", "name email phone")
      .sort({ createdAt: -1 });

    const validEnrollments = enrollments.filter(
      (enrollment) => enrollment.studentId
    );

    const studentIds = validEnrollments.map(
      (enrollment) => enrollment.studentId._id
    );

    // Get all course activities
    const [
      lessons,
      quizzes,
      assignments,
    ] = await Promise.all([
      Lesson.find({ courseId }).select("_id"),

      Quiz.find({
        courseId,
        isPublished: true,
      }).select("_id"),

      Assignment.find({ courseId }).select("_id"),
    ]);

    const lessonIds = lessons.map((lesson) => lesson._id.toString());
    const quizIds = quizzes.map((quiz) => quiz._id);
    const assignmentIds = assignments.map(
      (assignment) => assignment._id
    );

    // Get student progress, quiz attempts and assignment submissions
    const [
      progressRecords,
      quizResults,
      assignmentSubmissions,
    ] = await Promise.all([
      Progress.find({
        courseId,
        studentId: { $in: studentIds },
      }).select("studentId completedLessons"),

      QuizResult.find({
        studentId: { $in: studentIds },
        quizId: { $in: quizIds },
      }).select("studentId quizId"),

      AssignmentSubmission.find({
        studentId: { $in: studentIds },
        assignmentId: { $in: assignmentIds },
      }).select("studentId assignmentId"),
    ]);

    // Calculate progress for each student
    const students = validEnrollments.map((enrollment) => {
      const student = enrollment.studentId;
      const studentId = student._id.toString();

      // Video lesson completion
      const studentProgress = progressRecords.find(
        (record) => record.studentId.toString() === studentId
      );

      const completedLessonSet = new Set(
        (studentProgress?.completedLessons || [])
          .map((id) => id.toString())
          .filter((id) => lessonIds.includes(id))
      );

      const completedLessons = completedLessonSet.size;

      // Quiz completion (unique quizzes attempted)
      const completedQuizSet = new Set(
        quizResults
          .filter(
            (result) => result.studentId.toString() === studentId
          )
          .map((result) => result.quizId.toString())
      );

      const completedQuizzes = completedQuizSet.size;

      // Assignment completion (unique assignments submitted)
      const completedAssignmentSet = new Set(
        assignmentSubmissions
          .filter(
            (submission) =>
              submission.studentId.toString() === studentId
          )
          .map((submission) => submission.assignmentId.toString())
      );

      const completedAssignments = completedAssignmentSet.size;

      // Overall progress
      const totalActivities =
        lessons.length + quizzes.length + assignments.length;

      const completedActivities =
        completedLessons +
        completedQuizzes +
        completedAssignments;

      const percentage =
        totalActivities > 0
          ? Math.round(
              (completedActivities / totalActivities) * 100
            )
          : 0;

      return {
        student,
        status: enrollment.status,
        requestedAt: enrollment.requestedAt,
        approvedAt: enrollment.approvedAt,

        // Overall progress
        progress: percentage,

        // Progress breakdown
        progressDetails: {
          completedLessons,
          totalLessons: lessons.length,

          completedQuizzes,
          totalQuizzes: quizzes.length,

          completedAssignments,
          totalAssignments: assignments.length,

          completedActivities,
          totalActivities,
        },
      };
    });

    return res.status(200).json(students);
  } catch (error) {
    console.error("Get course students error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve course students.",
    });
  }
};
