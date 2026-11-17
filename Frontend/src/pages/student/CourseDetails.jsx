
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import StudentLayout from "../../layouts/StudentLayout";
import { getCourseById } from "../../services/courseService";
import { requestEnrollment } from "../../services/enrollmentService";

import { showSuccess, showError } from "../../utils/toast";

function CourseDetails() {
  const { id } = useParams();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(false);

  // ================= FETCH COURSE =================

  useEffect(() => {
    const fetchCourse = async () => {
      try {
        const data = await getCourseById(id);
        setCourse(data);
      } catch (error) {
        console.error("Failed to fetch course:", error);

        showError(
          error.response?.data?.message ||
            "Failed to load course"
        );
      }
    };

    fetchCourse();
  }, [id]);

  // ================= ENROLLMENT =================

  const handleEnrollment = async () => {
    try {
      setLoading(true);

      const response = await requestEnrollment(course._id);

      showSuccess(
        response.message ||
          "Enrollment request submitted successfully. Waiting for admin approval."
      );

      const updatedCourse = await getCourseById(id);
      setCourse(updatedCourse);

    } catch (error) {
      console.error("Enrollment request failed:", error);

      showError(
        error.response?.data?.message ||
          "Unable to submit enrollment request"
      );
    } finally {
      setLoading(false);
    }
  };

  // ================= LOADING =================

  if (!course) {
    return (
      <StudentLayout>
        <h2>Loading...</h2>
      </StudentLayout>
    );
  }

  // ================= UI =================

  return (
    <StudentLayout>
      <div className="bg-white rounded-xl shadow p-6">

        <img
          src={
            course.thumbnail ||
            "https://placehold.co/1000x400"
          }
          alt={course.title}
          className="w-full h-80 object-cover rounded-lg mb-6"
        />

        <h1 className="text-4xl font-bold mb-4">
          {course.title}
        </h1>

        <p className="text-gray-600 mb-4">
          {course.description}
        </p>

        <p className="mb-2">
          <strong>Category:</strong>{" "}
          {course.category}
        </p>

        <p className="mb-6 text-green-600 font-bold text-2xl">
          ₹{course.price}
        </p>

        
{/* ================= ENROLLMENT BUTTON ================= */}

<button
  onClick={
    course.enrollmentStatus === "approved"
      ? undefined
      : course.enrollmentStatus === "pending"
        ? undefined
        : handleEnrollment
  }
  disabled={
    loading ||
    course.enrollmentStatus === "pending" ||
    course.enrollmentStatus === "approved"
  }
  className={`
    px-6 py-3 rounded-lg font-medium transition text-white
    ${
      course.enrollmentStatus === "approved"
        ? "bg-green-600 cursor-not-allowed"
        : course.enrollmentStatus === "pending"
          ? "bg-yellow-500 cursor-not-allowed"
          : loading
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-blue-600 hover:bg-blue-700"
    }
  `}
>
  {loading
    ? "Submitting..."
    : course.enrollmentStatus === "approved"
      ? "Already Enrolled"
      : course.enrollmentStatus === "pending"
        ? "Waiting for Approval"
        : course.enrollmentStatus === "rejected"
          ? "Request Enrollment Again"
          : "Enroll Now"}
</button>


      </div>
    </StudentLayout>
  );
}

export default CourseDetails;
