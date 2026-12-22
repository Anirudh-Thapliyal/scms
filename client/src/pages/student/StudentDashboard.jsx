import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { Doughnut, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title
} from 'chart.js';
import {
  GraduationCap,
  CalendarCheck,
  BookOpen,
  Calendar,
  AlertCircle,
  Clock,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  QrCode
} from 'lucide-react';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

const StudentDashboard = () => {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [timetableToday, setTimetableToday] = useState([]);
  const [recentNotices, setRecentNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [analyticsRes, timetableRes, noticesRes] = await Promise.all([
          api.get('/analytics'),
          api.get('/timetable'),
          api.get('/notices')
        ]);

        if (analyticsRes.data.success) setAnalytics(analyticsRes.data);
        if (timetableRes.data.success) {
          // Get today's day of week
          const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
          const today = days[new Date().getDay()];
          const todaySchedule = timetableRes.data.schedule.find(s => s.day === today) || timetableRes.data.schedule[0];
          setTimetableToday(todaySchedule ? todaySchedule.slots : []);
        }
        if (noticesRes.data.success) setRecentNotices(noticesRes.data.notices.slice(0, 3));
      } catch (err) {
        console.error('Error fetching student dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const attendanceData = analytics?.charts?.attendanceDoughnut || {
    labels: ['Present', 'Absent', 'Late'],
    data: [14, 2, 1],
    colors: ['#10B981', '#EF4444', '#F59E0B']
  };

  const doughnutConfig = {
    labels: attendanceData.labels,
    datasets: [
      {
        data: attendanceData.data,
        backgroundColor: attendanceData.colors,
        borderWidth: 0,
        hoverOffset: 4
      }
    ]
  };

  const subjectData = analytics?.charts?.subjectPercentages || {
    labels: ['FSD', 'DBMS', 'OS', 'Networks'],
    data: [100, 75, 80, 75]
  };

  const barConfig = {
    labels: subjectData.labels,
    datasets: [
      {
        label: 'Attendance %',
        data: subjectData.data,
        backgroundColor: '#6366f1',
        borderRadius: 8
      }
    ]
  };

  const overallAtt = analytics?.stats?.attendancePercentage || 82;
  const isShortage = overallAtt < 75;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-indigo-950 text-white rounded-2xl p-6 sm:p-8 shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-indigo-500/20 to-transparent pointer-events-none"></div>
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/30 text-indigo-200 text-xs font-semibold mb-3 border border-indigo-400/30">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Student Portal • Semester {user?.semester || 4}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.name || 'Student'}!
          </h2>
          <p className="mt-2 text-indigo-200 text-sm leading-relaxed">
            Here is your academic overview for today. You have {analytics?.stats?.pendingAssignments || 3} assignments pending and your current overall attendance is {overallAtt}%.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-indigo-300 font-medium">
            <span className="bg-indigo-900/60 px-2.5 py-1 rounded-md border border-indigo-700/50">Dept: {user?.department || 'Computer Science'}</span>
            <span className="bg-indigo-900/60 px-2.5 py-1 rounded-md border border-indigo-700/50">Roll: {user?.rollNo || 'CS-2024-042'}</span>
            <Link
              to="/attendance"
              className="inline-flex items-center gap-1.5 bg-white text-indigo-900 hover:bg-indigo-50 px-3 py-1 rounded-md font-bold shadow-xs transition"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Scan / Enter QR Attendance</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Attendance Shortage Warning Banner (if <75%) */}
      {isShortage && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold">Attendance Shortage Alert</p>
            <p className="text-amber-700 text-xs mt-0.5">
              Your overall attendance is below the mandatory 75% university examination threshold. Please meet your department mentor.
            </p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Attendance</span>
            <div className={`p-2 rounded-xl ${isShortage ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{overallAtt}%</p>
          <p className={`text-[11px] font-semibold mt-1 ${isShortage ? 'text-amber-700' : 'text-emerald-700'}`}>
            {analytics?.stats?.attendancePrediction?.message || `${analytics?.stats?.totalClasses || 16} lectures recorded`}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Assignments</span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{analytics?.stats?.pendingAssignments || 3}</p>
          <p className="text-xs text-slate-500 mt-1">Active tasks to complete</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Events</span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{analytics?.stats?.registeredEvents || 1}</p>
          <p className="text-xs text-slate-500 mt-1">Registered fest/workshops</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Help / Complaints</span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{analytics?.stats?.myComplaints || 1}</p>
          <p className="text-xs text-slate-500 mt-1">Active grievance tickets</p>
        </div>
      </div>

      {/* Analytics Charts & Today's Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Doughnut Chart */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-800">Attendance Distribution</h3>
            <Link to="/attendance" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">View Full</Link>
          </div>
          <div className="w-44 h-44 my-auto">
            <Doughnut data={doughnutConfig} options={{ maintainAspectRatio: true, plugins: { legend: { position: 'bottom' } } }} />
          </div>
          <div className="w-full mt-4 pt-3 border-t border-slate-100 flex justify-around text-center text-xs">
            <div>
              <p className="text-slate-400 font-medium">Present</p>
              <p className="font-bold text-emerald-600">{attendanceData.data[0] || 0}</p>
            </div>
            <div>
              <p className="text-slate-400 font-medium">Absent</p>
              <p className="font-bold text-rose-600">{attendanceData.data[1] || 0}</p>
            </div>
            <div>
              <p className="text-slate-400 font-medium">Late</p>
              <p className="font-bold text-amber-600">{attendanceData.data[2] || 0}</p>
            </div>
          </div>
        </div>

        {/* Subject-Wise Bar Chart */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-800">Subject-Wise Attendance (%)</h3>
            <span className="text-xs text-slate-400">Min 75% needed</span>
          </div>
          <div className="h-52 w-full my-auto">
            <Bar
              data={barConfig}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  y: { min: 0, max: 100, ticks: { stepSize: 25 } }
                },
                plugins: { legend: { display: false } }
              }}
            />
          </div>
        </div>

        {/* Today's Schedule Preview */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-indigo-600" /> Today's Classes
            </h3>
            <Link to="/timetable" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">Full Schedule</Link>
          </div>

          <div className="space-y-2.5 flex-1 overflow-y-auto max-h-56">
            {timetableToday.length > 0 ? (
              timetableToday.map((slot, index) => (
                <div key={index} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>{slot.subject}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">{slot.room}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-500 mt-1">
                    <span>{slot.timeSlot}</span>
                    <span>{slot.facultyName}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">No scheduled lectures today.</p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Notices */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900">Important Campus Notices</h3>
          <Link to="/notices" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recentNotices.map((n) => (
            <div key={n._id} className="p-4 rounded-xl border border-slate-200/70 bg-slate-50/50 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    n.priority === 'Urgent' ? 'bg-red-100 text-red-700' :
                    n.priority === 'High' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                  }`}>
                    {n.category}
                  </span>
                  {n.pinned && <span className="text-[10px] text-indigo-600 font-bold">📌 Pinned</span>}
                </div>
                <h4 className="font-bold text-slate-800 text-sm line-clamp-1">{n.title}</h4>
                <p className="text-slate-600 text-xs mt-1 line-clamp-2">{n.content}</p>
              </div>
              <p className="text-[11px] text-slate-400 mt-3 pt-2 border-t border-slate-200/50">
                Posted by {n.author?.name || 'Administration'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
