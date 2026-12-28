import React, { useState, useRef } from 'react';
import { User } from 'firebase/auth';
import { motion } from 'motion/react';
import {
  Users,
  BookOpen,
  LayoutDashboard,
  Wallet,
  Banknote,
  FileText,
  CalendarCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DongSign } from '../ui/DongSign';
import { NotificationMenu } from './NotificationMenu';
import { UserMenu } from './UserMenu';
import { Student, ClassSession } from '../../types';

interface AppNavbarProps {
  user: User | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isTetTheme?: boolean;
  soundEnabled: boolean;
  toggleSound: () => void;
  notifications: any[];
  students: Student[];
  classes: ClassSession[];
  onConfirmNotificationPayment: (notification: any) => Promise<void>;
  onDeleteNotification: (notification: any) => Promise<void>;
  onMarkNotificationAsRead: (id: string) => Promise<void>;
  onMarkAllNotificationsAsRead: () => Promise<void>;
  onDeleteNotificationDoc: (id: string) => Promise<void>;
  handleLogout: () => Promise<void>;
  onViewHistory: () => void;
  onOpenArchive: () => void;
  onOpenHomeworkArchive: () => void;
  onShowInstallGuide: () => void;
  onOpenNotificationSettings: () => void;
  onOpenSoundSettings: () => void;
  onOpenThemeSettings: () => void;
  onOpenAppUpdate: () => void;
  onOpenExportData: () => void;
}

const DESKTOP_TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'classes', label: 'Classes & Services', icon: BookOpen },
  { id: 'homework', label: 'Homework', icon: FileText },
  { id: 'booking', label: 'Bookings', icon: CalendarCheck },
  { id: 'finances', label: 'Finances', icon: DongSign },
  { id: 'salary', label: 'Salary', icon: Banknote },
];

