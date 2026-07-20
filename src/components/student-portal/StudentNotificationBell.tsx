import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Check, BellOff, Trash2, Smartphone, X } from 'lucide-react';
import { collection, query, orderBy, limit, onSnapshot, doc, writeBatch, deleteDoc, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { useSystemNotifications } from '../../hooks/useSystemNotifications';

export function StudentNotificationBell({ tutorId, studentId, onNavigateToHomework }: { tutorId: string, studentId: string, onNavigateToHomework?: (classId: string) => void }) {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (!tutorId || !studentId) return;
    const notificationsRef = collection(db, `users/${tutorId}/students/${studentId}/notifications`);
    const q = query(notificationsRef, orderBy('timestamp', 'desc'), limit(20));
    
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
      console.error(e);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const batch = writeBatch(db);
      notifications.filter(n => !n.read).forEach(n => {
        const ref = doc(db, `users/${tutorId}/students/${studentId}/notifications`, n.id);
        batch.update(ref, { read: true });
      });
      await batch.commit();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteNotificationDoc = async (id: string) => {
    try {
      await deleteDoc(doc(db, `users/${tutorId}/students/${studentId}/notifications`, id));
    } catch (e) {
      console.error(e);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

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
            className="absolute right-[-40px] md:right-[-44px] mt-2 w-80 sm:w-96 bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden z-50 origin-top-right flex flex-col max-h-[85vh] sm:max-h-[600px]"
          >
            <div className="flex items-center justify-between px-4 py-3 bg-slate-50/50 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800">Thông báo</h3>
              {unreadCount > 0 && (
                <button onClick={handleMarkAllAsRead} className="text-xs font-bold text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 px-2 py-1 rounded-lg transition-colors cursor-pointer border-none">
                  Đánh dấu đã đọc tất cả
                </button>
              )}
            </div>

            <div className="overflow-y-auto flex-1 max-h-[60vh]">
              {notifications.length === 0 ? (
                <div className="p-8 text-center flex flex-col items-center justify-center h-full text-slate-400">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-3">
                    <BellOff className="w-8 h-8 text-slate-300" />
                  </div>
                  <p className="text-sm font-bold text-slate-500">Không có thông báo mới</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-50">
                  <AnimatePresence>
                    {notifications.map((n) => (
                      <motion.div
                        layout
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        key={n.id}
                        className={`p-4 hover:bg-slate-50 transition-colors group relative cursor-pointer ${n.read ? 'opacity-60' : 'bg-sky-50/30'}`}
                        onClick={() => {
                          if (!n.read) handleMarkAsRead(n.id);
                          if (n.type === 'homework_assigned' && onNavigateToHomework) {
                             onNavigateToHomework(n.classId);
                          }
                          setIsOpen(false);
                        }}
                      >
                        <div className="flex gap-3">
                          <div className="mt-1">
                            <div className={`w-2 h-2 rounded-full ${n.read ? 'bg-transparent' : 'bg-sky-500'}`} />
                          </div>
                          <div className="flex-1 min-w-0 pr-8">
                            <p className={`text-sm ${n.read ? 'text-slate-600 font-medium' : 'text-slate-900 font-bold'}`}>
                              {n.message}
                            </p>
                            <p className="text-xs text-slate-400 mt-1 font-medium">
                              {n.timestamp ? new Date(n.timestamp).toLocaleString('vi-VN') : 'Mới'}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteNotificationDoc(n.id);
                          }}
                          className="absolute right-4 top-4 p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100 cursor-pointer border-none bg-transparent"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
