import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Title
} from 'chart.js';
import {
  Shield,
  Users,
  GraduationCap,
  Building,
  AlertCircle,
  Calendar,
  Bell,
  Search,
  Filter
} from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend, Title);

const AdminDashboard = () => {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const [analyticsRes, usersRes] = await Promise.all([
          api.get('/analytics'),
          api.get('/auth/users')
        ]);

        if (analyticsRes.data.success) setAnalytics(analyticsRes.data);
        if (usersRes.data.success) setUsersList(usersRes.data.users);
      } catch (err) {
        console.error('Error fetching admin dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const deptChartData = analytics?.charts?.departmentStudents || {
    labels: ['Computer Science', 'Information Tech', 'Electronics', 'Mechanical'],
    data: [42, 28, 18, 12],
    colors: ['#4F46E5', '#06B6D4', '#8B5CF6', '#EC4899']
  };

  const complaintsChartData = analytics?.charts?.complaintsBreakdown || {
    labels: ['Pending', 'In Progress', 'Resolved'],
    data: [1, 1, 1],
    colors: ['#EF4444', '#F59E0B', '#10B981']
  };

  const barConfig = {
    labels: deptChartData.labels,
    datasets: [
      {
        label: 'Enrolled Students',
        data: deptChartData.data,
        backgroundColor: deptChartData.colors,
        borderRadius: 8
      }
    ]
  };

  const doughnutConfig = {
    labels: complaintsChartData.labels,
    datasets: [
      {
        data: complaintsChartData.data,
        backgroundColor: complaintsChartData.colors,
        borderWidth: 0,
        hoverOffset: 4
      }
    ]
  };

  const filteredUsers = usersList.filter(u => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesSearch = u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (u.department && u.department.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesRole && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-purple-950 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-lg relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/30 text-purple-200 text-xs font-semibold mb-3 border border-purple-400/30">
            <Shield className="w-3.5 h-3.5" />
            <span>Campus Control Center • Master Administrator</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Campus Administration Console
          </h2>
          <p className="mt-2 text-purple-200 text-sm leading-relaxed">
            Monitor real-time academic activities, grievance resolution status, student-to-faculty ratios, and campus notices.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-purple-300 font-medium">
            <span className="bg-purple-900/60 px-2.5 py-1 rounded-md border border-purple-700/50">Admin ID: {user?.employeeId || 'ADM-001'}</span>
            <span className="bg-purple-900/60 px-2.5 py-1 rounded-md border border-purple-700/50">University System v2.0</span>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Students</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{analytics?.stats?.totalStudents || 3}</p>
          <p className="text-xs text-slate-500 mt-1">Active enrollments</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Faculty</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Building className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{analytics?.stats?.totalFaculty || 1}</p>
          <p className="text-xs text-slate-500 mt-1">Teaching staff</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Complaints</span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{analytics?.stats?.totalComplaints || 3}</p>
          <p className="text-xs text-slate-500 mt-1">Grievances logged</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Events</span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{analytics?.stats?.activeEvents || 3}</p>
          <p className="text-xs text-slate-500 mt-1">Campus initiatives</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Notices</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Bell className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-800 mt-2">{analytics?.stats?.activeNotices || 4}</p>
          <p className="text-xs text-slate-500 mt-1">Broadcast bulletins</p>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department Enrollment Bar Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Department Student Distribution</h3>
              <p className="text-xs text-slate-500">Student enrollment across engineering & science branches</p>
            </div>
          </div>
          <div className="h-60 w-full my-auto">
            <Bar
              data={barConfig}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } }
              }}
            />
          </div>
        </div>

        {/* Complaints Status Doughnut */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-800">Grievance Resolution</h3>
            <Link to="/complaints" className="text-xs font-semibold text-purple-600 hover:text-purple-700">Manage</Link>
          </div>
          <div className="w-44 h-44 my-auto">
            <Doughnut data={doughnutConfig} options={{ maintainAspectRatio: true, plugins: { legend: { position: 'bottom' } } }} />
          </div>
          <div className="w-full mt-4 pt-3 border-t border-slate-100 flex justify-around text-center text-xs">
            <div>
              <p className="text-slate-400 font-medium">Pending</p>
              <p className="font-bold text-rose-600">{complaintsChartData.data[0] || 0}</p>
            </div>
            <div>
              <p className="text-slate-400 font-medium">In Progress</p>
              <p className="font-bold text-amber-600">{complaintsChartData.data[1] || 0}</p>
            </div>
            <div>
              <p className="text-slate-400 font-medium">Resolved</p>
              <p className="font-bold text-emerald-600">{complaintsChartData.data[2] || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* User Directory Management Table */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-purple-600" />
              Campus User Directory
            </h3>
            <p className="text-xs text-slate-500">Manage enrolled students, faculty members, and system staff</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search name, email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-purple-600"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 focus:outline-none"
            >
              <option value="all">All Roles</option>
              <option value="student">Students</option>
              <option value="faculty">Faculty</option>
              <option value="admin">Admins</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-400 uppercase tracking-wider border-y border-slate-100">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Identifier</th>
                <th className="py-3 px-4">Email</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3 px-4 font-bold text-slate-800">{u.name}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                      u.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                      u.role === 'faculty' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{u.department || 'General'}</td>
                  <td className="py-3 px-4 font-mono text-slate-500">{u.rollNo || u.employeeId || '—'}</td>
                  <td className="py-3 px-4 text-slate-500">{u.email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