export const AppNavbar: React.FC<AppNavbarProps> = ({
  user,
  activeTab,
  setActiveTab,
  isTetTheme = false,
  soundEnabled,
  toggleSound,
  notifications,
  students,
  classes,
  onConfirmNotificationPayment,
  onDeleteNotification,
  onMarkNotificationAsRead,
  onMarkAllNotificationsAsRead,
  onDeleteNotificationDoc,
  handleLogout,
  onViewHistory,
  onOpenArchive,
  onOpenHomeworkArchive,
  onShowInstallGuide,
  onOpenNotificationSettings,
  onOpenSoundSettings,
  onOpenThemeSettings,
  onOpenAppUpdate,
  onOpenExportData,
}) => {
  const [hoveredTabId, setHoveredTabId] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  return (
    <nav
      className={`fixed w-full top-0 z-50 shadow-xs transition-all pt-safe border-b ${
        isTetTheme
          ? 'bg-[#fffaf0]/95 backdrop-blur-md border-[#e7c488]'
          : 'bg-white/90 border-slate-200/50'
      }`}
    >
      {isTetTheme && (
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#aa291c] via-[#f7c775] to-[#146554] opacity-75 pointer-events-none"
        />
      )}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center h-16 relative w-full">
          <div className="flex-1 flex items-center justify-start">
            <button
              onClick={() => window.location.reload()}
              className="cursor-pointer hover:opacity-85 transition-opacity flex bg-transparent outline-none border-none p-0"
            >
              <div className="flex items-center gap-2 m-0 p-2 px-3">
                <div
                  className={`p-1.5 rounded-lg shadow-sm ${
                    isTetTheme
                      ? 'bg-gradient-to-br from-[#aa291c] via-[#c32b19] to-[#d97706] text-[#fff6d6] border border-[#f5c876]/70'
                      : 'bg-sky-500 text-white'
                  }`}
                >
                  <Wallet className="w-5 h-5" />
                </div>
                <span
                  className={`text-xl font-extrabold bg-clip-text text-transparent tracking-tight ${
                    isTetTheme
                      ? 'bg-gradient-to-r from-[#9b2116] via-[#c32b19] to-[#b45309]'
                      : 'bg-gradient-to-r from-sky-600 to-indigo-600'
                  }`}
                >
                  TutorFlow
                </span>
                {isTetTheme && (
                  <img
                    src="/don-loc/xuan/mai-vang.svg"
                    alt=""
                    decoding="async"
                    className="w-5 h-5 hidden md:inline-block"
                  />
                )}
              </div>
            </button>
          </div>

          <div
            ref={navRef}
            className="flex-shrink-0 hidden sm:flex items-center justify-center pointer-events-auto z-20"
          >
            <div
              className={`flex items-center rounded-full shadow-sm p-1.5 gap-1 lg:gap-1.5 transition-all duration-300 border ${
                isTetTheme
                  ? 'bg-[#fffdf6]/95 border-[#e7c488]'
                  : 'bg-white/90 border-slate-200/50'
              }`}
            >
              {DESKTOP_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const isHovered = hoveredTabId === tab.id;
                const isExpanded = isActive || isHovered;

                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    onMouseEnter={() => setHoveredTabId(tab.id)}
                    onMouseLeave={() => setHoveredTabId(null)}
                    className={`relative flex items-center rounded-full text-xs lg:text-sm font-bold transition-all duration-300 ease-out cursor-pointer outline-none border-none bg-transparent origin-center hover:scale-[1.12] hover:-translate-y-0.5 active:scale-95 ${
                      isExpanded ? 'px-4 py-2.5' : 'px-3.5 py-2.5'
                    } ${
                      isTetTheme
                        ? isActive
                          ? 'text-[#fff6d6]'
                          : 'text-[#8a5b42] hover:text-[#9b2116]'
                        : isActive
                          ? 'text-sky-700'
                          : 'text-slate-500 hover:text-slate-800'
                    }`}
                    title={tab.label}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeTabPill"
                        className={`absolute inset-0 rounded-full border ${
                          isTetTheme
                            ? 'bg-gradient-to-r from-[#aa291c] to-[#c32b19] border-[#f5c876]/80 shadow-xs'
                            : 'bg-gradient-to-r from-sky-50 to-indigo-50 border-sky-200/50'
                        }`}
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10 flex items-center whitespace-nowrap">
                      <tab.icon className="w-4 h-4 shrink-0" />
                      <span
                        className={`transition-all duration-300 ease-in-out overflow-hidden flex items-center ${
                          isExpanded
                            ? 'max-w-40 opacity-100 ml-1.5'
                            : 'max-w-0 opacity-0 pointer-events-none ml-0'
                        }`}
                      >
                        <span>{tab.label}</span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 flex items-center justify-end gap-2.5">
            <motion.button
              whileTap={{ scale: 0.92 }}
              whileHover={{ scale: 1.05 }}
              onClick={toggleSound}
              className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all duration-200 cursor-pointer shadow-xs ${
                isTetTheme
                  ? soundEnabled
                    ? 'bg-[#fff3d2] border-[#e7c07c] text-[#aa291c] hover:bg-[#ffe7b0]'
                    : 'bg-[#fffdf6] border-[#ecd1a3] text-[#a58262] hover:bg-[#fff3d6]'
                  : soundEnabled
                    ? 'bg-sky-50/80 border-sky-100 text-sky-600 hover:bg-sky-100/80'
                    : 'bg-slate-50 border-slate-200/60 text-slate-400 hover:bg-slate-100'
              }`}
              title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            >
              {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </motion.button>

            <NotificationMenu
              notifications={notifications}
              onConfirm={onConfirmNotificationPayment}
              onDelete={onDeleteNotification}
              onMarkAsRead={onMarkNotificationAsRead}
              onMarkAllAsRead={onMarkAllNotificationsAsRead}
              onDeleteNotificationDoc={onDeleteNotificationDoc}
              students={students}
              classes={classes}
              onNotificationClick={async (n) => {
                if (!n.read) {
                  await onMarkNotificationAsRead(n.id);
                }
                if (n.type?.startsWith('booking_') || n.route === 'booking') {
                  setActiveTab('booking');
                } else if (n.type === 'homework_submit' || n.type === 'homework_draft') {
                  setActiveTab('homework');
                } else if (n.type === 'payment') {
                  setActiveTab('finances');
                }
              }}
            />
            <UserMenu
              user={user}
              handleLogout={handleLogout}
              onViewHistory={onViewHistory}
              onOpenArchive={onOpenArchive}
              onOpenHomeworkArchive={onOpenHomeworkArchive}
              onShowInstallGuide={onShowInstallGuide}
              onOpenNotificationSettings={onOpenNotificationSettings}
              onOpenSoundSettings={onOpenSoundSettings}
              onOpenThemeSettings={onOpenThemeSettings}
              onOpenAppUpdate={onOpenAppUpdate}
              onOpenExportData={onOpenExportData}
            />
          </div>
        </div>
      </div>
    </nav>
  );
};
