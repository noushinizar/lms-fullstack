import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  getQuizzes,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  getQuizResults,
} from "../../services/quizService";

import QuizModal from "./QuizModal";
import QuizForm from "./QuizForm";
import QuizResultsModal from "./QuizResultsModal";

import ConfirmDialog from "../common/ConfirmDialog";
import LoadingSpinner from "../common/LoadingSpinner";
import EmptyState from "../common/EmptyState";

import { showSuccess, showError } from "../../utils/toast";

function QuizTab({ courseId }) {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editingQuiz, setEditingQuiz] = useState(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Quiz Results States
  const [resultsModalOpen, setResultsModalOpen] = useState(false);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsData, setResultsData] = useState(null);

  useEffect(() => {
    fetchQuizzes();
  }, [courseId]);

  const fetchQuizzes = async () => {
    try {
      const data = await getQuizzes(courseId);
      setQuizzes(data);
    } catch (error) {
      showError("Failed to load quizzes.");
    } finally {
      setLoading(false);
    }
  };

  // View Quiz Results
  const handleViewResults = async (quiz) => {
    setResultsModalOpen(true);
    setResultsLoading(true);
    setResultsData(null);

    try {
      const data = await getQuizResults(quiz._id);
      setResultsData(data);
    } catch (error) {
      showError(
        error.response?.data?.message || "Failed to load quiz results.",
      );
    } finally {
      setResultsLoading(false);
    }
  };

  const handleCreateQuiz = async (quizData) => {
    try {
      setSaving(true);

      await createQuiz({
        courseId,
        title: quizData.title,
        description: quizData.description,
        duration: quizData.duration,
        dueDate: quizData.dueDate,
      });

      showSuccess("Quiz created successfully.");

      setModalOpen(false);

      fetchQuizzes();
    } catch (error) {
      showError(error.response?.data?.message || "Failed to create quiz.");
    } finally {
      setSaving(false);
    }
  };

  const handleEditQuiz = async (quizData) => {
    try {
      setSaving(true);

      await updateQuiz(editingQuiz._id, quizData);

      showSuccess("Quiz updated successfully.");

      setEditingQuiz(null);
      setModalOpen(false);

      fetchQuizzes();
    } catch (error) {
      showError(error.response?.data?.message || "Failed to update quiz.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuiz = async () => {
    try {
      setDeleting(true);

      await deleteQuiz(selectedQuiz._id);

      showSuccess("Quiz deleted successfully.");

      setDeleteDialogOpen(false);
      setSelectedQuiz(null);

      fetchQuizzes();
    } catch (error) {
      showError(error.response?.data?.message || "Failed to delete quiz.");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading quizzes..." />;
  }

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Quizzes</h2>

        <button
          onClick={() => {
            setEditingQuiz(null);
            setModalOpen(true);
          }}
          className="bg-amber-600 text-white px-5 py-3 rounded-lg hover:bg-amber-700"
        >
          + Create Quiz
        </button>
      </div>

      {/* Empty State */}
      {quizzes.length === 0 ? (
        <EmptyState
          icon="📝"
          title="No Quizzes Found"
          description="Create your first quiz."
        />
      ) : (
        quizzes.map((quiz) => (
          <div
            key={quiz._id}
            className="rounded-xl p-5 mb-4 shadow-sm flex flex-col md:flex-row md:justify-between md:items-center gap-4 bg-amber-200"
          >
            {/* Quiz Information */}
            <div>
              <h3 className="text-xl font-semibold">{quiz.title}</h3>

              <p className="text-gray-600">{quiz.description}</p>

              <p className="text-sm text-gray-500 mt-2">
                Duration: {quiz.duration} Minutes
              </p>
              <div className="flex gap-2">
              <button
                onClick={() => handleViewResults(quiz)}
                className="mt-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
              >
                View Quiz Results
              </button>
              <button
                onClick={() => {
                  setEditingQuiz(quiz);
                  setModalOpen(true);
                }}
                className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg mt-2"
              >
                Edit
              </button>

              <button
                onClick={() => {
                  setSelectedQuiz(quiz);
                  setDeleteDialogOpen(true);
                }}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg mt-2"
              >
                Delete
              </button>

              <Link
                to={`/mentor/quizzes/${quiz._id}`}
                className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg mt-2"
              >
                Questions
              </Link>
              </div>
            </div>

            {/* Quiz Actions */}
            <div className="flex flex-wrap gap-2">
              {/* <button
                onClick={() => {
                  setEditingQuiz(quiz);
                  setModalOpen(true);
                }}
                className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg"
              >
                Edit
              </button>

              <button
                onClick={() => {
                  setSelectedQuiz(quiz);
                  setDeleteDialogOpen(true);
                }}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg"
              >
                Delete
              </button>

              <Link
                to={`/mentor/quizzes/${quiz._id}`}
                className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg"
              >
                Questions
              </Link> */}
            </div>
          </div>
        ))
      )}

      {/* Quiz Create / Edit Modal */}
      <QuizModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingQuiz(null);
        }}
        title={editingQuiz ? "Edit Quiz" : "Create Quiz"}
      >
        <QuizForm
          initialData={editingQuiz}
          loading={saving}
          onSubmit={editingQuiz ? handleEditQuiz : handleCreateQuiz}
        />
      </QuizModal>

      {/* Quiz Results Modal */}
      <QuizResultsModal
        isOpen={resultsModalOpen}
        onClose={() => {
          setResultsModalOpen(false);
          setResultsData(null);
        }}
        loading={resultsLoading}
        data={resultsData}
      />

      {/* Delete Dialog */}
      <ConfirmDialog
        isOpen={deleteDialogOpen}
        title="Delete Quiz"
        message={`Are you sure you want to delete "${selectedQuiz?.title}"?`}
        onCancel={() => {
          setDeleteDialogOpen(false);
          setSelectedQuiz(null);
        }}
        onConfirm={handleDeleteQuiz}
        loading={deleting}
      />
    </div>
  );
}

export default QuizTab;
