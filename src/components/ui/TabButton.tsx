import React from 'react';
import { motion } from 'motion/react';

export const TabButton = React.memo(function TabButton({ active, onClick, icon, label, colorClass, hoverClass }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string, colorClass: string, hoverClass: string }) {
  return (
    <button
      onClick={onClick}
      className={`relative inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold transition-colors duration-200 h-auto cursor-pointer outline-none border-none bg-transparent ${
        active 
          ? 'text-sky-700' 
          : `text-slate-500 ${hoverClass}`
      }`}
    >
      {active && (
        <motion.div
          layoutId="activeTabPill"
          className="absolute inset-0 bg-gradient-to-r from-sky-50 to-indigo-50 rounded-xl border border-sky-200/60 shadow-[0_2px_12px_rgba(14,165,233,0.12)]"
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        />
      )}
      <span className="relative z-10 flex items-center">
        {icon}
        {label}
      </span>
    </button>
  );
});

export const MobileTabButton = React.memo(function MobileTabButton({ active, onClick, label, colorClass }: { active: boolean, onClick: () => void, label: string, colorClass: string }) {
  return (
    <button
      onClick={onClick}
      className={`relative whitespace-nowrap py-2 px-4 rounded-xl text-sm font-semibold flex-1 text-center transition-colors duration-200 cursor-pointer outline-none border-none bg-transparent ${
        active 
          ? 'text-sky-700' 
          : 'text-slate-500 hover:text-slate-700'
      }`}
    >
      {active && (
        <motion.div
          layoutId="activeMobileTabPill"
          className="absolute inset-0 bg-gradient-to-r from-sky-50 to-indigo-50 rounded-xl border border-sky-200/60 shadow-[0_2px_12px_rgba(14,165,233,0.12)]"
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        />
      )}
      <span className="relative z-10">{label}</span>
    </button>
  );
});
