import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bell, BellRing, Settings, Info, Search, Trash2, Check, BellOff, 
  CalendarPlus, CalendarX, ArrowLeftRight, CheckCheck, Clock, GraduationCap, 
  CreditCard, Wallet, Calendar, FileText, CheckCircle2, XCircle, ArrowRight
} from 'lucide-react';
import { useSystemNotifications } from '../../hooks/useSystemNotifications';
import { formatRelativeTime, parseTeacherNotification } from '../../utils/notificationUtils';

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
    if (n.message && n.message.trim() !== '') return true;
    if (n.type === 'payment' || n.type === 'homework_submit' || n.type === 'homework_draft' || n.type === 'schedule_confirm' || n.type === 'expense_reminder' || n.type === 'booking_add' || n.type === 'booking_cancel' || n.type === 'booking_change') {
      return true;
    }
    return false;
  });

  const unreadCount = filteredNotifications.filter(n => !n.read).length;

  return (
    <div className="relative" ref={menuRef}>
      {/* Trigger Button */}
      <button 
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer outline-none ${
          isOpen
            ? 'bg-sky-50 text-sky-600 border border-sky-300 shadow-sm'
            : 'bg-white text-slate-600 border border-slate-200/80 shadow-xs hover:border-slate-300 hover:text-slate-800 hover:scale-105 active:scale-95'
        }`}
        title="Trung tâm thông báo"
        aria-label="Xem thông báo hệ thống"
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
            data-no-swipe="true"
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed inset-x-3 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2.5 sm:w-[420px] max-w-[calc(100vw-24px)] bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl shadow-slate-900/15 border border-slate-200/80 overflow-hidden z-50 origin-top-right flex flex-col max-h-[calc(100dvh-5rem)] sm:max-h-[min(620px,calc(100dvh-5.5rem))]"
          >
            {/* Header */}
            <div className="flex flex-col bg-slate-50/70 border-b border-slate-100 p-3 pb-2.5">
              <div className="flex items-center justify-between px-1.5 pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center">
                    <Bell className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-black text-slate-800 tracking-tight">Notification Center</h3>
                  {unreadCount > 0 && (
                    <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-600 border border-rose-200/60">
                      {unreadCount} mới
                    </span>
                  )}
                </div>
                
                {unreadCount > 0 && bellTab === 'list' && (
                  <button 
                    onClick={onMarkAllAsRead} 
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100/80 border border-sky-200/60 px-2.5 py-1 rounded-xl transition-all cursor-pointer shadow-2xs"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Đọc tất cả</span>
                  </button>
                )}
              </div>

              {/* Segmented Tab Switcher */}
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
                  <span>Cài đặt đẩy (OS)</span>
                </button>
              </div>
            </div>

            {/* Tab: Settings */}
            {bellTab === 'settings' ? (
              <div className="p-4 overflow-y-auto overscroll-contain touch-pan-y flex-1 min-h-0 space-y-3.5 text-left">
                <div className="p-4 bg-sky-50/60 border border-sky-100 rounded-2xl">
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`p-2 rounded-xl ${permission === 'granted' ? 'bg-emerald-100 text-emerald-600' : 'bg-sky-100 text-sky-600'}`}>
                      {permission === 'granted' ? <Check className="w-5 h-5" /> : <BellRing className="w-5 h-5" />}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-800">Thông báo hệ thống (OS)</h4>
                      <p className="text-xs font-medium text-slate-500">
                        {permission === 'granted' ? 'Đã được cấp quyền' : permission === 'denied' ? 'Bị từ chối' : 'Chưa được cấp quyền'}
                      </p>
                    </div>
                  </div>
                  {permission !== 'granted' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await requestPermission();
                        if (res === 'denied') {
                          alert('Vui lòng bật quyền thông báo trong cài đặt trình duyệt của bạn.');
                        }
                      }}
                      className="w-full mt-3 py-2 bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer border-none shadow-xs"
                    >
                      Bật thông báo trên máy tính / điện thoại
                    </button>
                  )}
                </div>

                <div className="p-4 border border-slate-100 rounded-2xl space-y-2.5 bg-slate-50/50">
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Search className="w-4 h-4 text-slate-400" />
                    Thử nghiệm gửi thông báo
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    Bấm để kiểm tra thiết bị của bạn có nhận được thông báo đẩy thành công hay không.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCountdown(3)}
                    disabled={countdown !== null || permission !== 'granted'}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer border-none flex items-center justify-center gap-2"
                  >
                    {countdown !== null ? `Đang gửi sau ${countdown}s...` : 'Gửi thông báo thử nghiệm'}
                  </button>
                </div>

                {!isPwa && (
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/50 flex gap-2.5 items-start">
                    <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs font-medium text-amber-800 leading-relaxed">
                      Bạn đang mở trên trình duyệt web. <strong>Cài đặt ứng dụng PWA</strong> để luôn nhận thông báo đẩy nhanh chóng ngay cả khi đóng tab!
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* Tab: List */
              <div className="overflow-y-auto overscroll-contain touch-pan-y flex-1 min-h-0 divide-y divide-slate-100/80">
                {filteredNotifications.length === 0 ? (
                  <div className="p-10 text-center flex flex-col items-center justify-center h-full text-slate-400">
                    <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center mb-3 text-slate-400">
                      <BellOff className="w-7 h-7" />
                    </div>
                    <p className="text-sm font-bold text-slate-600">Không có thông báo mới</p>
                    <p className="text-xs mt-1 text-slate-400 font-medium">Bạn đã cập nhật tất cả thông tin mới nhất.</p>
                  </div>
                ) : (
                  <AnimatePresence>
                    {filteredNotifications.map((n) => {
                      const parsed = parseTeacherNotification(n);
                      const isUnread = !n.read;

                      const getCategoryIcon = () => {
                        if (parsed.category === 'homework_submit') {
                          return (
                            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-xs">
                              <GraduationCap className="w-5 h-5" />
                            </div>
                          );
                        }
                        if (parsed.category === 'homework_draft') {
                          return (
                            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-xs">
                              <FileText className="w-5 h-5" />
                            </div>
                          );
                        }
                        if (parsed.category === 'payment') {
                          return (
                            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-xs">
                              <CreditCard className="w-5 h-5" />
                            </div>
                          );
                        }
                        if (n.type === 'booking_add') {
                          return (
                            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center shadow-xs">
                              <CalendarPlus className="w-5 h-5" />
                            </div>
                          );
                        }
                        if (n.type === 'booking_cancel') {
                          return (
                            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-rose-400 to-red-500 text-white flex items-center justify-center shadow-xs">
                              <CalendarX className="w-5 h-5" />
                            </div>
                          );
                        }
                        if (n.type === 'booking_change') {
                          return (
                            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-indigo-400 to-sky-500 text-white flex items-center justify-center shadow-xs">
                              <ArrowLeftRight className="w-5 h-5" />
                            </div>
                          );
                        }
                        if (parsed.category === 'expense') {
                          return (
                            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-rose-400 to-pink-500 text-white flex items-center justify-center shadow-xs">
                              <Wallet className="w-5 h-5" />
                            </div>
                          );
                        }
                        return (
                          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-500 text-white flex items-center justify-center shadow-xs">
                            <Bell className="w-5 h-5" />
                          </div>
                        );
                      };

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
                            if (isUnread) onMarkAsRead(n.id);
                            if (onNotificationClick) onNotificationClick(n);
                            setIsOpen(false);
                          }}
                        >
                          <div className="flex items-start gap-3">
                            {/* Rich Icon */}
                            <div className="shrink-0 mt-0.5">
                              {getCategoryIcon()}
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

                              {/* Summary / Text */}
                              <p className="text-xs text-slate-600 font-medium leading-relaxed">
                                {parsed.summaryText}
                              </p>

                              {/* Topic highlight box if available */}
                              {parsed.topic && parsed.category === 'homework_submit' && (
                                <div className="mt-2 p-2 rounded-xl bg-indigo-50/60 border border-indigo-100/70 flex items-center justify-between text-xs">
                                  <span className="font-bold text-indigo-950 truncate">
                                    {parsed.topic}
                                  </span>
                                  <span className="text-[10px] font-bold text-indigo-600 shrink-0 ml-2 flex items-center gap-0.5">
                                    Xem bài <ArrowRight className="w-3 h-3" />
                                  </span>
                                </div>
                              )}

                              {/* Action buttons for pending payment reports */}
                              {n.status === 'pending' && n.type === 'payment' && (
                                <div className="flex items-center gap-2 mt-3">
                                  <button
                                    type="button"
                                    onClick={(e) => { 
                                      e.stopPropagation(); 
                                      onConfirm(n); 
                                    }}
                                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer border-none shadow-xs"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Xác nhận</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => { 
                                      e.stopPropagation(); 
                                      onDelete(n); 
                                    }}
                                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer border-none"
                                  >
                                    <XCircle className="w-3.5 h-3.5 text-slate-400" />
                                    <span>Bỏ qua</span>
                                  </button>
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
                              onDeleteNotificationDoc(n.id);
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
