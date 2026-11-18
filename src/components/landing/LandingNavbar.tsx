import React from 'react';
import { ArrowRight, GraduationCap, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SavedPortalInfo {
  tutorId: string;
  studentId: string;
  studentName?: string;
}

interface LandingNavbarProps {
  savedPortal: SavedPortalInfo | null;
  isStandaloneMode: boolean;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onStartLogin: () => void;
  onOpenSavedPortal: () => void;
  onOpenStudentLinkModal: () => void;
}

export const LandingNavbar: React.FC<LandingNavbarProps> = ({
  savedPortal,
  isStandaloneMode,
  mobileMenuOpen,
  setMobileMenuOpen,
  onStartLogin,
  onOpenSavedPortal,
  onOpenStudentLinkModal,
}) => {
  const navLinks = [
    { href: '#story', label: 'Hành trình 3D' },
    { href: '#bento', label: 'Không gian Bento' },
    { href: '#interactive', label: 'Tương tác trực tiếp' },
    { href: '#roi', label: 'Đo lường hiệu suất' },
    { href: '#faq', label: 'Giải đáp' },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/75 backdrop-blur-2xl border-b border-indigo-100/80 px-6 py-3.5 shadow-[0_4px_30px_rgba(79,70,229,0.04)] transition-all">
      <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-8">
        <a
          href="#"
          className="text-xl font-black tracking-tight whitespace-nowrap shrink-0 flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-indigo-600 rounded-xl"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 via-sky-500 to-teal-400 p-0.5 shadow-md shadow-indigo-500/20 flex items-center justify-center">
            <img src="/icon.svg" alt="TutorFlow" className="w-full h-full rounded-[10px] bg-white p-1 object-contain" />
          </div>
          <span className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-sky-500 bg-clip-text text-transparent">
            TutorFlow
          </span>
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-bold text-indigo-900/70">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-indigo-500"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {savedPortal ? (
            <button
              type="button"
              onClick={onOpenSavedPortal}
              className="px-4 py-2 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Cổng Học Viên{savedPortal.studentName ? `: ${savedPortal.studentName}` : ''}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenStudentLinkModal}
              className="hidden sm:flex px-4 py-2 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200/80 text-xs font-extrabold transition-all whitespace-nowrap shrink-0 items-center gap-1.5 cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Cổng Học Viên</span>
            </button>
          )}
          <button
            onClick={onStartLogin}
            className="px-5 py-2.5 rounded-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-500 text-white text-xs font-bold hover:shadow-lg hover:shadow-indigo-500/30 hover:-translate-y-0.5 transition-all duration-200 whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <span>Vào ứng dụng</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Mở menu điều hướng"
            className="md:hidden p-2 rounded-xl text-indigo-900 hover:bg-indigo-50 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {(savedPortal || isStandaloneMode) && (
        <div className="max-w-[1200px] mx-auto mt-2.5 pt-2.5 border-t border-indigo-100/80 flex flex-wrap items-center justify-between gap-2 text-xs">
          {savedPortal ? (
            <>
              <div className="flex items-center gap-2 text-indigo-950 font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>
                  Phát hiện Cổng Học Viên đã lưu{savedPortal.studentName ? ` (${savedPortal.studentName})` : ''}.
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenSavedPortal}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Mở thẳng Trang chủ Học viên</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 text-indigo-950 font-bold">
                <GraduationCap className="w-4 h-4 text-sky-600 shrink-0" />
                <span>Bạn là Học viên vừa mở từ Màn hình chính? Liên kết cổng cá nhân 1 lần để vào thẳng mỗi khi mở app.</span>
              </div>
              <button
                type="button"
                onClick={onOpenStudentLinkModal}
                className="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Nhập liên kết Học viên</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      )}

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="md:hidden max-w-[1200px] mx-auto pt-3 mt-3 border-t border-indigo-100 flex flex-col gap-1 pb-2"
          >
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl text-sm font-bold text-indigo-900 hover:bg-indigo-50/80 whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
