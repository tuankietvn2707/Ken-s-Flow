import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { History, Smartphone, Bell, Lock, LogOut } from 'lucide-react';
import { SetPasswordModal } from '../auth/SetPasswordModal';

export function UserMenu({ user, handleLogout, onViewHistory, onShowInstallGuide, onOpenNotificationSettings }: { user: any, handleLogout: () => void, onViewHistory: () => void, onShowInstallGuide?: () => void, onOpenNotificationSettings?: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const firstLetter = user?.email ? user.email.charAt(0).toUpperCase() : 'U';

  return (
    <div className="relative" ref={menuRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 text-white font-bold flex items-center justify-center shadow-lg hover:shadow-xl transition-all hover:scale-105 active:scale-95 border-2 border-white/50 cursor-pointer"
        title={user?.email || ''}
      >
        {firstLetter}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute right-0 mt-2 w-72 bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden z-50 origin-top-right"
          >
            <div className="p-4 bg-slate-50/50 border-b border-slate-100">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Tài khoản</p>
              <p className="text-sm font-semibold text-sky-900 truncate px-2" title={user?.email || ''}>
                {user?.email}
              </p>
            </div>

            <div className="p-2 space-y-1">
              <button
                onClick={() => {
                  setIsOpen(false);
                  onViewHistory();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-600 rounded-xl transition-colors cursor-pointer border-none bg-transparent"
              >
                <div className="p-1.5 bg-slate-100 rounded-lg text-slate-500"><History className="w-4 h-4" /></div>
                Nhật ký hoạt động
              </button>
              
              {onShowInstallGuide && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onShowInstallGuide();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-600 rounded-xl transition-colors cursor-pointer border-none bg-transparent"
                >
                  <div className="p-1.5 bg-slate-100 rounded-lg text-slate-500"><Smartphone className="w-4 h-4" /></div>
                  Hướng dẫn cài đặt App
                </button>
              )}

              {onOpenNotificationSettings && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenNotificationSettings();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-600 rounded-xl transition-colors cursor-pointer border-none bg-transparent"
                >
                  <div className="p-1.5 bg-slate-100 rounded-lg text-slate-500"><Bell className="w-4 h-4" /></div>
                  Cài đặt thông báo
                </button>
              )}

              <button
                onClick={() => {
                  setIsOpen(false);
                  setShowPasswordModal(true);
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-600 rounded-xl transition-colors cursor-pointer border-none bg-transparent"
              >
                <div className="p-1.5 bg-slate-100 rounded-lg text-slate-500"><Lock className="w-4 h-4" /></div>
                Đặt mật khẩu (Email Login)
              </button>
            </div>

            <div className="p-2 border-t border-slate-100">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer border-none bg-transparent"
              >
                <div className="p-1.5 bg-rose-100 rounded-lg text-rose-500"><LogOut className="w-4 h-4" /></div>
                Đăng xuất
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPasswordModal && user && (
          <SetPasswordModal user={user} onClose={() => setShowPasswordModal(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
