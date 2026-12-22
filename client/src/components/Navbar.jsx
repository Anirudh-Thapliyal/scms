import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import {
  LogOut,
  Bell,
  GraduationCap,
  Shield,
  User,
  Building,
  CheckCheck,
  QrCode,
  BookOpen,
  AlertCircle,
  CalendarCheck,
  Megaphone
} from 'lucide-react';

const typeIcon = (type) => {
  switch (type) {
    case 'qr':
      return <QrCode className="w-4 h-4 text-indigo-600" />;
    case 'attendance':
      return <CalendarCheck className="w-4 h-4 text-emerald-600" />;
    case 'assignment':
      return <BookOpen className="w-4 h-4 text-blue-600" />;
    case 'complaint':
      return <AlertCircle className="w-4 h-4 text-rose-600" />;
    case 'notice':
      return <Megaphone className="w-4 h-4 text-amber-600" />;
    default:
      return <Bell className="w-4 h-4 text-slate-600" />;
  }
};

const formatRelative = (dateVal) => {
  if (!dateVal) return '';
  const diffSec = Math.floor((Date.now() - new Date(dateVal).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(dateVal).toLocaleDateString();
};

const Navbar = () => {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, connected, markAsRead, markAllAsRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleNotificationClick = async (n) => {
    if (!n.read) await markAsRead(n._id);
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 border border-purple-200"><Shield className="w-3 h-3" /> Admin</span>;
      case 'faculty':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200"><Building className="w-3 h-3" /> Faculty</span>;
      default:
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 border border-blue-200"><GraduationCap className="w-3 h-3" /> Student</span>;
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 lg:px-8 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-indigo-100">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900 tracking-tight leading-none">SCMS</h1>
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded border border-indigo-100">Campus 2.0</span>
            </div>
            <p className="text-xs text-slate-500 hidden sm:block">Smart Campus Management System</p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div
            title={connected ? 'Live Socket.io connected' : 'Connecting to real-time updates...'}
            className="hidden md:flex items-center gap-2 text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200"
          >
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`}></span>
            <span>{connected ? 'Live Updates On' : 'Reconnecting...'}</span>
          </div>

          {user && (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                title="Notifications"
                className="relative p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors border border-transparent hover:border-indigo-100"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {open && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                    <div>
                      <p className="text-sm font-bold text-slate-900">Notifications</p>
                      <p className="text-[11px] text-slate-500">
                        {unreadCount > 0 ? `${unreadCount} unread alert${unreadCount === 1 ? '' : 's'}` : 'All caught up'}
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-700"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length > 0 ? (
                      notifications.map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 transition ${
                            !n.read ? 'bg-indigo-50/40' : ''
                          }`}
                        >
                          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                            {typeIcon(n.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className={`text-xs truncate ${!n.read ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'}`}>
                                {n.title}
                              </p>
                              <span className="text-[10px] text-slate-400 shrink-0">{formatRelative(n.createdAt)}</span>
                            </div>
                            <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{n.message}</p>
                          </div>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0 mt-2"></span>}
                        </button>
                      ))
                    ) : (
                      <div className="px-4 py-10 text-center text-xs text-slate-400">
                        No notifications yet.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {user && (
            <div className="flex items-center gap-3 pl-2 sm:border-l sm:border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 font-bold text-sm">
                  {user.name ? user.name.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
                </div>
                <div className="hidden lg:block text-left">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-800 leading-tight">{user.name}</p>
                    {getRoleBadge(user.role)}
                  </div>
                  <p className="text-xs text-slate-500">
                    {user.rollNo ? `Roll: ${user.rollNo}` : user.employeeId ? `ID: ${user.employeeId}` : user.email}
                  </p>
                </div>
              </div>

              <button
                onClick={logout}
                title="Log Out"
                className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
