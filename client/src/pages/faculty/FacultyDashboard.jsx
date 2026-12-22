import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend
} from 'chart.js';
import {
  Building,
  CalendarCheck,
  BookOpen,
  CheckCircle,
  AlertCircle,
  Clock,
  ArrowRight,
  UserCheck,
  Check,
  X,
  QrCode
} from 'lucide-react';

ChartJS.register(ArcElement, Tooltip, Legend);

const FacultyDashboard = () => {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [students, setStudents] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('Full Stack Development');
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [analyticsRes, studentsRes] = await Promise.all([
          api.get('/analytics'),
          api.get('/attendance/class')
        ]);

        if (analyticsRes.data.success) setAnalytics(analyticsRes.data);
        if (studentsRes.data.success) {
          setStudents(studentsRes.data.students);
          // Default all students to present
          const initial = {};
          studentsRes.data.students.forEach(s => {
            initial[s._id] = 'present';
          });
          setAttendanceRecords(initial);
        }
      } catch (err) {
        console.error('Error fetching faculty dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const toggleStatus = (studentId) => {
    setAttendanceRecords(prev => {
      const current = prev[studentId] || 'present';
      const next = current === 'present' ? 'absent' : current === 'absent' ? 'late' : 'present';
      return { ...prev, [studentId]: next };
    });
  };

  const handleMarkAttendance = async () => {
    setIsSubmitting(true);
    setStatusMessage('');
    try {
      const records = Object.keys(attendanceRecords).map(studentId => ({
        studentId,
        status: attendanceRecords[studentId]
      }));

      const res = await api.post('/attendance/mark', {
        subject: selectedSubject,
        department: user?.department || 'Computer Science',
        semester: 4,
        date: new Date().toISOString(),
        records
      });

      if (res.data.success) {
        setStatusMessage('✅ Attendance marked successfully!');
        setTimeout(() => setStatusMessage(''), 4000);
      }
    } catch (err) {
      setStatusMessage('❌ Failed to mark attendance: ' + (err.response?.data?.message || err.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const chartData = analytics?.charts?.submissionsProgress || {
    labels: ['Graded Submissions', 'Pending Evaluation'],
    data: [1, 2],
    colors: ['#10B981', '#F59E0B']
  };

  const doughnutConfig = {
    labels: chartData.labels,
    datasets: [
      {
        data: chartData.data,
        backgroundColor: chartData.colors,
        borderWidth: 0,
        hoverOffset: 4
      }
    ]
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-lg relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/30 text-emerald-200 text-xs font-semibold mb-3 border border-emerald-400/30">
            <Building className="w-3.5 h-3.5" />
            <span>Faculty & Mentor Portal</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome, {user?.name || 'Professor'}
          </h2>
          <p className="mt-2 text-emerald-200 text-sm leading-relaxed">
            Manage your lecture attendance, review student project submissions, and post department announcements.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-emerald-300 font-medium">
            <span className="bg-emerald-950/60 px-2.5 py-1 rounded-md border border-emerald-700/50">Dept: {user?.department || 'Computer Science'}</span>
            <span className="bg-emerald-950/60 px-2.5 py-1 rounded-md border border-emerald-700/50">Faculty ID: {user?.employeeId || 'FAC-CS-108'}</span>
            <Link
              to="/attendance"
              className="inline-flex items-center gap-1.5 bg-white text-emerald-900 hover:bg-emerald-50 px-3 py-1 rounded-md font-bold shadow-xs transition"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Start Live QR Attendance</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Assignments</span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{analytics?.stats?.assignmentsCreated || 3}</p>
          <p className="text-xs text-slate-500 mt-1">Course projects posted</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Submissions</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{analytics?.stats?.totalSubmissions || 1}</p>
          <p className="text-xs text-slate-500 mt-1">Total student uploads</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pending Grading</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{analytics?.stats?.pendingGrading || 0}</p>
          <p className="text-xs text-slate-500 mt-1">Awaiting your feedback</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Notices</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{analytics?.stats?.activeNotices || 4}</p>
          <p className="text-xs text-slate-500 mt-1">Campus announcements</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Attendance Marker Widget */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-emerald-600" />
                Quick Attendance Register
              </h3>
              <p className="text-xs text-slate-500">Tap status badge to cycle Present / Absent / Late</p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-700 focus:outline-none"
              >
                <option value="Full Stack Development">Full Stack Development</option>
                <option value="Database Management Systems">Database Management</option>
                <option value="Operating Systems">Operating Systems</option>
                <option value="Computer Networks">Computer Networks</option>
              </select>

              <button
                onClick={handleMarkAttendance}
                disabled={isSubmitting}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : 'Submit Register'}
              </button>
            </div>
          </div>

          {statusMessage && (
            <div className="mb-3 p-2.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              {statusMessage}
            </div>
          )}

          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {students.map((student) => {
              const status = attendanceRecords[student._id] || 'present';
              return (
                <div key={student._id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-slate-800">{student.name}</p>
                    <p className="text-xs text-slate-400">{student.rollNo || student.email} • {student.department}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleStatus(student._id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition flex items-center gap-1 ${
                      status === 'present' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' :
                      status === 'absent' ? 'bg-rose-100 text-rose-700 hover:bg-rose-200' :
                      'bg-amber-100 text-amber-700 hover:bg-amber-200'
                    }`}
                  >
                    {status === 'present' ? <Check className="w-3 h-3" /> : status === 'absent' ? <X className="w-3 h-3" /> : '•'}
                    <span className="capitalize">{status}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Evaluation Progress Doughnut */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-800">Evaluation Progress</h3>
            <Link to="/assignments" className="text-xs font-semibold text-emerald-600 hover:text-emerald-700">Assignments</Link>
          </div>
          <div className="w-44 h-44 my-auto">
            <Doughnut data={doughnutConfig} options={{ maintainAspectRatio: true, plugins: { legend: { position: 'bottom' } } }} />
          </div>
          <div className="w-full mt-4 pt-3 border-t border-slate-100 text-center text-xs text-slate-500">
            Keep student grades updated before the semester cut-off date.
          </div>
        </div>
      </div>
    </div>
  );
};

export default FacultyDashboard;
