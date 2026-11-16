import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import {
  BookOpen,
  Calendar,
  Clock,
  Plus,
  Send,
  CheckCircle2,
  AlertCircle,
  FileText,
  Award,
  X
} from 'lucide-react';

const AssignmentsPage = () => {
  const { user } = useAuth();
  const isStudent = user?.role === 'student';

  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showSubmissionsModal, setShowSubmissionsModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);

  // Submission Form
  const [submissionText, setSubmissionText] = useState('');
  const [fileUrl, setFileUrl] = useState('');

  // Create Assignment Form
  const [newAssignment, setNewAssignment] = useState({
    title: '',
    description: '',
    subject: 'Full Stack Development',
    department: user?.department || 'Computer Science',
    semester: 4,
    dueDate: '',
    totalMarks: 100
  });

  // Grading Form
  const [gradeData, setGradeData] = useState({ studentId: '', marks: '', feedback: '' });
  const [statusMessage, setStatusMessage] = useState('');

  const fetchAssignments = async () => {
    try {
      const res = await api.get('/assignments');
      if (res.data.success) setAssignments(res.data.assignments);
    } catch (err) {
      console.error('Error fetching assignments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/assignments', newAssignment);
      if (res.data.success) {
        setShowCreateModal(false);
        setNewAssignment({
          title: '',
          description: '',
          subject: 'Full Stack Development',
          department: user?.department || 'Computer Science',
          semester: 4,
          dueDate: '',
          totalMarks: 100
        });
        fetchAssignments();
      }
    } catch (err) {
      alert('Failed to create assignment: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleSubmitSolution = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/assignments/${selectedAssignment._id}/submit`, {
        submissionText,
        fileUrl
      });
      if (res.data.success) {
        setShowSubmitModal(false);
        setSubmissionText('');
        setFileUrl('');
        fetchAssignments();
      }
    } catch (err) {
      alert('Failed to submit assignment: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleGrade = async (studentId) => {
    try {
      const res = await api.post(`/assignments/${selectedAssignment._id}/grade`, {
        studentId,
        marks: gradeData.marks,
        feedback: gradeData.feedback
      });
      if (res.data.success) {
        setStatusMessage('Graded successfully!');
        setTimeout(() => setStatusMessage(''), 3000);
        fetchAssignments();
      }
    } catch (err) {
      alert('Grading error: ' + (err.response?.data?.message || err.message));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-indigo-600" />
            Course Assignments & Projects
          </h2>
          <p className="text-xs text-slate-500">Manage submissions, project milestones, and faculty grading</p>
        </div>

        {!isStudent && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-100 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Create Assignment</span>
          </button>
        )}
      </div>

      {/* Assignment Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {assignments.map((item) => {
          const mySub = isStudent
            ? item.submissions?.find(s => (s.student?._id || s.student)?.toString() === user?.id?.toString())
            : null;
          const isOverdue = new Date(item.dueDate) < new Date();

          return (
            <div key={item._id} className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                    {item.subject}
                  </span>
                  <span className="text-xs font-bold text-slate-400">
                    Max: {item.totalMarks} Marks
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 mb-1.5">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 mb-4">{item.description}</p>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Due: {new Date(item.dueDate).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span className={isOverdue ? 'text-rose-600 font-bold' : ''}>
                      {isOverdue ? 'Closed' : 'Active'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                {isStudent ? (
                  mySub ? (
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Submitted ({mySub.status})</span>
                      </div>
                      {mySub.marks !== null && (
                        <div className="flex items-center gap-1 text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
                          <Award className="w-3.5 h-3.5" />
                          <span>{mySub.marks} / {item.totalMarks}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={() => { setSelectedAssignment(item); setShowSubmitModal(true); }}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Solution</span>
                    </button>
                  )
                ) : (
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs text-slate-500">
                      <strong>{item.submissions?.length || 0}</strong> submissions received
                    </span>
                    <button
                      onClick={() => { setSelectedAssignment(item); setShowSubmissionsModal(true); }}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold transition"
                    >
                      Review & Grade
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* SUBMIT SOLUTION MODAL (STUDENT) */}
      {showSubmitModal && selectedAssignment && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Submit Solution: {selectedAssignment.title}</h3>
              <button onClick={() => setShowSubmitModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitSolution} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Answer / Solution Notes</label>
                <textarea
                  rows="4"
                  required
                  placeholder="Describe your solution, methodology, or architecture details..."
                  value={submissionText}
                  onChange={(e) => setSubmissionText(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-600"
                ></textarea>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">GitHub Repo / Live URL / Drive Link</label>
                <input
                  type="url"
                  placeholder="https://github.com/username/project"
                  value={fileUrl}
                  onChange={(e) => setFileUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs"
                >
                  Confirm & Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE ASSIGNMENT MODAL (FACULTY / ADMIN) */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Post New Course Assignment</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateAssignment} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Full Stack Web Development Mini Project"
                  value={newAssignment.title}
                  onChange={(e) => setNewAssignment({ ...newAssignment, title: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    value={newAssignment.subject}
                    onChange={(e) => setNewAssignment({ ...newAssignment, subject: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Total Marks</label>
                  <input
                    type="number"
                    value={newAssignment.totalMarks}
                    onChange={(e) => setNewAssignment({ ...newAssignment, totalMarks: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Due Date</label>
                <input
                  type="date"
                  required
                  value={newAssignment.dueDate}
                  onChange={(e) => setNewAssignment({ ...newAssignment, dueDate: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Description & Requirements</label>
                <textarea
                  rows="3"
                  required
                  placeholder="List instructions, rubrics, and submission guidelines..."
                  value={newAssignment.description}
                  onChange={(e) => setNewAssignment({ ...newAssignment, description: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                ></textarea>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                >
                  Publish Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REVIEW SUBMISSIONS MODAL (FACULTY / ADMIN) */}
      {showSubmissionsModal && selectedAssignment && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Submissions: {selectedAssignment.title}</h3>
                <p className="text-xs text-slate-400">{selectedAssignment.submissions?.length || 0} students submitted</p>
              </div>
              <button onClick={() => setShowSubmissionsModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            {statusMessage && (
              <div className="mb-3 p-2 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-lg">
                {statusMessage}
              </div>
            )}

            <div className="divide-y divide-slate-100 overflow-y-auto flex-1 pr-1">
              {selectedAssignment.submissions?.length > 0 ? (
                selectedAssignment.submissions.map((sub, idx) => (
                  <div key={idx} className="py-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-slate-800 text-xs">{sub.student?.name || 'Student'}</p>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                        {sub.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      {sub.submissionText}
                    </p>
                    {sub.fileUrl && (
                      <a
                        href={sub.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-indigo-600 hover:underline block"
                      >
                        🔗 {sub.fileUrl}
                      </a>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="number"
                        placeholder="Marks"
                        defaultValue={sub.marks || ''}
                        onChange={(e) => setGradeData(prev => ({ ...prev, marks: e.target.value }))}
                        className="w-20 px-2 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                      />
                      <input
                        type="text"
                        placeholder="Feedback note..."
                        defaultValue={sub.feedback || ''}
                        onChange={(e) => setGradeData(prev => ({ ...prev, feedback: e.target.value }))}
                        className="flex-1 px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                      />
                      <button
                        onClick={() => handleGrade(sub.student?._id || sub.student)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold"
                      >
                        Save Grade
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 text-center py-8">No submissions uploaded yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssignmentsPage;
