import { useEffect, useState } from "react";
import { getCourseStudents } from "../../services/enrollmentService";
import LoadingSpinner from "../common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";

function StudentsTab({ courseId }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchStudents();
  }, [courseId]);

  const fetchStudents = async () => {
    try {
      const data = await getCourseStudents(courseId);
      setStudents(data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (students.length === 0) {
    return (
      <EmptyState
        icon="👥"
        title="No Students Enrolled"
        description="Students will appear here once they enroll."
      />
    );
  }

  return (
    <div className="space-y-4">
      {students.map((item) => {
        const progress = Math.min(100, Math.max(0, Number(item.progress) || 0));

        const details = item.progressDetails || {};

        return (
          <div
            key={item.student._id}
            className="rounded-xl p-5 shadow-sm bg-amber-200"
          >
            <h3 className="text-lg font-semibold">{item.student.name}</h3>

            <p>{item.student.email}</p>

            <p>{item.student.phone || "No phone"}</p>

            <p>
              Joined:{" "}
              {item.approvedAt
                ? new Date(item.approvedAt).toLocaleDateString("en-IN")
                : "Not available"}
            </p>

            {/* Overall Progress */}
            <div className="mt-4">
              <div className="flex justify-between mb-1">
                <span className="font-semibold">Overall Progress</span>

                <span className="font-bold">{Math.round(progress)}%</span>
              </div>

              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-amber-600 h-3 rounded-full transition-all duration-300"
                  style={{
                    width: `${progress}%`,
                  }}
                />
              </div>
            </div>

            {/* Progress Breakdown */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Lessons */}
              <div className="bg-white/70 rounded-lg p-3">
                <p className="text-sm text-gray-600">Video Lessons</p>

                <p className="text-lg font-bold text-gray-800">
                  {details.completedLessons || 0}/{details.totalLessons || 0}
                </p>

                <p className="text-xs text-gray-500">Completed</p>
              </div>

              {/* Quizzes */}
              <div className="bg-white/70 rounded-lg p-3">
                <p className="text-sm text-gray-600">Quizzes</p>

                <p className="text-lg font-bold text-gray-800">
                  {details.completedQuizzes || 0}/{details.totalQuizzes || 0}
                </p>

                <p className="text-xs text-gray-500">Attempted</p>
              </div>

              {/* Assignments */}
              <div className="bg-white/70 rounded-lg p-3">
                <p className="text-sm text-gray-600">Assignments</p>

                <p className="text-lg font-bold text-gray-800">
                  {details.completedAssignments || 0}/
                  {details.totalAssignments || 0}
                </p>

                <p className="text-xs text-gray-500">Submitted</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default StudentsTab;
