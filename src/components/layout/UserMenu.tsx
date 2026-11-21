import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { History, Smartphone, Bell, Lock, LogOut, Volume2, Palette, Archive, Rocket, BookOpen, FileSpreadsheet } from 'lucide-react';
import { SetPasswordModal } from '../auth/SetPasswordModal';

export function UserMenu({ 
  user, 
  handleLogout, 
  onViewHistory, 
  onShowInstallGuide, 
  onOpenNotificationSettings,
  onOpenSoundSettings,
  onOpenThemeSettings,
  onOpenArchive,
  onOpenHomeworkArchive,
  onOpenAppUpdate,
  onOpenExportData
}: { 
  user: any, 
  handleLogout: () => void, 
  onViewHistory: () => void, 
  onShowInstallGuide?: () => void, 
  onOpenNotificationSettings?: () => void,
  onOpenSoundSettings?: () => void,
  onOpenThemeSettings?: () => void,
  onOpenArchive?: () => void,
  onOpenHomeworkArchive?: () => void,
  onOpenAppUpdate?: () => void,
  onOpenExportData?: () => void
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const [imgError, setImgError] = useState(false);
  const firstLetter = user?.email ? user.email.charAt(0).toUpperCase() : 'U';

  return (
    <div className="relative" ref={menuRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 text-white font-bold flex items-center justify-center shadow-lg hover:shadow-xl transition-all hover:scale-105 active:scale-95 border-2 border-white/50 cursor-pointer overflow-hidden"
        title={user?.email || ''}
      >
        {user?.photoURL && !imgError ? (
          <img 
            src={user.photoURL} 
            alt={user.displayName || 'Avatar'} 
            className="w-full h-full object-cover" 
            onError={() => setImgError(true)}
            referrerPolicy="no-referrer"
          />
        ) : (
          firstLetter
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            data-no-swipe="true"
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed right-3 top-[4.25rem] sm:absolute sm:right-0 sm:top-full sm:mt-2 w-[calc(100vw-24px)] max-w-[320px] sm:w-80 bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden z-50 origin-top-right select-none flex flex-col max-h-[calc(100dvh-5.5rem)]"
          >
            {/* User Profile Header */}
            <div className="shrink-0 p-4 bg-slate-50/50 border-b border-slate-100 flex items-center gap-3">
              {user?.photoURL && !imgError ? (
                <img 
                  src={user.photoURL} 
                  alt={user.displayName || 'Avatar'} 
                  className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0" 
                  onError={() => setImgError(true)}
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 text-white font-bold flex items-center justify-center border border-slate-200 shrink-0">
                  {firstLetter}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Account</p>
                <p className="text-sm font-bold text-sky-900 truncate" title={user?.displayName || user?.email?.split('@')[0]}>
                  {user?.displayName || user?.email?.split('@')[0]}
                </p>
                <p className="text-xs text-slate-500 truncate" title={user?.email || ''}>
                  {user?.email}
                </p>
              </div>
            </div>

            {/* Menu Items List */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-2 space-y-1">
              {/* Activity History */}
              <button
                onClick={() => {
                  setIsOpen(false);
                  onViewHistory();
                }}
                className="w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition-colors cursor-pointer border-none bg-transparent text-left"
              >
                <div className="w-9 h-9 rounded-xl bg-slate-100/80 text-slate-600 flex items-center justify-center shrink-0">
                  <History className="w-[18px] h-[18px] stroke-[2]" />
                </div>
                <span>Activity History</span>
              </button>

              {/* Class Archive */}
              {onOpenArchive && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenArchive();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition-colors cursor-pointer border-none bg-transparent text-left"
                >
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Archive className="w-[18px] h-[18px] stroke-[2]" />
                  </div>
                  <span>Class Archive</span>
                </button>
              )}

              {/* Homework Archive */}
              {onOpenHomeworkArchive && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenHomeworkArchive();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition-colors cursor-pointer border-none bg-transparent text-left"
                >
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <BookOpen className="w-[18px] h-[18px] stroke-[2]" />
                  </div>
                  <span>Homework Archive</span>
                </button>
              )}
              
              {/* App Install Guide */}
              {onShowInstallGuide && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onShowInstallGuide();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition-colors cursor-pointer border-none bg-transparent text-left"
                >
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                    <Smartphone className="w-[18px] h-[18px] stroke-[2]" />
                  </div>
                  <span>App Install Guide</span>
                </button>
              )}

              {/* Notification Settings */}
              {onOpenNotificationSettings && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenNotificationSettings();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition-colors cursor-pointer border-none bg-transparent text-left"
                >
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Bell className="w-[18px] h-[18px] stroke-[2]" />
                  </div>
                  <span>Notification Settings</span>
                </button>
              )}

              {/* Sound Effects Settings */}
              {onOpenSoundSettings && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenSoundSettings();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition-colors cursor-pointer border-none bg-transparent text-left"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Volume2 className="w-[18px] h-[18px] stroke-[2]" />
                  </div>
                  <span>Sound Effects Settings</span>
                </button>
              )}

              {/* Theme Store & Settings */}
              {onOpenThemeSettings && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenThemeSettings();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition-colors cursor-pointer border-none bg-transparent text-left"
                >
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                    <Palette className="w-[18px] h-[18px] stroke-[2]" />
                  </div>
                  <span>Theme Store & Settings</span>
                </button>
              )}

              {/* App Update Announcement */}
              {onOpenAppUpdate && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenAppUpdate();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition-colors cursor-pointer border-none bg-transparent text-left"
                >
                  <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                    <Rocket className="w-[18px] h-[18px] stroke-[2]" />
                  </div>
                  <span>App Update Announcement</span>
                </button>
              )}

              {/* Export All Data to Excel (Backup) */}
              {onOpenExportData && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenExportData();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 rounded-xl transition-colors cursor-pointer border-none bg-transparent text-left group"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
                    <FileSpreadsheet className="w-[18px] h-[18px] stroke-[2.2]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-slate-800 font-bold group-hover:text-emerald-800">Xuất dữ liệu Excel (Backup)</span>
                    <span className="block text-[10px] text-slate-400 font-medium">Toàn bộ học viên, lớp học, thu chi...</span>
                  </div>
                </button>
              )}

              {/* Set Password */}
              <button
                onClick={() => {
                  setIsOpen(false);
                  setShowPasswordModal(true);
                }}
                className="w-full flex items-center gap-3 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-xl transition-colors cursor-pointer border-none bg-transparent text-left"
              >
                <div className="w-9 h-9 rounded-xl bg-slate-100/80 text-slate-600 flex items-center justify-center shrink-0">
                  <Lock className="w-[18px] h-[18px] stroke-[2]" />
                </div>
                <span>Set Password (Email Login)</span>
              </button>
            </div>

            {/* Logout Section */}
            <div className="shrink-0 p-2 border-t border-slate-100 bg-white">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2 text-sm font-bold text-rose-600 hover:bg-rose-50/80 hover:text-rose-700 rounded-xl transition-colors cursor-pointer border-none bg-transparent text-left"
              >
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                  <LogOut className="w-[18px] h-[18px] stroke-[2]" />
                </div>
                <span>Log Out</span>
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
