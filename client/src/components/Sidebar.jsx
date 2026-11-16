import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  CalendarCheck,
  BookOpen,
  Bell,
  Calendar,
  AlertCircle,
  Clock,
  Users,
  Settings
} from 'lucide-react';

const Sidebar = () => {
  const { user } = useAuth();
  if (!user) return null;

  const dashboardPath = 
    user.role === 'admin' ? '/admin' :
    user.role === 'faculty' ? '/faculty' : '/student';

  const navItems = [
    { name: 'Dashboard', path: dashboardPath, icon: LayoutDashboard },
    { name: 'Attendance', path: '/attendance', icon: CalendarCheck },
    { name: 'Assignments', path: '/assignments', icon: BookOpen },
    { name: 'Notice Board', path: '/notices', icon: Bell },
    { name: 'Campus Events', path: '/events', icon: Calendar },
    { name: 'Grievance / Help', path: '/complaints', icon: AlertCircle },
    { name: 'Timetable', path: '/timetable', icon: Clock },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 min-h-[calc(100vh-61px)]">
      <div className="p-4 border-b border-slate-100">
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-2">Navigation</p>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-4 mt-auto">
        <div className="bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-100 rounded-xl p-3.5 text-xs text-indigo-950">
          <p className="font-bold text-indigo-900 mb-1">Campus Help Desk</p>
          <p className="text-slate-600 mb-2">Emergency or system issue? Contact student support.</p>
          <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-700 pt-1 border-t border-indigo-100/60">
            <span>Room 102, Admin Block</span>
            <span>Ext: 4401</span>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
