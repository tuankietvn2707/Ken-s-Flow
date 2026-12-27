import React from 'react';
import {
  BookOpen,
  CalendarCheck,
  Gem,
  Home,
  Palette,
  Shield,
  Smartphone,
  Target,
  User,
} from 'lucide-react';
import { Student } from '../../types';
import { DefaultAvatar } from '../ui/DefaultAvatar';
import { SharpStar } from '../dashboard/NationalDayThemeBanner';
import { StudentNotificationBell } from './StudentNotificationBell';
import { PortalTabType } from './StudentPortalUtils';

interface StudentPortalHeaderProps {
  partial?: boolean;
  tutorId: string;
  studentId: string;
  student: Student | null;
  activePortalTab: PortalTabType;
  setActivePortalTab: (tab: PortalTabType) => void;
  setCurrentPage: (page: number) => void;
  setShowFee: (show: boolean) => void;
  isNationalDayActive: boolean;
  isStandalonePwa: boolean;
  handleInstallClick: () => void;
  completedHomeworkCount: number;
  totalHomeworkCount: number;
  pendingHomeworkBadgeCount: number;
  onNavigateToHomework: (classId: string) => void;
  onOpenThemeSettings: () => void;
}

export const StudentPortalHeader: React.FC<StudentPortalHeaderProps> = ({
  partial = false,
  tutorId,
  studentId,
  student,
  activePortalTab,
  setActivePortalTab,
  setCurrentPage,
  setShowFee,
  isNationalDayActive,
  isStandalonePwa,
  handleInstallClick,
  completedHomeworkCount,
  totalHomeworkCount,
  pendingHomeworkBadgeCount,
  onNavigateToHomework,
  onOpenThemeSettings,
}) => {
  const navTabs = [
    { id: 'home' as PortalTabType, icon: Home, label: 'Trang chủ' },
    { id: 'booking' as PortalTabType, icon: CalendarCheck, label: 'Đặt lịch' },
    { id: 'history' as PortalTabType, icon: BookOpen, label: 'Lịch sử' },
    {
      id: 'homework' as PortalTabType,
      icon: Target,
      label: 'Bài tập',
      badge: pendingHomeworkBadgeCount,
    },
    { id: 'payment' as PortalTabType, icon: Gem, label: 'Thanh toán' },
    { id: 'profile' as PortalTabType, icon: User, label: 'Hồ sơ' },
  ];

  return (
    <header
      className={`sticky top-0 z-40 relative flex items-center justify-between h-16 px-6 shadow-xs pt-safe transition-all ${
        isNationalDayActive
          ? 'bg-[#da251d]/95 backdrop-blur-xl border-b-2 border-[#ffc107]/40 text-white'
          : 'bg-white border-b border-slate-100'
      }`}
    >
      <div className="relative flex items-center justify-between h-full w-full max-w-7xl mx-auto">
        {/* LEFT: Logo & Brand */}
        <div className="flex items-center gap-2.5 shrink-0 justify-start z-10">
          <div
            className={`p-1 rounded-xl shadow-xs border overflow-hidden ${
              isNationalDayActive ? 'bg-[#ffff00] border-[#ffc107] p-1.5' : 'bg-white border-sky-100'
            }`}
          >
            {isNationalDayActive ? (
              <SharpStar className="w-5 h-5 text-[#da251d] fill-[#da251d] animate-pulse" />
            ) : (
              <img src="/icon.svg" alt="TutorFlow Logo" className="w-6 h-6 rounded-lg object-contain" />
            )}
          </div>
          <div className="text-left hidden md:block">
            <span
              className={`font-black text-xl tracking-tight font-display block leading-none ${
                isNationalDayActive
                  ? 'text-[#ffff00] drop-shadow-md'
                  : 'bg-gradient-to-r from-sky-500 to-indigo-600 bg-clip-text text-transparent'
              }`}
            >
              TutorFlow
            </span>
            {isNationalDayActive && (
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200 block mt-0.5">
                Cổng Học Viên 🇻🇳 2/9
              </span>
            )}
          </div>
        </div>

        {/* CENTER: Absolute Centered Desktop Navigation Bar Pill */}
        <nav
          aria-label="Student navigation bar"
          className={`hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 p-1.5 rounded-full border shadow-sm pointer-events-auto z-20 ${
            isNationalDayActive
              ? 'bg-red-950/80 backdrop-blur-md border-[#ffc107]/40 shadow-red-950/30'
              : 'bg-slate-50/90 backdrop-blur-md border-slate-200/70 shadow-sm'
          }`}
        >
          {navTabs.map((tab) => {
            const isActive = activePortalTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActivePortalTab(tab.id);
                  setCurrentPage(1);
                  if (tab.id === 'payment') setShowFee(true);
                }}
                className={`relative flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200 cursor-pointer outline-none ${
                  isActive
                    ? isNationalDayActive
                      ? 'bg-[#ffff00] text-[#da251d]'
                      : 'bg-sky-500 text-white'
                    : isNationalDayActive
                    ? 'text-amber-100 hover:bg-red-900/60 hover:text-white'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-white/80'
                }`}
                title={tab.label}
                aria-label={tab.label}
              >
                <Icon className="w-5 h-5 shrink-0 stroke-[2.2] m-auto" />
                {!!tab.badge && tab.badge > 0 && (
                  <span
                    className={`absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center text-[9px] font-black border-2 border-white shadow-xs ${
                      isNationalDayActive ? 'bg-[#ffff00] text-[#da251d]' : 'bg-rose-500 text-white'
                    }`}
                  >
                    {tab.badge > 9 ? '9+' : tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* RIGHT: Stats & Notifications & Profile */}
        <div className="flex items-center gap-2 md:gap-2.5 shrink-0 justify-end z-10">
          <div className="flex items-center gap-1.5 sm:gap-2">
            {!isStandalonePwa && (
              <button
                type="button"
                onClick={handleInstallClick}
                className={`flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-full cursor-pointer transition-all shadow-xs text-xs font-extrabold ${
                  isNationalDayActive
                    ? 'bg-[#ffff00] text-[#da251d] border border-[#ffc107] hover:bg-yellow-300'
                    : 'bg-sky-50 border border-sky-200/80 text-sky-700 hover:bg-sky-100'
                }`}
                title="Ghim Cổng Học Viên ra màn hình chính"
              >
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Ghim App</span>
              </button>
            )}
            <div
              className={`flex items-center gap-1 px-2 md:px-2.5 py-1 rounded-full cursor-pointer transition-all shadow-xs ${
                isNationalDayActive
                  ? 'bg-red-950/70 border border-[#ffc107]/50 text-[#ffff00] hover:bg-red-900'
                  : 'bg-emerald-50 border border-emerald-100 text-emerald-700 hover:bg-emerald-100'
              }`}
              title="Tiến độ bài tập"
            >
              <Shield
                className={`w-4 h-4 md:w-5 md:h-5 ${
                  isNationalDayActive ? 'text-[#ffff00] fill-[#ffff00]' : 'text-emerald-500 fill-emerald-500'
                }`}
              />
              <span className="text-xs md:text-sm font-black">
                {partial ? 'Bài tập' : completedHomeworkCount + '/' + totalHomeworkCount}
              </span>
            </div>
          </div>

          <div
            className={`flex items-center gap-2 pl-2 border-l ${
              isNationalDayActive ? 'border-red-800/60' : 'border-slate-100'
            }`}
          >
            <StudentNotificationBell
              tutorId={tutorId}
              studentId={studentId}
              onNavigateToHomework={onNavigateToHomework}
            />

            <div
              onClick={onOpenThemeSettings}
              className="flex items-center gap-1.5 cursor-pointer group relative"
              title="Cài đặt Theme & Hồ sơ học viên"
            >
              <div
                className={`w-8 h-8 md:w-9 md:h-9 rounded-full flex items-center justify-center overflow-hidden shadow-md select-none group-hover:scale-105 transition-all relative ${
                  isNationalDayActive
                    ? 'bg-red-900 border-2 border-[#ffc107] ring-2 ring-[#ffff00]/50'
                    : 'bg-slate-50 border-2 border-slate-200 group-hover:border-sky-500'
                }`}
              >
                {student && <DefaultAvatar gender={student.gender} />}
                {isNationalDayActive && (
                  <div className="absolute -bottom-0.5 -right-0.5 bg-[#ffff00] text-[#da251d] text-[8px] font-black rounded-full w-3.5 h-3.5 flex items-center justify-center border border-[#da251d]">
                    ★
                  </div>
                )}
              </div>
              <div
                className={`p-1 rounded-full shadow-xs ${
                  isNationalDayActive
                    ? 'bg-[#ffff00] text-[#da251d]'
                    : 'bg-slate-100 text-slate-600 group-hover:bg-sky-50 group-hover:text-sky-600'
                }`}
              >
                <Palette className="w-3.5 h-3.5 stroke-[2.5]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
