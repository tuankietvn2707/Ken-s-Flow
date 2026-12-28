import React from 'react';
import { motion } from 'motion/react';
import {
  Users,
  BookOpen,
  LayoutDashboard,
  Banknote,
  FileText,
  CalendarCheck,
} from 'lucide-react';
import { DongSign } from '../ui/DongSign';

interface AppMobileDockProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isTetTheme?: boolean;
}

const MOBILE_TABS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    activePill: 'bg-sky-50 text-sky-600 border border-sky-200',
    activeIconColor: 'text-sky-600',
    inactiveColor: 'text-slate-400 hover:text-slate-600',
  },
  {
    id: 'students',
    label: 'Students',
    icon: Users,
    activePill: 'bg-purple-50 text-purple-600 border border-purple-200',
    activeIconColor: 'text-purple-600',
    inactiveColor: 'text-slate-400 hover:text-slate-600',
  },
  {
    id: 'classes',
    label: 'Classes & Services',
    icon: BookOpen,
    activePill: 'bg-teal-50 text-teal-600 border border-teal-200',
    activeIconColor: 'text-teal-600',
    inactiveColor: 'text-slate-400 hover:text-slate-600',
  },
  {
    id: 'homework',
    label: 'Homework',
    icon: FileText,
    activePill: 'bg-amber-50 text-amber-600 border border-amber-200',
    activeIconColor: 'text-amber-600',
    inactiveColor: 'text-slate-400 hover:text-slate-600',
  },
  {
    id: 'booking',
    label: 'Bookings',
    icon: CalendarCheck,
    activePill: 'bg-emerald-50 text-emerald-600 border border-emerald-200',
    activeIconColor: 'text-emerald-600',
    inactiveColor: 'text-slate-400 hover:text-slate-600',
  },
  {
    id: 'finances',
    label: 'Finances',
    icon: DongSign,
    activePill: 'bg-indigo-50 text-indigo-600 border border-indigo-200',
    activeIconColor: 'text-indigo-600',
    inactiveColor: 'text-slate-400 hover:text-slate-600',
  },
  {
    id: 'salary',
    label: 'Salary',
    icon: Banknote,
    activePill: 'bg-violet-50 text-violet-600 border border-violet-200',
    activeIconColor: 'text-violet-600',
    inactiveColor: 'text-slate-400 hover:text-slate-600',
  },
];

export const AppMobileDock: React.FC<AppMobileDockProps> = ({
  activeTab,
  setActiveTab,
  isTetTheme = false,
}) => {
  return (
    <nav
      aria-label="Teacher Mobile Navigation"
      className={`sm:hidden fixed bottom-[calc(0.85rem+env(safe-area-inset-bottom,0px))] left-2.5 right-2.5 sm:left-4 sm:right-4 max-w-md mx-auto z-50 pointer-events-auto rounded-full px-2 py-1.5 transition-all border ${
        isTetTheme
          ? 'bg-[#fffdf6]/95 border-[#e7c07c] shadow-[0_10px_28px_rgba(153,41,19,0.16)]'
          : 'bg-white/95 dark:bg-slate-900/95 border-slate-200/80 dark:border-white/10 shadow-lg shadow-slate-900/5'
      }`}
    >
      <div className="flex items-center justify-between gap-1 w-full py-0.5 px-0.5">
        {MOBILE_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="relative flex items-center justify-center flex-1 max-w-[42px] min-w-0 aspect-square rounded-full transition-all duration-200 outline-none cursor-pointer"
              title={tab.label}
              aria-label={tab.label}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTeacherMobilePill"
                  className={`absolute inset-0 rounded-full ${
                    isTetTheme
                      ? 'bg-gradient-to-br from-[#aa291c] to-[#c32b19] border border-[#f5c876] shadow-xs'
                      : tab.activePill
                  }`}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              <span
                className={`relative z-10 flex items-center justify-center transition-colors duration-200 ${
                  isTetTheme
                    ? isActive
                      ? 'text-[#fff6d6]'
                      : 'text-[#9b7658] hover:text-[#aa291c]'
                    : isActive
                      ? tab.activeIconColor
                      : tab.inactiveColor
                }`}
              >
                <tab.icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
