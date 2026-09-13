import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, BellRing, Settings, Info, Search, Trash2, Check, BellOff, CalendarPlus, CalendarX, ArrowLeftRight } from 'lucide-react';
import { useSystemNotifications } from '../../hooks/useSystemNotifications';

export function NotificationMenu({ 
  notifications, 
  onConfirm, 
  onDelete, 
  onMarkAsRead,
  onMarkAllAsRead,
  onDeleteNotificationDoc,
  students, 
  classes,
  onNotificationClick
}: { 
  notifications: any[], 
  onConfirm: (notification: any) => Promise<void>, 
  onDelete: (notification: any) => Promise<void>, 
  onMarkAsRead: (id: string) => Promise<void>,
  onMarkAllAsRead: () => Promise<void>,
  onDeleteNotificationDoc: (id: string) => Promise<void>,
  students: any[], 
  classes: any[],
  onNotificationClick?: (notification: any) => void
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  
  const { permission, isSupported, isPwa, requestPermission, sendNotification, sendTestNotification } = useSystemNotifications();
  const [bellTab, setBellTab] = useState<'list' | 'settings'>('list');
  const [countdown, setCountdown] = useState<number | null>(null);

  const prevIdsRef = useRef<Set<string>>(new Set());
  const isFirstLoadRef = useRef(true);

  useEffect(() => {
    if (!isFirstLoadRef.current) {
      notifications.forEach(n => {
        if (!n.read && !prevIdsRef.current.has(n.id)) {
          const isRecent = n.timestamp && (Date.now() - new Date(n.timestamp).getTime() < 120000); 
          if (isRecent) {
            let title = 'TutorFlow - Cập nhật mới 🔔';
            let msg = n.message || 'Bạn nhận được một thông báo mới.';
            if (n.type === 'payment') {
              title = 'TutorFlow - Báo học phí 💳';
              msg = `${n.studentName || 'Học viên'} đã báo hoàn tất học phí.`;
            } else if (n.type === 'homework_submit') {
              title = 'TutorFlow - Đã nộp bài tập 📚';
              msg = `${n.studentName || 'Học viên'} vừa tải lên một bài nộp mới.`;
            } else if (n.type === 'schedule_confirm') {
              title = 'TutorFlow - Trạng thái buổi học 📆';
              msg = `${n.studentName || 'Học viên'} đã phản hồi lời mời buổi học.`;
            } else if (n.type === 'expense_reminder') {
              title = 'TutorFlow - Nhắc nhở chi tiêu 💳';
              msg = n.message || 'Đã đến giờ cập nhật chi tiêu của bạn! Nhấn vào đây để mở trang Quản lý chi tiêu.';
            }
            sendNotification(title, msg);
          }
        }
      });
    } else if (notifications.length > 0) {
      isFirstLoadRef.current = false;
    }
    prevIdsRef.current = new Set(notifications.map(n => n.id));
  }, [notifications, sendNotification]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown !== null && countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    } else if (countdown === 0) {
      sendTestNotification();
      setCountdown(null);
    }
    return () => clearTimeout(timer);
  }, [countdown, sendTestNotification]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredNotifications = notifications.filter(n => {
    // If it has a non-empty message, it is valid
    if (n.message && n.message.trim() !== '') return true;
    // If it has a valid type that we can construct a message for, it is valid
    if (n.type === 'payment' || n.type === 'homework_submit' || n.type === 'homework_draft' || n.type === 'schedule_confirm' || n.type === 'expense_reminder' || n.type === 'booking_add' || n.type === 'booking_cancel' || n.type === 'booking_change') {
      return true;
    }
    // Otherwise, filter it out (do not display / hide)
    return false;
  });

  const unreadCount = filteredNotifications.filter(n => !n.read).length;

  return (
    <div className="relative" ref={menuRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-10 h-10 rounded-full bg-white text-slate-500 font-bold flex items-center justify-center shadow-sm hover:shadow-md transition-all hover:scale-105 active:scale-95 border border-slate-200 cursor-pointer"
      >
        <Bell className={`w-5 h-5 ${unreadCount > 0 ? 'text-sky-500' : ''}`} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-rose-500 text-[9px] font-bold text-white items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute right-[-50px] mt-2 w-80 sm:w-96 bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden z-50 origin-top-right flex flex-col max-h-[85vh] sm:max-h-[600px]"
          >
            <div className="flex flex-col bg-slate-50/50 border-b border-slate-100 p-2">
              <div className="flex items-center justify-between px-3 py-2">
                <h3 className="text-sm font-bold text-slate-800">Notification Center</h3>
                {unreadCount > 0 && bellTab === 'list' && (
                  <button onClick={onMarkAllAsRead} className="text-xs font-bold text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 px-2 py-1 rounded-lg transition-colors cursor-pointer border-none">
                    Mark all as read
                  </button>
                )}
              </div>
              <div className="flex bg-slate-200/50 p-1 rounded-xl mx-2 mb-1">
                <button
                  onClick={() => setBellTab('list')}
                  className={`flex-1 flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer border-none ${bellTab === 'list' ? 'bg-white text-sky-700 shadow-sm' : 'bg-transparent text-slate-500 hover:text-slate-700'}`}
                >
                  <Bell className="w-3.5 h-3.5" /> Notifications
                </button>
                <button
                  onClick={() => setBellTab('settings')}
                  className={`flex-1 flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer border-none ${bellTab === 'settings' ? 'bg-white text-sky-700 shadow-sm' : 'bg-transparent text-slate-500 hover:text-slate-700'}`}
                >
                  <Settings className="w-3.5 h-3.5" /> OS Settings
                </button>
              </div>
            </div>

            {bellTab === 'settings' ? (
              <div className="p-4 overflow-y-auto flex-1">
                <div className="space-y-4">
                  <div className="p-4 bg-sky-50/50 border border-sky-100 rounded-2xl">
                    <div className="flex items-center gap-3 mb-2">
                      <div className={`p-2 rounded-xl ${permission === 'granted' ? 'bg-emerald-100 text-emerald-600' : 'bg-sky-100 text-sky-600'}`}>
                        {permission === 'granted' ? <Check className="w-5 h-5" /> : <BellRing className="w-5 h-5" />}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-800">System Notifications</h4>
                        <p className="text-xs font-medium text-slate-500">
                          {permission === 'granted' ? 'Permission Granted' : permission === 'denied' ? 'Permission Denied' : 'Not Granted'}
                        </p>
                      </div>
                    </div>
                    {permission !== 'granted' && (
                      <button
                        onClick={async () => {
                          const res = await requestPermission();
                          if (res === 'denied') {
                            alert('Please allow notification permissions in your browser settings.');
                          }
                        }}
                        className="w-full mt-3 py-2 bg-white border border-sky-200 text-sky-700 text-sm font-bold rounded-xl hover:bg-sky-50 transition-colors cursor-pointer"
                      >
                        Enable Notifications
                      </button>
                    )}
                  </div>

                  <div className="p-4 border border-slate-100 rounded-2xl space-y-3">
                    <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Search className="w-4 h-4 text-slate-400" />
                      Test Notifications
                    </h4>
                    <p className="text-xs text-slate-500 leading-relaxed font-medium">
                      Send a test push notification to ensure notifications are delivered properly.
                      Note: You must grant permission first.
                    </p>
                    <button
                      onClick={() => setCountdown(3)}
                      disabled={countdown !== null || permission !== 'granted'}
                      className="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer border-none flex items-center justify-center gap-2"
                    >
                      {countdown !== null ? `Sending in ${countdown}s...` : 'Send Test Notification'}
                    </button>
                  </div>

                  {!isPwa && (
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/50 flex gap-3 items-start">
                      <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <p className="text-xs font-medium text-amber-800 leading-relaxed">
                        You are currently using TutorFlow in a web browser. Notifications may not be received when the tab is closed. 
                        <strong> Install App (PWA)</strong> for instant notifications even when your browser is closed.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="overflow-y-auto flex-1 max-h-[60vh]">
                {filteredNotifications.length === 0 ? (
                  <div className="p-8 text-center flex flex-col items-center justify-center h-full text-slate-400">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-3">
                      <BellOff className="w-8 h-8 text-slate-300" />
                    </div>
                    <p className="text-sm font-bold text-slate-500">No new notifications</p>
                    <p className="text-xs mt-1 font-medium">You are all caught up.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-50">
                    <AnimatePresence>
                      {filteredNotifications.map((n) => {
                        const displayMessage = n.message || (() => {
                          if (n.type === 'payment') {
                            return `${n.studentName || 'Student'} reported tuition payment of ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n.amount || 0)}.`;
                          }
                          if (n.type === 'homework_submit') {
                            return `${n.studentName || 'Student'} submitted homework for topic: ${n.topic || 'General'}.`;
                          }
                          if (n.type === 'homework_draft') {
                            return `${n.studentName || 'Student'} saved draft for topic: ${n.topic || 'General'}.`;
                          }
                          if (n.type === 'schedule_confirm') {
                            return `${n.studentName || 'Student'} ${n.confirmed ? 'confirmed attendance for' : 'cancelled attendance for'} class: ${n.eventSummary || 'Class'}.`;
                          }
                          if (n.type === 'expense_reminder') {
                            return 'Time to log your daily expenses! Click to update.';
                          }
                          if (n.type === 'booking_add') {
                            return `Học viên ${n.studentName || 'Học viên'} đã đăng ký một ca học mới.`;
                          }
                          if (n.type === 'booking_cancel') {
                            return `Học viên ${n.studentName || 'Học viên'} đã hủy đăng ký một ca học.`;
                          }
                          if (n.type === 'booking_change') {
                            return `Học viên ${n.studentName || 'Học viên'} đã thay đổi lịch học.`;
                          }
                          return 'New notification.';
                        })();

                        const getNotificationBadge = () => {
                          if (n.type === 'booking_add') {
                            return (
                              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
                                <CalendarPlus className="w-4 h-4" />
                              </div>
                            );
                          }
                          if (n.type === 'booking_cancel') {
                            return (
                              <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 border border-rose-200">
                                <CalendarX className="w-4 h-4" />
                              </div>
                            );
                          }
                          if (n.type === 'booking_change') {
                            return (
                              <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 border border-indigo-200">
                                <ArrowLeftRight className="w-4 h-4" />
                              </div>
                            );
                          }
                          return null;
                        };

                        return (
                          <motion.div
                            layout
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            key={n.id}
                            className={`p-4 hover:bg-slate-50 transition-colors group relative cursor-pointer ${n.read ? 'opacity-60' : 'bg-sky-50/30'}`}
                            onClick={() => {
                              if (!n.read) onMarkAsRead(n.id);
                              if (onNotificationClick) onNotificationClick(n);
                              setIsOpen(false);
                            }}
                          >
                            <div className="flex gap-3">
                              {getNotificationBadge() ? (
                                getNotificationBadge()
                              ) : (
                                <div className="mt-1">
                                  <div className={`w-2 h-2 rounded-full ${n.read ? 'bg-transparent' : 'bg-sky-500'}`} />
                                </div>
                              )}
                              <div className="flex-1 min-w-0 pr-8">
                                <p className={`text-sm leading-snug ${n.read ? 'text-slate-600 font-medium' : 'text-slate-900 font-bold'}`}>
                                  {displayMessage}
                                </p>
                                <div className="flex items-center gap-2 mt-1">
                                  {n.type?.startsWith('booking_') && (
                                    <span className={`text-[10px] font-black px-1.5 py-0.2 rounded uppercase ${
                                      n.type === 'booking_add'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : n.type === 'booking_cancel'
                                        ? 'bg-rose-100 text-rose-800'
                                        : 'bg-indigo-100 text-indigo-800'
                                    }`}>
                                      {n.type === 'booking_add' ? 'Đặt ca' : n.type === 'booking_cancel' ? 'Hủy ca' : 'Đổi ca'}
                                    </span>
                                  )}
                                  <p className="text-xs text-slate-400 font-medium">
                                    {n.timestamp ? new Date(n.timestamp).toLocaleString('vi-VN') : 'Mới'}
                                  </p>
                                </div>
                                {n.status === 'pending' && n.type === 'payment' && (
                                  <div className="flex gap-2 mt-3">
                                    <button
                                      onClick={(e) => { e.stopPropagation(); onConfirm(n); }}
                                      className="flex-1 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer border-none"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); onDelete(n); }}
                                      className="flex-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer border-none"
                                    >
                                      Dismiss
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteNotificationDoc(n.id);
                              }}
                              className="absolute right-4 top-4 p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100 cursor-pointer border-none bg-transparent"
                              title="Delete notification"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
