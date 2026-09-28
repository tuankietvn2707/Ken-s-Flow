import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { History, Smartphone, Bell, Lock, LogOut, Volume2, Palette, Archive, Rocket, BookOpen } from 'lucide-react';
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
  onOpenAppUpdate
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
  onOpenAppUpdate?: () => void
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
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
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
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute right-0 mt-2 w-72 bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden z-50 origin-top-right"
          >
            <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex items-center gap-3">
              {user?.photoURL && !imgError ? (
                <img 
                  src={user.photoURL} 
                  alt={user.displayName || 'Avatar'} 
                  className="w-10 h-10 rounded-full object-cover border border-slate-200" 
                  onError={() => setImgError(true)}
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 text-white font-bold flex items-center justify-center border border-slate-200">
                  {firstLetter}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Account</p>
                <p className="text-sm font-bold text-sky-900 truncate" title={user?.email || ''}>
                  {user?.displayName || user?.email?.split('@')[0]}
                </p>
                <p className="text-xs text-slate-500 truncate" title={user?.email || ''}>
                  {user?.email}
                </p>
              </div>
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
                Activity History
              </button>
              {onOpenArchive && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenArchive();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-600 rounded-xl transition-colors cursor-pointer border-none bg-transparent"
                >
                  <div className="p-1.5 bg-indigo-100 rounded-lg text-indigo-500"><Archive className="w-4 h-4" /></div>
                  Class Archive
                </button>
              )}

              {onOpenHomeworkArchive && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenHomeworkArchive();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-amber-600 rounded-xl transition-colors cursor-pointer border-none bg-transparent"
                >
                  <div className="p-1.5 bg-amber-100 rounded-lg text-amber-600"><BookOpen className="w-4 h-4" /></div>
                  Homework Archive
                </button>
              )}
              
              {onShowInstallGuide && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onShowInstallGuide();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-600 rounded-xl transition-colors cursor-pointer border-none bg-transparent"
                >
                  <div className="p-1.5 bg-slate-100 rounded-lg text-slate-500"><Smartphone className="w-4 h-4" /></div>
                  App Install Guide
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
                  Notification Settings
                </button>
              )}

              {onOpenSoundSettings && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenSoundSettings();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-600 rounded-xl transition-colors cursor-pointer border-none bg-transparent"
                >
                  <div className="p-1.5 bg-amber-100 rounded-lg text-amber-600"><Volume2 className="w-4 h-4" /></div>
                  Sound Effects Settings
                </button>
              )}

              {onOpenThemeSettings && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenThemeSettings();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-red-50 hover:text-red-600 rounded-xl transition-colors cursor-pointer border-none bg-transparent"
                >
                  <div className="p-1.5 bg-red-100 rounded-lg text-red-600"><Palette className="w-4 h-4" /></div>
                  Theme Store & Settings
                </button>
              )}

              {onOpenAppUpdate && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenAppUpdate();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-sky-700 hover:bg-sky-50 hover:text-sky-800 rounded-xl transition-colors cursor-pointer border-none bg-sky-50/60 my-0.5"
                >
                  <div className="p-1.5 bg-gradient-to-br from-sky-400 to-indigo-500 rounded-lg text-white shadow-xs"><Rocket className="w-4 h-4" /></div>
                  App Update Announcement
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
                Set Password (Email Login)
              </button>
            </div>

            <div className="p-2 border-t border-slate-100">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer border-none bg-transparent"
              >
                <div className="p-1.5 bg-rose-100 rounded-lg text-rose-500"><LogOut className="w-4 h-4" /></div>
                Log Out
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
