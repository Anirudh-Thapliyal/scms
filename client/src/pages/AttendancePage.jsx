import React, { useEffect, useState, useCallback, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Html5Qrcode } from 'html5-qrcode';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import api from '../api/axios';
import {
  CalendarCheck,
  AlertTriangle,
  Check,
  X,
  QrCode,
  Camera,
  ShieldCheck,
  Users,
  Square,
  Play,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  ClipboardList
} from 'lucide-react';

const SUBJECTS = [
  'Full Stack Development',
  'Database Management Systems',
  'Operating Systems',
  'Computer Networks'
];

const AttendancePage = () => {
  const { user } = useAuth();
  const { socket } = useNotifications();
  const isStudent = user?.role === 'student';

  // Student State
  const [studentSummary, setStudentSummary] = useState(null);
  const [manualCode, setManualCode] = useState('');
  const [qrStatus, setQrStatus] = useState({ type: '', text: '' });
  const [isMarkingQr, setIsMarkingQr] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const html5QrRef = useRef(null);

  // Faculty / Admin State
  const [facultyTab, setFacultyTab] = useState('qr'); // 'qr' | 'manual'
  const [students, setStudents] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(SUBJECTS[0]);
  const [selectedSemester, setSelectedSemester] = useState(4);
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  // Faculty Live QR Session State
  const [activeSession, setActiveSession] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(20);
  const [markRestAbsent, setMarkRestAbsent] = useState(false);
  const [sessionBusy, setSessionBusy] = useState(false);
  const [qrBanner, setQrBanner] = useState('');

  const fetchStudentSummary = useCallback(async () => {
    try {
      const res = await api.get('/attendance/my');
      if (res.data.success) setStudentSummary(res.data.data);
    } catch (err) {
      console.error('Error loading student attendance:', err);
    }
  }, []);

  const refreshActiveToken = useCallback(async (sessionId) => {
    try {
      const res = await api.get(`/attendance/qr/${sessionId}/token`);
      if (res.data.success) {
        setActiveSession(res.data.session);
        setSecondsLeft(res.data.session.secondsLeft || 20);
      }
    } catch (err) {
      console.error('Failed to refresh QR token:', err);
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      try {
        if (isStudent) {
          await fetchStudentSummary();
        } else {
          const [classRes, activeRes] = await Promise.all([
            api.get('/attendance/class'),
            api.get('/attendance/qr/active')
          ]);

          if (classRes.data.success) {
            setStudents(classRes.data.students);
            const initial = {};
            classRes.data.students.forEach(s => { initial[s._id] = 'present'; });
            setAttendanceRecords(initial);
          }
          if (activeRes.data.success && activeRes.data.session) {
            setActiveSession(activeRes.data.session);
            setSecondsLeft(activeRes.data.session.secondsLeft || 20);
          }
        }
      } catch (err) {
        console.error('Error loading attendance:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [isStudent, fetchStudentSummary]);

  // Listen to real-time Socket.io events
  useEffect(() => {
    if (!socket) return;

    const onQrCheckin = (data) => {
      setActiveSession((prev) => {
        if (!prev || prev.sessionId !== data.sessionId) return prev;
        if ((prev.markedStudents || []).some(m => m.student === data.student.student)) return prev;
        return {
          ...prev,
          markedCount: data.markedCount,
          markedStudents: [data.student, ...(prev.markedStudents || [])]
        };
      });
    };

    const onQrEnded = (data) => {
      setActiveSession((prev) => (prev && prev.sessionId === data.sessionId ? null : prev));
    };

    const onNotification = (notif) => {
      if (isStudent && notif.type === 'attendance') {
        fetchStudentSummary();
      }
    };

    socket.on('qr:checkin', onQrCheckin);
    socket.on('qr:ended', onQrEnded);
    socket.on('notification:new', onNotification);

    return () => {
      socket.off('qr:checkin', onQrCheckin);
      socket.off('qr:ended', onQrEnded);
      socket.off('notification:new', onNotification);
    };
  }, [socket, isStudent, fetchStudentSummary]);

  // Rotate QR countdown every second for faculty
  useEffect(() => {
    if (!activeSession || !activeSession.active) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          refreshActiveToken(activeSession.sessionId);
          return activeSession.rotationSeconds || 20;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeSession?.sessionId, activeSession?.active, activeSession?.rotationSeconds, refreshActiveToken]);

  // Camera QR Scanner lifecycle (Student)
  const stopScanner = useCallback(async () => {
    if (html5QrRef.current) {
      try {
        if (html5QrRef.current.isScanning) {
          await html5QrRef.current.stop();
        }
        await html5QrRef.current.clear();
      } catch (err) {
        // Ignore cleanup errors
      }
      html5QrRef.current = null;
    }
    setScannerOpen(false);
  }, []);

  const submitQrAttendance = useCallback(async (payload) => {
    setIsMarkingQr(true);
    setQrStatus({ type: '', text: '' });
    try {
      const res = await api.post('/attendance/qr/mark', payload);
      if (res.data.success) {
        setQrStatus({ type: 'success', text: res.data.message });
        setManualCode('');
        await fetchStudentSummary();
      }
    } catch (err) {
      setQrStatus({
        type: 'error',
        text: err.response?.data?.message || 'Failed to mark attendance.'
      });
    } finally {
      setIsMarkingQr(false);
    }
  }, [fetchStudentSummary]);

  useEffect(() => {
    if (!scannerOpen) return;

    let cancelled = false;
    const startCamera = async () => {
      try {
        const scanner = new Html5Qrcode('scms-qr-reader');
        html5QrRef.current = scanner;
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          async (decodedText) => {
            if (cancelled) return;
            await stopScanner();
            await submitQrAttendance({ qrPayload: decodedText });
          },
          () => {
            // Ignore per-frame decode misses
          }
        );
      } catch (err) {
        setQrStatus({
          type: 'error',
          text: 'Camera unavailable or permission denied. Please enter the 6-digit live code instead.'
        });
        setScannerOpen(false);
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      if (html5QrRef.current) {
        html5QrRef.current.stop().catch(() => {}).finally(() => {
          html5QrRef.current = null;
        });
      }
    };
  }, [scannerOpen, stopScanner, submitQrAttendance]);

  const handleManualCodeSubmit = async (e) => {
    e.preventDefault();
    await submitQrAttendance({ code: manualCode.trim() });
  };

  // Faculty: Start / Stop QR Session
  const handleStartQrSession = async () => {
    setSessionBusy(true);
    setQrBanner('');
    try {
      const res = await api.post('/attendance/qr/start', {
        subject: selectedSubject,
        department: user?.department || 'Computer Science',
        semester: selectedSemester
      });
      if (res.data.success) {
        setActiveSession(res.data.session);
        setSecondsLeft(res.data.session.secondsLeft || 20);
        setQrBanner('Live QR session started! Students received a real-time alert.');
      }
    } catch (err) {
      setQrBanner('Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setSessionBusy(false);
    }
  };

  const handleStopQrSession = async () => {
    if (!activeSession) return;
    setSessionBusy(true);
    try {
      const res = await api.post(`/attendance/qr/${activeSession.sessionId}/stop`, {
        markRestAbsent
      });
      if (res.data.success) {
        setQrBanner(res.data.message);
        setActiveSession(null);
        setMarkRestAbsent(false);
      }
    } catch (err) {
      setQrBanner('Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setSessionBusy(false);
    }
  };

  // Faculty: Manual Register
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
        setStatusMessage(`Attendance submitted successfully for ${records.length} students!`);
        setTimeout(() => setStatusMessage(''), 4000);
      }
    } catch (err) {
      setStatusMessage('Error: ' + (err.response?.data?.message || err.message));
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

  const rotSeconds = activeSession?.rotationSeconds || 20;
  const countdownPct = Math.max(0, Math.min(100, (secondsLeft / rotSeconds) * 100));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <CalendarCheck className="w-6 h-6 text-indigo-600" />
            {isStudent ? 'My Attendance & Live Check-In' : 'Attendance Management'}
          </h2>
          <p className="text-xs text-slate-500">
            {isStudent
              ? 'Scan live anti-proxy QR codes and track your 75% safe-zone prediction'
              : 'Launch a rotating anti-proxy QR session or submit the manual class register'}
          </p>
        </div>

        {!isStudent && (
          <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 self-start">
            <button
              type="button"
              onClick={() => setFacultyTab('qr')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition ${
                facultyTab === 'qr' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              Live QR Session
            </button>
            <button
              type="button"
              onClick={() => setFacultyTab('manual')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition ${
                facultyTab === 'manual' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              Manual Register
            </button>
          </div>
        )}
      </div>

      {isStudent ? (
        /* STUDENT VIEW */
        <div className="space-y-6">
          {/* Dynamic QR Check-In Card */}
          <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-2xl p-6 text-white shadow-lg">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="max-w-lg">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-400/30 text-indigo-100 text-[11px] font-bold mb-2">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Anti-Proxy Dynamic QR Check-In
                </span>
                <h3 className="text-lg font-extrabold tracking-tight">Mark Today&apos;s Lecture Attendance</h3>
                <p className="text-xs text-indigo-200 mt-1">
                  Codes rotate every 20 seconds on the faculty projector. Scan the QR code or enter the live 6-digit code shown in class.
                </p>
              </div>

              <form onSubmit={handleManualCodeSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit code"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full sm:w-36 px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/25 text-white placeholder-indigo-200/70 text-center font-mono text-base font-black tracking-[0.25em] focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
                <button
                  type="submit"
                  disabled={isMarkingQr || manualCode.length !== 6}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-md transition disabled:opacity-50"
                >
                  {isMarkingQr ? 'Checking...' : 'Mark Present'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQrStatus({ type: '', text: '' });
                    setScannerOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-indigo-50 text-indigo-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-md transition"
                >
                  <Camera className="w-4 h-4" />
                  Scan QR
                </button>
              </form>
            </div>

            {qrStatus.text && (
              <div
                className={`mt-4 px-4 py-2.5 rounded-xl text-xs font-bold border ${
                  qrStatus.type === 'success'
                    ? 'bg-emerald-500/20 border-emerald-300/40 text-emerald-100'
                    : 'bg-rose-500/20 border-rose-300/40 text-rose-100'
                }`}
              >
                {qrStatus.text}
              </div>
            )}
          </div>

          {studentSummary?.isShortage && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">Attendance Warning (&lt; 75%)</p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Your overall attendance ({studentSummary?.overallPercentage}%) is below 75%.{' '}
                  {studentSummary?.overallPrediction?.message}.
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
              <p className={`text-[11px] font-semibold mt-1 flex items-center gap-1 ${studentSummary?.isShortage ? 'text-amber-700' : 'text-emerald-700'}`}>
                {studentSummary?.isShortage ? <TrendingDown className="w-3.5 h-3.5 shrink-0" /> : <TrendingUp className="w-3.5 h-3.5 shrink-0" />}
                <span>{studentSummary?.overallPrediction?.message || 'Required: 75% minimum'}</span>
              </p>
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

          {/* Subject-Wise Breakdown with 75% Predictor */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-4">
              <h3 className="text-base font-bold text-slate-900">Subject-Wise Breakdown & 75% Predictor</h3>
              <span className="text-xs text-slate-400">Live safe-zone / recovery calculator</span>
            </div>
            <div className="space-y-4">
              {studentSummary?.subjectBreakdown?.map((sub, idx) => {
                const pred = sub.prediction;
                return (
                  <div key={idx} className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/60">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">{sub.subject}</h4>
                        <p className="text-xs text-slate-500">
                          Attended {sub.present} of {sub.total} classes
                          {sub.late > 0 && ` • (${sub.late} late)`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {pred && (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                              pred.status === 'shortage'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            {pred.status === 'shortage' ? <TrendingDown className="w-3 h-3" /> : <TrendingUp className="w-3 h-3" />}
                            {pred.message}
                          </span>
                        )}
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          sub.isShortage ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {sub.percentage}%
                        </span>
                      </div>
                    </div>
                    <div className="relative w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`h-2.5 rounded-full transition-all ${sub.isShortage ? 'bg-amber-500' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.min(100, sub.percentage)}%` }}
                      ></div>
                      {/* 75% threshold marker */}
                      <div
                        title="75% minimum requirement"
                        className="absolute top-0 bottom-0 w-0.5 bg-slate-700/70"
                        style={{ left: '75%' }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Camera QR Scanner Modal */}
          {scannerOpen && (
            <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Camera className="w-4 h-4 text-indigo-600" />
                    Scan Faculty QR Code
                  </h3>
                  <button onClick={stopScanner} className="text-slate-400 hover:text-slate-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div id="scms-qr-reader" className="w-full rounded-xl overflow-hidden bg-slate-950 min-h-[260px]" />
                <p className="text-[11px] text-slate-500 text-center mt-3">
                  Point your camera at the rotating QR displayed by your faculty member.
                </p>
              </div>
            </div>
          )}
        </div>
      ) : facultyTab === 'qr' ? (
        /* FACULTY LIVE QR SESSION VIEW */
        <div className="space-y-5">
          {qrBanner && (
            <div className="p-3.5 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200 flex items-center justify-between">
              <span>{qrBanner}</span>
              <button onClick={() => setQrBanner('')} className="text-indigo-500 hover:text-indigo-800">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {!activeSession ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="max-w-xl mx-auto text-center">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
                  <QrCode className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">Start Anti-Proxy QR Attendance</h3>
                <p className="text-xs text-slate-500 mt-1 mb-6">
                  Generates a cryptographically signed QR code and 6-digit PIN rotating every 20 seconds so students can&apos;t share screenshots.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left mb-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Subject</label>
                    <select
                      value={selectedSubject}
                      onChange={(e) => setSelectedSubject(e.target.value)}
                      className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold text-slate-800 focus:outline-none"
                    >
                      {SUBJECTS.map(sub => <option key={sub} value={sub}>{sub}</option>)}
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
                </div>

                <button
                  type="button"
                  onClick={handleStartQrSession}
                  disabled={sessionBusy}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-lg shadow-indigo-100 transition disabled:opacity-50"
                >
                  <Play className="w-4 h-4" />
                  {sessionBusy ? 'Starting...' : 'Start Live QR Session'}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {/* Live QR Card */}
              <div className="lg:col-span-3 bg-white p-6 rounded-2xl border border-indigo-200 shadow-md flex flex-col items-center text-center">
                <div className="w-full flex items-center justify-between mb-4">
                  <div className="text-left">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      Live Session
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900 mt-1">{activeSession.subject}</h3>
                    <p className="text-xs text-slate-500">Semester {activeSession.semester} • {activeSession.department}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => refreshActiveToken(activeSession.sessionId)}
                    title="Force refresh"
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600 transition"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 bg-white rounded-2xl border-2 border-indigo-100 shadow-inner">
                  <QRCodeSVG
                    value={activeSession.qrPayload || ''}
                    size={220}
                    level="M"
                    includeMargin={false}
                  />
                </div>

                <div className="mt-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Live 6-Digit Code</p>
                  <p className="text-4xl sm:text-5xl font-mono font-black tracking-[0.25em] text-indigo-700 mt-1 pl-[0.25em]">
                    {activeSession.code}
                  </p>
                </div>

                <div className="w-full max-w-xs mt-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Rotates in</span>
                    <span className={secondsLeft <= 5 ? 'text-rose-600 font-black' : 'text-indigo-700 font-bold'}>
                      {secondsLeft}s
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all duration-1000 ease-linear ${secondsLeft <= 5 ? 'bg-rose-500' : 'bg-indigo-600'}`}
                      style={{ width: `${countdownPct}%` }}
                    ></div>
                  </div>
                </div>

                <div className="w-full mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={markRestAbsent}
                      onChange={(e) => setMarkRestAbsent(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    Auto-mark remaining students absent
                  </label>

                  <button
                    type="button"
                    onClick={handleStopQrSession}
                    disabled={sessionBusy}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition disabled:opacity-50"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    End Session
                  </button>
                </div>
              </div>

              {/* Live Check-In Feed */}
              <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Users className="w-4 h-4 text-emerald-600" />
                      Real-Time Check-Ins
                    </h3>
                    <p className="text-[11px] text-slate-500">Updates instantly via Socket.io</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">
                    {activeSession.markedCount || 0} / {students.length}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto max-h-96 divide-y divide-slate-100">
                  {(activeSession.markedStudents || []).length > 0 ? (
                    activeSession.markedStudents.map((stu, idx) => (
                      <div key={`${stu.student}-${idx}`} className="py-3 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold text-slate-800">{stu.name}</p>
                          <p className="text-[11px] text-slate-400 font-mono">{stu.rollNo || stu.department}</p>
                        </div>
                        <div className="text-right">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                            <Check className="w-3 h-3" /> Present
                          </span>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {new Date(stu.markedAt).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-14 text-center text-xs text-slate-400">
                      <QrCode className="w-10 h-10 mx-auto mb-2 text-slate-200" />
                      Waiting for students to scan or enter the live code...
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* FACULTY MANUAL REGISTER VIEW */
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Subject</label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold text-slate-800 focus:outline-none"
              >
                {SUBJECTS.map(sub => <option key={sub} value={sub}>{sub}</option>)}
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
