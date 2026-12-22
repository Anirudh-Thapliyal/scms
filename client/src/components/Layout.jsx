import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Bell, X } from 'lucide-react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import { useNotifications } from '../context/NotificationContext';

const Layout = () => {
  const { toasts, dismissToast } = useNotifications();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      <Navbar />
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 p-4 lg:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          <Outlet />
        </main>
      </div>

      {/* Real-Time Toast Notification Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 w-80 max-w-[calc(100vw-2rem)]">
          {toasts.map((t) => (
            <div
              key={t.toastId}
              className="toast-enter bg-slate-900 text-white rounded-2xl p-3.5 shadow-2xl border border-slate-700/80 flex items-start gap-3"
            >
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <button
                type="button"
                onClick={() => {
                  dismissToast(t.toastId);
                  if (t.link) navigate(t.link);
                }}
                className="flex-1 text-left min-w-0"
              >
                <p className="text-xs font-bold leading-snug truncate">{t.title}</p>
                <p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5">{t.message}</p>
              </button>
              <button
                type="button"
                onClick={() => dismissToast(t.toastId)}
                className="text-slate-400 hover:text-white shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Layout;
