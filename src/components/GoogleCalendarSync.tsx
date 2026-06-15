import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Calendar as CalendarIcon, RefreshCw, Clock, ExternalLink } from 'lucide-react';
import { getCachedAccessToken, auth, calendarGoogleProvider, setCachedAccessToken, setSigningIn } from '../firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';

interface CalendarEvent {
  id: string;
  summary: string;
  start: {
    dateTime?: string;
    date?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
  };
  htmlLink: string;
}

export default function GoogleCalendarSync() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [accessToken, setAccessToken] = useState<string | null>(getCachedAccessToken());

  const fetchEvents = async () => {
    if (!accessToken) return;
    setLoading(true);
    setError('');
    try {
      const timeMin = new Date().toISOString();
      const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${timeMin}&maxResults=5&orderBy=startTime&singleEvents=true`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) {
        const errText = await res.text();
        console.error('Calendar API Error:', res.status, errText);
        if (res.status === 401 || res.status === 403) {
          setAccessToken(null);
          setCachedAccessToken(null);
          throw new Error('Bạn cần đăng nhập lại và cấp quyền truy cập Lịch. Nếu đã cấp quyền mà vẫn lỗi, hãy đảm bảo bạn đã BẬT "Google Calendar API" trong Google Cloud Console dự án Firebase của bạn.');
        }
        throw new Error('Lỗi đồng bộ dữ liệu: ' + res.status);
      }
      const data = await res.json();
      setEvents(data.items || []);
    } catch (err: any) {
      console.error(err);
      setError('Could not sync calendar events.');
    } finally {
      setLoading(false);
    }
  };

  const handleConnectGoogle = async () => {
    setLoading(true);
    setSigningIn(true);
    try {
      const result = await signInWithPopup(auth, calendarGoogleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setCachedAccessToken(credential.accessToken);
        setAccessToken(credential.accessToken);
      }
    } catch (err: any) {
      console.error('Login error:', err);
      if (err.code === 'auth/unauthorized-domain') {
        setError('Lỗi: Tên miền này chưa được thêm vào Firebase Authorized Domains. Vui lòng vào Firebase Console -> Authentication -> Settings -> Authorized domains và thêm tên miền hiện tại của bạn.');
      } else if (err.code === 'auth/popup-closed-by-user') {
        setError('Bạn đã đóng cửa sổ đăng nhập. Vui lòng thử lại.');
      } else if (err.code === 'auth/popup-blocked') {
        setError('Cửa sổ đăng nhập bị trình duyệt chặn. Vui lòng kiểm tra cài đặt trình duyệt và cho phép popup cho trang web này.');
      } else {
        setError(err.message || 'Không thể kết nối với Google.');
      }
    } finally {
      setLoading(false);
      setSigningIn(false);
    }
  };

  useEffect(() => {
    // Check if token becomes available
    const checkToken = () => {
      const token = getCachedAccessToken();
      if (token && token !== accessToken) {
        setAccessToken(token);
      }
    };
    const interval = setInterval(checkToken, 2000);
    return () => clearInterval(interval);
  }, [accessToken]);

  useEffect(() => {
    if (accessToken) {
      fetchEvents();
    }
  }, [accessToken]);

  if (!accessToken) {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-8 flex flex-col gap-4"
      >
        <div className="bg-gradient-to-br from-indigo-50/70 to-purple-50/70 backdrop-blur-md rounded-[24px] p-6 lg:p-8 border border-white shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="bg-white p-3 rounded-2xl shadow-sm">
              <CalendarIcon className="w-6 h-6 text-indigo-500" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Đồng bộ Google Calendar</h3>
              <p className="text-slate-500 text-sm mt-1">Kết nối tài khoản Google để tự động đồng bộ lịch học của bạn.</p>
            </div>
          </div>
          <button
            onClick={handleConnectGoogle}
            disabled={loading}
            className="shrink-0 flex items-center justify-center gap-2.5 bg-white hover:bg-slate-50 text-slate-700 font-semibold px-6 py-3 rounded-2xl border border-slate-200/80 shadow-[0_4px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_16px_rgba(14,165,233,0.1)] transition-all disabled:opacity-50"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            {loading ? 'Đang kết nối...' : 'Tiếp tục với Google'}
          </button>
        </div>
        {error && (
          <div className="bg-rose-50 text-rose-600 px-4 py-3 rounded-xl text-sm border border-rose-100">
            {error}
          </div>
        )}
      </motion.div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-8 bg-white/80 backdrop-blur-xl border border-indigo-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-[24px] overflow-hidden"
    >
      <div className="p-6 border-b border-indigo-50 flex items-center justify-between bg-gradient-to-r from-indigo-50/50 to-transparent">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-100 text-indigo-600 p-2 rounded-xl">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 tracking-tight">Lịch sắp tới</h3>
        </div>
        <button 
          onClick={fetchEvents}
          disabled={loading}
          className="flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700 bg-white px-3 py-1.5 rounded-lg border border-indigo-100 shadow-sm transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Đồng bộ
        </button>
      </div>

      <div className="p-6">
        {loading && events.length === 0 ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : error ? (
          <div className="text-center py-6">
            <p className="text-rose-500 font-medium bg-rose-50 inline-block px-4 py-2 rounded-lg">{error}</p>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-10 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
            <p className="text-slate-500 font-medium">Không có sự kiện sắp tới nào trong Google Calendar của bạn.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {events.map((event) => {
              const startStr = event.start.dateTime || event.start.date;
              const dateObj = startStr ? new Date(startStr) : new Date();
              
              const isAllDay = !event.start.dateTime;
              
              return (
                <a 
                  key={event.id}
                  href={event.htmlLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block bg-white border border-slate-100 hover:border-indigo-200 shadow-sm hover:shadow-md rounded-[16px] p-5 transition-all duration-300 relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-[20px] -mr-8 -mt-8 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <div className="relative z-10">
                    <h4 className="font-bold text-slate-800 line-clamp-1 group-hover:text-indigo-600 transition-colors">
                      {event.summary || '(No Title)'}
                    </h4>
                    <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                      <Clock className="w-4 h-4 text-indigo-400" />
                      <span className="font-medium">
                        {dateObj.toLocaleDateString('vi-VN', { weekday: 'short', month: 'short', day: 'numeric' })}
                        {!isAllDay && ` • ${dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`}
                      </span>
                    </div>
                  </div>
                  <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
                    <ExternalLink className="w-4 h-4 text-indigo-300" />
                  </div>
                </a>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
}
