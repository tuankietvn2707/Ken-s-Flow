import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bell, Check, BellOff, Trash2, Smartphone, Settings, BellRing, Info, 
  CheckCheck, Clock, Award, BookOpen, ArrowRight, CreditCard, CalendarCheck, Sparkles 
} from 'lucide-react';
import { collection, query, orderBy, limit, onSnapshot, doc, writeBatch, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useSystemNotifications } from '../../hooks/useSystemNotifications';
import { triggerSuccessToast } from '../ui/WaterDropletToast';
import { formatRelativeTime, parseStudentNotification } from '../../utils/notificationUtils';

export function StudentNotificationBell({ 
  tutorId, 
  studentId, 
  onNavigateToHomework 
}: { 
  tutorId: string; 
  studentId: string; 
  onNavigateToHomework?: (classId: string) => void;
}) {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [bellTab, setBellTab] = useState<'list' | 'settings'>('list');
  const { permission, isPwa, requestPermission, sendTestNotification } = useSystemNotifications();
  
  useEffect(() => {
    if (!tutorId || !studentId) return;
    const notificationsRef = collection(db, `users/${tutorId}/students/${studentId}/notifications`);
    const q = query(notificationsRef, orderBy('timestamp', 'desc'), limit(30));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notifs: any[] = [];
      snapshot.forEach((doc) => {
        notifs.push({ id: doc.id, ...doc.data() });
      });
      setNotifications(notifs);
    });
    
    return () => unsubscribe();
  }, [tutorId, studentId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id: string) => {
    try {
      const batch = writeBatch(db);
      const ref = doc(db, `users/${tutorId}/students/${studentId}/notifications`, id);
      batch.update(ref, { read: true });
      await batch.commit();
    } catch (e) {
      console.error('Error marking notification as read:', e);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const unreadList = notifications.filter(n => !n.read);
      if (unreadList.length === 0) return;
      
      const batch = writeBatch(db);
      unreadList.forEach(n => {
        const ref = doc(db, `users/${tutorId}/students/${studentId}/notifications`, n.id);
        batch.update(ref, { read: true });
      });
      await batch.commit();
      triggerSuccessToast('Đã đánh dấu tất cả thông báo là đã đọc!', { title: 'Thông báo' });
    } catch (e) {
      console.error('Error marking all as read:', e);
    }
  };

  const handleDeleteNotificationDoc = async (id: string) => {
    try {
      await deleteDoc(doc(db, `users/${tutorId}/students/${studentId}/notifications`, id));
    } catch (e) {
      console.error('Error deleting notification:', e);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="relative" ref={menuRef}>
      {/* Bell Trigger Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer outline-none ${
          isOpen
            ? 'bg-sky-50 text-sky-600 border border-sky-300 shadow-sm'
            : 'bg-white text-slate-600 border border-slate-200/80 shadow-xs hover:border-slate-300 hover:text-slate-800 hover:scale-105 active:scale-95'
        }`}
        title="Thông báo"
        aria-label="Xem thông báo"
      >
        <Bell className={`w-5 h-5 ${unreadCount > 0 ? 'text-sky-600' : ''}`} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-rose-500 text-[9px] font-black text-white items-center justify-center shadow-xs">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          </span>
        )}
      </button>

      {/* Pop-up Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed inset-x-3 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2.5 sm:w-[420px] max-w-[calc(100vw-24px)] bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl shadow-slate-900/15 border border-slate-200/80 overflow-hidden z-50 origin-top-right flex flex-col max-h-[85vh] sm:max-h-[620px]"
          >
            {/* Header */}
            <div className="flex flex-col bg-slate-50/70 border-b border-slate-100 p-3 pb-2.5">
              <div className="flex items-center justify-between px-1.5 pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center">
                    <Bell className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-black text-slate-800 tracking-tight">Thông báo</h3>
                  {unreadCount > 0 && (
                    <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-600 border border-rose-200/60">
                      {unreadCount} mới
                    </span>
                  )}
                </div>
                
                {unreadCount > 0 && bellTab === 'list' && (
                  <button 
                    onClick={handleMarkAllAsRead} 
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100/80 border border-sky-200/60 px-2.5 py-1 rounded-xl transition-all cursor-pointer shadow-2xs"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Đọc tất cả</span>
                  </button>
                )}
              </div>

              {/* Modern Segmented Tab Switcher */}
              <div className="flex bg-slate-200/60 p-1 rounded-2xl gap-1">
                <button
                  type="button"
                  onClick={() => setBellTab('list')}
                  className={`flex-1 flex items-center justify-center gap-2 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer border-none ${
                    bellTab === 'list' 
                      ? 'bg-white text-sky-700 shadow-xs' 
                      : 'bg-transparent text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5" /> 
                  <span>Thông báo</span>
                  {unreadCount > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setBellTab('settings')}
                  className={`flex-1 flex items-center justify-center gap-2 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer border-none ${
                    bellTab === 'settings' 
                      ? 'bg-white text-sky-700 shadow-xs' 
                      : 'bg-transparent text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" /> 
                  <span>Cài đặt thông báo</span>
                </button>
              </div>
            </div>

            {/* Tab: Settings */}
            {bellTab === 'settings' ? (
              <div className="p-4 overflow-y-auto flex-1 text-left space-y-3.5">
                <div className="p-4 bg-sky-50/60 border border-sky-100 rounded-2xl">
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`p-2 rounded-xl ${permission === 'granted' ? 'bg-emerald-100 text-emerald-600' : 'bg-sky-100 text-sky-600'}`}>
                      {permission === 'granted' ? <Check className="w-5 h-5" /> : <BellRing className="w-5 h-5" />}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-800">Quyền thông báo hệ thống</h4>
                      <p className="text-xs font-medium text-slate-500">
                        {permission === 'granted' ? 'Đã được cấp quyền nhận thông báo' : permission === 'denied' ? 'Bị từ chối' : 'Chưa được cấp quyền'}
                      </p>
                    </div>
                  </div>
                  {permission !== 'granted' && (
                    <button
                      onClick={async () => {
                        const res = await requestPermission();
                        if (res === 'denied') {
                          triggerSuccessToast('Vui lòng bật quyền thông báo trong cài đặt trình duyệt của bạn.', {
                            title: 'Cài đặt thông báo'
                          });
                        } else if (res === 'granted') {
                          sendTestNotification();
                          triggerSuccessToast('Đã gửi thông báo thử nghiệm thành công!', {
                            title: 'Thông báo thử nghiệm'
                          });
                        }
                      }}
                      className="w-full mt-3 py-2 bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer border-none shadow-xs"
                    >
                      Bật thông báo ngay
                    </button>
                  )}
                </div>

                <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl space-y-2">
                  <h4 className="text-xs font-black text-indigo-950 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-indigo-500" />
                    KÍCH HOẠT THÔNG BÁO TRÊN IPHONE / IPAD
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    Hệ điều hành iOS (iPhone/iPad) yêu cầu ứng dụng Web (PWA) <strong className="text-slate-800">phải cấp quyền thông báo một lần</strong> để mở khóa tính năng đẩy thông báo trong nền.
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    Sau khi bấm <strong className="text-indigo-600">"Bật thông báo"</strong> và chọn <strong className="text-emerald-600">Cho phép (Allow)</strong>, máy sẽ tự động tích hợp thông báo vào màn hình khóa và Trung tâm thông báo của điện thoại!
                  </p>
                </div>

                {!isPwa && (
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/50 flex gap-2.5 items-start">
                    <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs font-medium text-amber-800 leading-relaxed">
                      Bạn đang mở trên trình duyệt web. Hãy bấm biểu tượng Chia sẻ rồi chọn <strong>"Thêm vào MH chính" (Add to Home Screen)</strong> để nhận thông báo tức thời ngay cả khi đã đóng ứng dụng!
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* Tab: List */
              <div className="overflow-y-auto flex-1 max-h-[60vh] divide-y divide-slate-100/80">
                {notifications.length === 0 ? (
                  <div className="p-10 text-center flex flex-col items-center justify-center h-full text-slate-400">
                    <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center mb-3 text-slate-400">
                      <BellOff className="w-7 h-7" />
                    </div>
                    <p className="text-sm font-bold text-slate-600">Không có thông báo mới</p>
                    <p className="text-xs mt-1 text-slate-400 font-medium">Bạn đã cập nhật tất cả thông tin mới nhất.</p>
                  </div>
                ) : (
                  <AnimatePresence>
                    {notifications.map((n) => {
                      const parsed = parseStudentNotification(n);
                      const isUnread = !n.read;

                      return (
                        <motion.div
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 20 }}
                          key={n.id}
                          className={`p-3.5 sm:p-4 transition-all group relative cursor-pointer ${
                            isUnread 
                              ? 'bg-sky-50/40 hover:bg-sky-50/70 border-l-[3.5px] border-l-sky-500' 
                              : 'hover:bg-slate-50/80 border-l-[3.5px] border-l-transparent opacity-85 hover:opacity-100'
                          }`}
                          onClick={() => {
                            if (isUnread) handleMarkAsRead(n.id);
                            if (parsed.classId && onNavigateToHomework) {
                              onNavigateToHomework(parsed.classId);
                            }
                            setIsOpen(false);
                          }}
                        >
                          <div className="flex items-start gap-3">
                            {/* Rich Icon Badge */}
                            <div className="shrink-0 mt-0.5">
                              {parsed.category === 'grade' ? (
                                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center shadow-xs">
                                  <Award className="w-5 h-5" />
                                </div>
                              ) : parsed.category === 'homework' ? (
                                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-xs">
                                  <BookOpen className="w-5 h-5" />
                                </div>
                              ) : parsed.category === 'payment' ? (
                                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-rose-400 to-pink-500 text-white flex items-center justify-center shadow-xs">
                                  <CreditCard className="w-5 h-5" />
                                </div>
                              ) : parsed.category === 'booking' ? (
                                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-500 text-white flex items-center justify-center shadow-xs">
                                  <CalendarCheck className="w-5 h-5" />
                                </div>
                              ) : (
                                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-500 text-white flex items-center justify-center shadow-xs">
                                  <Bell className="w-5 h-5" />
                                </div>
                              )}
                            </div>

                            {/* Content Body */}
                            <div className="flex-1 min-w-0 pr-6 text-left">
                              {/* Title & Badge */}
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <h4 className={`text-sm tracking-tight ${isUnread ? 'text-slate-900 font-extrabold' : 'text-slate-700 font-bold'}`}>
                                  {parsed.title}
                                </h4>
                                {parsed.badgeText && (
                                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border shadow-2xs ${parsed.badgeColor || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                                    {parsed.badgeText}
                                  </span>
                                )}
                              </div>

                              {/* Subtitle / Context */}
                              {parsed.subtitle && (
                                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                                  {parsed.subtitle}
                                </p>
                              )}

                              {/* Highlight box for Homework Topic */}
                              {parsed.highlightText && (
                                <div className="mt-2 p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-100 flex items-center justify-between gap-2 group/topic">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                    <span className="text-xs font-black text-indigo-900 truncate">
                                      {parsed.highlightText}
                                    </span>
                                  </div>
                                  <span className="shrink-0 text-[10px] font-bold text-indigo-600 flex items-center gap-1 group-hover/topic:translate-x-0.5 transition-transform">
                                    Làm bài <ArrowRight className="w-3 h-3" />
                                  </span>
                                </div>
                              )}

                              {/* Comment box for Feedback */}
                              {parsed.comment && (
                                <div className="mt-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-700 font-medium leading-relaxed italic relative">
                                  <div className="text-[10px] uppercase font-bold text-slate-400 not-italic mb-0.5">Lời nhận xét:</div>
                                  "{parsed.comment}"
                                </div>
                              )}

                              {/* Time Footer */}
                              <div className="flex items-center gap-1.5 mt-2 text-[11px] text-slate-400 font-medium">
                                <Clock className="w-3 h-3 text-slate-300" />
                                <span>{formatRelativeTime(n.timestamp)}</span>
                                {isUnread && (
                                  <>
                                    <span>·</span>
                                    <span className="text-sky-600 font-bold">Chưa đọc</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Quick Delete Trash Button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteNotificationDoc(n.id);
                            }}
                            className="absolute right-3 top-3.5 p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100 cursor-pointer border-none bg-transparent"
                            title="Xóa thông báo này"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
