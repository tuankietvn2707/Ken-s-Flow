import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, CalendarCheck, Gem, Home, Target, User } from 'lucide-react';
import { PortalTabType } from './StudentPortalUtils';

interface StudentMobileBottomNavProps {
  activePortalTab: PortalTabType;
  setActivePortalTab: (tab: PortalTabType) => void;
  setCurrentPage: (page: number) => void;
  setShowFee: (show: boolean) => void;
  isNationalDayActive: boolean;
  pendingHomeworkBadgeCount: number;
}

export const StudentMobileBottomNav: React.FC<StudentMobileBottomNavProps> = ({
  activePortalTab,
  setActivePortalTab,
  setCurrentPage,
  setShowFee,
  isNationalDayActive,
  pendingHomeworkBadgeCount,
}) => {
  const tabs = [
    {
      id: 'home' as PortalTabType,
      icon: Home,
      label: 'Trang chủ',
      activePill: isNationalDayActive
        ? 'bg-[#ffff00]/95 text-[#da251d] border border-[#ffc107]'
        : 'bg-sky-50 text-sky-600 border border-sky-200',
      activeIconColor: isNationalDayActive ? 'text-[#da251d]' : 'text-sky-600',
      inactiveColor: isNationalDayActive ? 'text-amber-200/70 hover:text-white' : 'text-slate-400 hover:text-slate-600',
    },
    {
      id: 'booking' as PortalTabType,
      icon: CalendarCheck,
      label: 'Đặt lịch',
      activePill: isNationalDayActive
        ? 'bg-amber-400/95 text-red-950 border border-amber-300'
        : 'bg-emerald-50 text-emerald-600 border border-emerald-200',
      activeIconColor: isNationalDayActive ? 'text-red-950' : 'text-emerald-600',
      inactiveColor: isNationalDayActive ? 'text-amber-200/70 hover:text-white' : 'text-slate-400 hover:text-slate-600',
    },
    {
      id: 'history' as PortalTabType,
      icon: BookOpen,
      label: 'Lịch sử',
      activePill: isNationalDayActive
        ? 'bg-amber-300/95 text-red-950 border border-amber-200'
        : 'bg-teal-50 text-teal-600 border border-teal-200',
      activeIconColor: isNationalDayActive ? 'text-red-950' : 'text-teal-600',
      inactiveColor: isNationalDayActive ? 'text-amber-200/70 hover:text-white' : 'text-slate-400 hover:text-slate-600',
    },
    {
      id: 'homework' as PortalTabType,
      icon: Target,
      label: 'Bài tập',
      badge: pendingHomeworkBadgeCount,
      activePill: isNationalDayActive
        ? 'bg-yellow-300/95 text-red-950 border border-yellow-200'
        : 'bg-amber-50 text-amber-600 border border-amber-200',
      activeIconColor: isNationalDayActive ? 'text-red-950' : 'text-amber-600',
      inactiveColor: isNationalDayActive ? 'text-amber-200/70 hover:text-white' : 'text-slate-400 hover:text-slate-600',
    },
    {
      id: 'payment' as PortalTabType,
      icon: Gem,
      label: 'Thanh toán',
      activePill: isNationalDayActive
        ? 'bg-emerald-400/95 text-red-950 border border-emerald-300'
        : 'bg-rose-50 text-rose-500 border border-rose-200',
      activeIconColor: isNationalDayActive ? 'text-red-950' : 'text-rose-500',
      inactiveColor: isNationalDayActive ? 'text-amber-200/70 hover:text-white' : 'text-slate-400 hover:text-slate-600',
    },
    {
      id: 'profile' as PortalTabType,
      icon: User,
      label: 'Hồ sơ',
      activePill: isNationalDayActive
        ? 'bg-rose-300/95 text-red-950 border border-rose-200'
        : 'bg-purple-50 text-purple-600 border border-purple-200',
      activeIconColor: isNationalDayActive ? 'text-red-950' : 'text-purple-600',
      inactiveColor: isNationalDayActive ? 'text-amber-200/70 hover:text-white' : 'text-slate-400 hover:text-slate-600',
    },
  ];

  return (
    <nav
      aria-label="Student Mobile Navigation"
      className={`sm:hidden fixed bottom-[calc(0.85rem+env(safe-area-inset-bottom,0px))] left-2.5 right-2.5 sm:left-4 sm:right-4 max-w-md mx-auto z-50 pointer-events-auto backdrop-blur-xl border rounded-full px-2 py-1.5 transition-all shadow-lg shadow-slate-900/5 ${
        isNationalDayActive
          ? 'bg-red-950/90 border-[#ffc107]/40 text-white'
          : 'bg-white/90 dark:bg-slate-900/90 border-slate-200/80 dark:border-white/10'
      }`}
    >
      <div className="flex items-center justify-around w-full py-0.5 px-0.5">
        {tabs.map((tab) => {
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
              className="relative flex items-center justify-center flex-1 max-w-[44px] min-w-0 aspect-square rounded-full transition-all duration-200 outline-none cursor-pointer"
              title={tab.label}
              aria-label={tab.label}
            >
              {isActive && (
                <motion.div
                  layoutId="activeStudentMobilePill"
                  className={`absolute inset-0 rounded-full ${tab.activePill}`}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}

              <span
                className={`relative z-10 flex items-center justify-center transition-colors duration-200 ${
                  isActive ? tab.activeIconColor : tab.inactiveColor
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
                {!!tab.badge && tab.badge > 0 && (
                  <span className="absolute -top-1 -right-1.5 min-w-[15px] h-3.5 px-0.5 bg-rose-500 border border-white rounded-full flex items-center justify-center text-[8px] font-black text-white shadow-xs">
                    {tab.badge > 9 ? '9+' : tab.badge}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
