
function QuizResultsModal({ isOpen, onClose, loading, data }) {
  if (!isOpen) return null;

  const quiz = data?.quiz;
  const summary = data?.summary;
  const students = data?.students || [];

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleString();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-xl shadow-xl">

        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b">
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              Quiz Results
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              {quiz?.title || "Loading quiz results..."}
            </p>
          </div>

          <button
            onClick={onClose}
            className="text-gray-500 hover:text-red-600 text-2xl"
            aria-label="Close results"
          >
            &times;
          </button>
        </div>

        <div className="p-5">

          {loading ? (
            <div className="py-12 text-center text-gray-500">
              Loading quiz results...
            </div>
          ) : !data ? (
            <div className="py-12 text-center text-gray-500">
              Unable to load quiz results.
            </div>
          ) : (
            <>
              {/* Quiz Information */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-800">
                  {quiz.title}
                </h3>

                <p className="text-sm text-gray-500 mt-1">
                  {quiz.totalQuestions} Questions · {quiz.totalMarks} Total Marks
                </p>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">

                <div className="bg-amber-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600">
                    Total Students
                  </p>
                  <h3 className="text-2xl font-bold text-amber-700 mt-1">
                    {summary.totalStudents}
                  </h3>
                </div>

                <div className="bg-green-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600">
                    Attempted
                  </p>
                  <h3 className="text-2xl font-bold text-green-700 mt-1">
                    {summary.attemptedCount}
                  </h3>
                </div>

                <div className="bg-red-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600">
                    Not Attempted
                  </p>
                  <h3 className="text-2xl font-bold text-red-700 mt-1">
                    {summary.notAttemptedCount}
                  </h3>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600">
                    Average Percentage
                  </p>
                  <h3 className="text-2xl font-bold text-blue-700 mt-1">
                    {summary.averagePercentage}%
                  </h3>
                </div>

              </div>

              {/* Average Score */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <p className="text-sm text-gray-600">
                  Average Score
                </p>

                <p className="text-xl font-bold text-gray-800 mt-1">
                  {summary.averageScore} / {quiz.totalMarks}
                </p>
              </div>

              {/* Student Results */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  Student-wise Results
                </h3>

                {students.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
                    No approved students found for this course.
                  </div>
                ) : (
                  <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm text-left">

                      <thead className="bg-gray-100 text-gray-700">
                        <tr>
                          <th className="p-3">#</th>
                          <th className="p-3">Student</th>
                          <th className="p-3">Email</th>
                          <th className="p-3">Score</th>
                          <th className="p-3">Percentage</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Completed At</th>
                        </tr>
                      </thead>

                      <tbody>
                        {students.map((student, index) => (
                          <tr
                            key={student.studentId}
                            className="border-t hover:bg-gray-50"
                          >
                            <td className="p-3">
                              {index + 1}
                            </td>

                            <td className="p-3 font-medium text-gray-800">
                              {student.studentName || "Unknown"}
                            </td>

                            <td className="p-3 text-gray-600">
                              {student.email || "—"}
                            </td>

                            <td className="p-3 font-semibold">
                              {student.attempted
                                ? `${student.score} / ${student.totalMarks}`
                                : "—"}
                            </td>

                            <td className="p-3">
                              {student.attempted
                                ? `${student.percentage}%`
                                : "—"}
                            </td>

                            <td className="p-3">
                              <span
                                className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                  student.status === "PASS"
                                    ? "bg-green-100 text-green-700"
                                    : student.status === "FAIL"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-gray-100 text-gray-600"
                                }`}
                              >
                                {student.status}
                              </span>
                            </td>

                            <td className="p-3 text-gray-600 whitespace-nowrap">
                              {formatDate(student.completedAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>

                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end p-5 border-t">
          <button
            onClick={onClose}
            className="bg-gray-700 hover:bg-gray-800 text-white px-5 py-2 rounded-lg"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}

export default QuizResultsModal;
