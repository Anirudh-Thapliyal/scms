import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  UserCheck,
  Check,
  X
} from 'lucide-react';

const AttendancePage = () => {
  const { user } = useAuth();
  const isStudent = user?.role === 'student';

  // Student State
  const [studentSummary, setStudentSummary] = useState(null);

  // Faculty State
  const [students, setStudents] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('Full Stack Development');
  const [selectedSemester, setSelectedSemester] = useState(4);
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        if (isStudent) {
          const res = await api.get('/attendance/my');
          if (res.data.success) setStudentSummary(res.data.data);
        } else {
          const res = await api.get('/attendance/class');
          if (res.data.success) {
            setStudents(res.data.students);
            const initial = {};
            res.data.students.forEach(s => { initial[s._id] = 'present'; });
            setAttendanceRecords(initial);
          }
        }
      } catch (err) {
        console.error('Error loading attendance:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [isStudent]);

  const toggleStatus = (studentId) => {
    setAttendanceRecords(prev => {
      const cur = prev[studentId] || 'present';
      const next = cur === 'present' ? 'absent' : cur === 'absent' ? 'late' : 'present';
      return { ...prev, [studentId]: next };
    });
  };

  const handleMarkAttendance = async () => {
    setIsSubmitting(true);
    setStatusMessage('');
    try {
      const records = Object.keys(attendanceRecords).map(id => ({
        studentId: id,
        status: attendanceRecords[id]
      }));

      const res = await api.post('/attendance/mark', {
        subject: selectedSubject,
        department: user?.department || 'Computer Science',
        semester: selectedSemester,
        date: new Date().toISOString(),
        records
      });

      if (res.data.success) {
        setStatusMessage('✅ Attendance submitted successfully for ' + records.length + ' students!');
        setTimeout(() => setStatusMessage(''), 4000);
      }
    } catch (err) {
      setStatusMessage('❌ Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setIsSubmitting(false);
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <CalendarCheck className="w-6 h-6 text-indigo-600" />
            {isStudent ? 'My Attendance Record' : 'Attendance Management'}
          </h2>
          <p className="text-xs text-slate-500">
            {isStudent ? 'Track semester lectures, subject-wise % and compliance' : 'Take roll call and record daily lecture attendance'}
          </p>
        </div>
      </div>

      {isStudent ? (
        /* STUDENT VIEW */
        <div className="space-y-6">
          {studentSummary?.isShortage && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">Attendance Warning (&lt; 75%)</p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Your overall attendance ({studentSummary?.overallPercentage}%) is currently below 75%. Attend upcoming lectures to remain eligible for the end-semester exams.
                </p>
              </div>
            </div>
          )}

          {/* Stats Bar */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold text-slate-400 uppercase">Overall Percentage</span>
              <p className={`text-3xl font-black mt-2 ${studentSummary?.isShortage ? 'text-amber-600' : 'text-emerald-600'}`}>
                {studentSummary?.overallPercentage || 0}%
              </p>
              <p className="text-xs text-slate-500 mt-1">Required: 75% minimum</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold text-slate-400 uppercase">Present Days</span>
              <p className="text-3xl font-black text-slate-800 mt-2">{studentSummary?.presentCount || 0}</p>
              <p className="text-xs text-slate-500 mt-1">Lectures attended</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold text-slate-400 uppercase">Absent Days</span>
              <p className="text-3xl font-black text-rose-600 mt-2">{studentSummary?.absentCount || 0}</p>
              <p className="text-xs text-slate-500 mt-1">Missed sessions</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-bold text-slate-400 uppercase">Late Marks</span>
              <p className="text-3xl font-black text-amber-600 mt-2">{studentSummary?.lateCount || 0}</p>
              <p className="text-xs text-slate-500 mt-1">Credited as half-session</p>
            </div>
          </div>

          {/* Subject-Wise Breakdown Table */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-4">Subject-Wise Breakdown</h3>
            <div className="space-y-4">
              {studentSummary?.subjectBreakdown?.map((sub, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/60">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">{sub.subject}</h4>
                      <p className="text-xs text-slate-500">
                        Attended {sub.present} of {sub.total} classes
                        {sub.late > 0 && ` • (${sub.late} late)`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        sub.isShortage ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {sub.percentage}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all ${sub.isShortage ? 'bg-amber-500' : 'bg-emerald-500'}`}
                      style={{ width: `${Math.min(100, sub.percentage)}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* FACULTY / ADMIN VIEW */
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Subject</label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold text-slate-800 focus:outline-none"
              >
                <option value="Full Stack Development">Full Stack Development</option>
                <option value="Database Management Systems">Database Management Systems</option>
                <option value="Operating Systems">Operating Systems</option>
                <option value="Computer Networks">Computer Networks</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Semester</label>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(Number(e.target.value))}
                className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold text-slate-800 focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                  <option key={s} value={s}>Semester {s}</option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={handleMarkAttendance}
                disabled={isSubmitting}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-md shadow-indigo-100 transition disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : 'Submit Attendance Register'}
              </button>
            </div>
          </div>

          {statusMessage && (
            <div className="p-3 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              {statusMessage}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-400 uppercase tracking-wider border-y border-slate-100">
                <tr>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Roll Number</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4 text-center">Attendance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((student) => {
                  const status = attendanceRecords[student._id] || 'present';
                  return (
                    <tr key={student._id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4 font-bold text-slate-800">{student.name}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">{student.rollNo || '—'}</td>
                      <td className="py-3 px-4 text-slate-600">{student.department}</td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => toggleStatus(student._id)}
                          className={`px-3 py-1 rounded-full text-xs font-bold transition inline-flex items-center gap-1 ${
                            status === 'present' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' :
                            status === 'absent' ? 'bg-rose-100 text-rose-700 hover:bg-rose-200' :
                            'bg-amber-100 text-amber-700 hover:bg-amber-200'
                          }`}
                        >
                          {status === 'present' ? <Check className="w-3 h-3" /> : status === 'absent' ? <X className="w-3 h-3" /> : '•'}
                          <span className="capitalize">{status}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendancePage;
