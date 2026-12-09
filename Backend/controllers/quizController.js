
import Quiz from "../models/Quiz.js";
import Question from "../models/Question.js";
import QuizResult from "../models/QuizResult.js";
import Enrollment from "../models/Enrollment.js";
import Course from "../models/Course.js";
import { updateCourseProgress } from "../services/progress/progressService.js";

// Create Quiz
export const createQuiz = async (req, res) => {
  try {
    console.log("BODY:", req.body);
    console.log("USER:", req.user);

    const quiz = await Quiz.create({
      courseId: req.body.courseId,
      title: req.body.title,
      description: req.body.description,
      duration: req.body.duration,
      dueDate: req.body.dueDate,
    });

    res.status(201).json(quiz);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get all quizzes of a course
export const getQuizzes = async (req, res) => {
  try {
    const quizzes = await Quiz.find({
      courseId: req.params.courseId,
    }).sort({ createdAt: -1 });

    res.json(quizzes);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get single quiz
export const getQuizById = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found",
      });
    }

    // Check course enrollment for students
    if (req.user.role === "student") {
      const enrollment = await Enrollment.findOne({
        studentId: req.user._id,
        courseId: quiz.courseId,
        status: "approved",
      });

      if (!enrollment) {
        return res.status(403).json({
          message: "You are not approved to access this course.",
        });
      }
    }

    res.json(quiz);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Update Quiz
export const updateQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found",
      });
    }

    quiz.title = req.body.title;
    quiz.description = req.body.description;
    quiz.duration = req.body.duration;
    quiz.dueDate = req.body.dueDate;

    await quiz.save();

    res.json({
      message: "Quiz updated successfully.",
      quiz,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Delete Quiz
export const deleteQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found",
      });
    }

    await quiz.deleteOne();

    res.json({
      message: "Quiz deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get Quiz Results (Admin and Assigned Mentor)
export const getQuizResults = async (req, res) => {
  try {
    const { quizId } = req.params;

    // Check whether quiz exists
    const quiz = await Quiz.findById(quizId);

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found.",
      });
    }

    // Get course
    const course = await Course.findById(quiz.courseId);

    if (!course) {
      return res.status(404).json({
        message: "Course not found.",
      });
    }

    // Check mentor ownership
    if (
      req.user.role === "mentor" &&
      course.mentor?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "You are not assigned to this course.",
      });
    }

    // Get all approved students enrolled in this course
    const enrollments = await Enrollment.find({
      courseId: quiz.courseId,
      status: "approved",
    }).populate("studentId", "name email");

    // Remove duplicate students, if any
    const studentMap = new Map();

    enrollments.forEach((enrollment) => {
      const student = enrollment.studentId;

      if (student) {
        studentMap.set(student._id.toString(), student);
      }
    });

    // Get all submitted results for this quiz
    const results = await QuizResult.find({
      quizId,
    });

    // Map results by student ID
    const resultMap = new Map();

    results.forEach((result) => {
      resultMap.set(result.studentId.toString(), result);
    });

    // Calculate total marks from quiz questions
    const questions = await Question.find({ quizId }).select("marks");

    const totalMarks = questions.reduce(
      (sum, question) => sum + (Number(question.marks) || 0),
      0
    );

    // Build student-wise result list
    const studentResults = Array.from(studentMap.values()).map((student) => {
      const result = resultMap.get(student._id.toString());

      if (!result) {
        return {
          studentId: student._id,
          studentName: student.name,
          email: student.email,
          attempted: false,
          score: 0,
          totalMarks,
          percentage: 0,
          status: "NOT ATTEMPTED",
          completedAt: null,
        };
      }

      const percentage =
        totalMarks > 0
          ? Math.round((result.score / totalMarks) * 100)
          : 0;

      return {
        studentId: student._id,
        studentName: student.name,
        email: student.email,
        attempted: true,
        score: result.score,
        totalMarks,
        totalQuestions: result.totalQuestions,
        percentage,
        status: percentage >= 40 ? "PASS" : "FAIL",
        completedAt: result.completedAt,
      };
    });

    // Calculate summary
    const totalStudents = studentResults.length;

    const attemptedStudents = studentResults.filter(
      (student) => student.attempted
    );

    const attemptedCount = attemptedStudents.length;

    const notAttemptedCount = totalStudents - attemptedCount;

    const totalScore = attemptedStudents.reduce(
      (sum, student) => sum + student.score,
      0
    );

    const averageScore =
      attemptedCount > 0
        ? Math.round((totalScore / attemptedCount) * 100) / 100
        : 0;

    const averagePercentage =
      attemptedCount > 0
        ? Math.round(
            attemptedStudents.reduce(
              (sum, student) => sum + student.percentage,
              0
            ) / attemptedCount
          )
        : 0;

    res.json({
      success: true,

      quiz: {
        _id: quiz._id,
        title: quiz.title,
        description: quiz.description,
        totalMarks,
        totalQuestions: questions.length,
      },

      summary: {
        totalStudents,
        attemptedCount,
        notAttemptedCount,
        averageScore,
        averagePercentage,
      },

      students: studentResults,
    });
  } catch (error) {
    console.error("Get Quiz Results Error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// Submit Quiz
export const submitQuiz = async (req, res) => {
  try {
    const { quizId, answers } = req.body;

    // Check quiz exists
    const quiz = await Quiz.findById(quizId);

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found.",
      });
    }

    // Check course enrollment
    const enrollment = await Enrollment.findOne({
      studentId: req.user._id,
      courseId: quiz.courseId,
      status: "approved",
    });

    if (!enrollment) {
      return res.status(403).json({
        message: "You are not approved to access this course.",
      });
    }

    // Check if already submitted
    const alreadySubmitted = await QuizResult.findOne({
      quizId,
      studentId: req.user._id,
    });

    if (alreadySubmitted) {
      return res.status(400).json({
        message: "You have already attempted this quiz.",
      });
    }

    // Get all questions of this quiz
    const questions = await Question.find({ quizId });

    let score = 0;
    let correctAnswers = 0;

    questions.forEach((question) => {
      if (answers[question._id] === question.correctAnswer) {
        score += question.marks;
        correctAnswers++;
      }
    });

    const totalMarks = questions.reduce(
      (sum, question) => sum + question.marks,
      0
    );

    const totalQuestions = questions.length;

    const wrongAnswers = totalQuestions - correctAnswers;

    const percentage =
      totalMarks > 0
        ? Math.round((score / totalMarks) * 100)
        : 0;

    const status = percentage >= 40 ? "PASS" : "FAIL";

    // Save quiz result
    const result = await QuizResult.create({
      quizId,
      studentId: req.user._id,
      score,
      totalQuestions,
    });

    // Update course progress
    await updateCourseProgress(
      req.user._id,
      quiz.courseId
    );

    res.json({
      message: "Quiz submitted successfully.",
      score,
      totalMarks,
      totalQuestions,
      correctAnswers,
      wrongAnswers,
      percentage,
      status,
      result,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Check whether student has attempted quiz
export const hasAttemptedQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found.",
      });
    }

    // Check course enrollment
    const enrollment = await Enrollment.findOne({
      studentId: req.user._id,
      courseId: quiz.courseId,
      status: "approved",
    });

    if (!enrollment) {
      return res.status(403).json({
        message: "You are not approved to access this course.",
      });
    }

    const result = await QuizResult.findOne({
      quizId: req.params.quizId,
      studentId: req.user._id,
    });

    res.json({
      attempted: !!result,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
