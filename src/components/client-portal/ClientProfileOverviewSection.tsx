import React from 'react';
import { motion } from 'motion/react';
import { Calendar, CreditCard, Eye, EyeOff, Smartphone } from 'lucide-react';
import { Student } from '../../types';
import { DefaultAvatar } from '../ui/DefaultAvatar';
import { ClientTabType } from '../../hooks/useClientPortalData';

interface ClientProfileOverviewSectionProps {
  student: Student;
  studentFullName: string;
  classesThisWeekCount: number;
  unpaidClassesCount: number;
  unpaidTotal: number;
  activePortalTab: ClientTabType;
  showFee: boolean;
  setShowFee: (val: boolean) => void;
  setActivePortalTab: (tab: ClientTabType) => void;
  onOpenStudentDetails: () => void;
  onOpenWeeklySchedule: () => void;
  onInstallClick: () => void;
}

export const ClientProfileOverviewSection: React.FC<ClientProfileOverviewSectionProps> = ({
  student,
  studentFullName,
  classesThisWeekCount,
  unpaidClassesCount,
  unpaidTotal,
  activePortalTab,
  showFee,
  setShowFee,
  setActivePortalTab,
  onOpenStudentDetails,
  onOpenWeeklySchedule,
  onInstallClick,
}) => {
  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white rounded-[32px] p-8 md:p-10 shadow-sm border border-slate-100 text-left">
          <h2 className="font-black text-xl uppercase tracking-tight border-b border-slate-100 pb-5 mb-8 flex items-center gap-2">
            <span className="w-2 h-7 bg-gradient-to-b from-sky-400 to-teal-400 rounded-full"></span>
            <span className="bg-gradient-to-r from-sky-500 to-teal-500 bg-clip-text text-transparent">
              Thông tin khách hàng
            </span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-4 flex flex-col items-center text-center">
              <div className="w-36 h-48 rounded-[24px] bg-gradient-to-b from-sky-50 to-white border-2 border-slate-200 overflow-hidden relative shadow-md flex flex-col items-center justify-center">
                <div className="text-7xl select-none filter drop-shadow-md w-full h-full flex items-center justify-center">
                  <DefaultAvatar gender={student.gender} />
                </div>
              </div>
              <div className="flex gap-2 mt-4 justify-center items-center">
                <button
                  type="button"
                  onClick={onOpenStudentDetails}
                  className="text-sm font-black text-slate-500 hover:text-sky-600 flex items-center gap-1.5 cursor-pointer transition-colors bg-transparent border-none"
                >
                  <Eye className="w-4 h-4" /> Chi tiết đối tác
                </button>
              </div>
            </div>

            <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6 text-sm md:text-base font-medium text-slate-600">
              <div className="space-y-1.5">
                <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                  Họ tên khách hàng
                </p>
                <p className="text-slate-900 font-extrabold text-lg md:text-xl">
                  {studentFullName}
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                  Nghề nghiệp / Lĩnh vực
                </p>
                <p className="text-slate-800 font-bold">{student.occupation || '—'}</p>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                    Giới tính
                  </p>
                  <p className="text-slate-800 font-bold">
                    {student.gender === 'Female' || student.gender === 'Nữ'
                      ? 'Nữ'
                      : student.gender === 'Nam'
                        ? 'Nam'
                        : student.gender || '—'}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                    Năm sinh
                  </p>
                  <p className="text-slate-800 font-bold">{student.birthYear || '—'}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                  Dịch vụ đăng ký
                </p>
                <p className="text-sky-800 font-extrabold bg-sky-50 px-3 py-1 rounded-lg border border-sky-100 inline-block w-fit">
                  {student.currentLevel || 'Dịch vụ TutorFlow'}
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                  Yêu cầu / Định hướng
                </p>
                <p
                  className="text-slate-800 font-bold line-clamp-2"
                  title={student.targetOutput || '—'}
                >
                  {student.targetOutput || '—'}
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-slate-400 font-semibold uppercase tracking-wider text-[11px] md:text-xs">
                  Lịch làm việc định kỳ
                </p>
                <div className="flex items-center gap-1.5">
                  <p className="text-slate-800 font-bold truncate max-w-[200px]">
                    {student.fixedSchedule || '—'}
                  </p>
                  {student.fixedSchedule && (
                    <button
                      type="button"
                      onClick={onOpenWeeklySchedule}
                      className="text-xs font-bold text-sky-600 hover:text-sky-800 underline bg-transparent border-none cursor-pointer p-0 ml-1 whitespace-nowrap"
                    >
                      Xem lịch
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6 w-full text-left">
          <motion.div
            whileHover={{
              scale: 1.025,
              y: -4,
              transition: { type: 'spring', stiffness: 300, damping: 15 },
            }}
            whileTap={{ scale: 0.985 }}
            onClick={onOpenWeeklySchedule}
            className="bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(245,158,11,0.1)] rounded-[28px] p-6 flex items-center gap-5 relative overflow-hidden group transition-all cursor-pointer"
          >
            <div className="absolute top-0 right-0 w-24 h-24 bg-amber-100/40 rounded-full -mr-6 -mt-6 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
            <div className="w-14 h-14 bg-gradient-to-br from-amber-400 to-amber-500 rounded-2xl flex items-center justify-center shrink-0 shadow-md text-white group-hover:rotate-6 transition-transform">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="relative z-10">
              <p className="text-slate-400 font-black uppercase tracking-widest text-[10px] sm:text-xs">
                Lịch làm việc tuần này
              </p>
              <p className="text-xl sm:text-2xl font-display font-black text-slate-800 mt-0.5">
                {classesThisWeekCount} buổi làm việc
              </p>
            </div>
            <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
          </motion.div>

          <motion.div
            whileHover={{
              scale: 1.025,
              y: -4,
              transition: { type: 'spring', stiffness: 300, damping: 15 },
            }}
            whileTap={{ scale: 0.985 }}
            className="bg-white/95 border border-white/70 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_12px_40px_rgba(16,185,129,0.1)] rounded-[28px] p-6 relative overflow-hidden group transition-all"
          >
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-100/40 rounded-full -mr-6 -mt-6 transition-all group-hover:scale-110 pointer-events-none blur-sm"></div>
            <div className="flex items-start gap-4 relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-500 flex items-center justify-center shrink-0 text-white shadow-md group-hover:rotate-6 transition-transform">
                <Smartphone className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <p className="text-slate-400 font-black uppercase tracking-widest text-[10px] sm:text-xs">
                  Trải nghiệm ứng dụng
                </p>
                <h4 className="text-base font-display font-black text-slate-800 mt-0.5">
                  Ghim vào màn hình chính
                </h4>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed font-medium">
                  Cài đặt phím tắt cổng khách hàng ra màn hình chính để sử dụng mượt mà không cần mở
                  trình duyệt.
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onInstallClick();
                  }}
                  className="mt-3.5 py-2 px-4 bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-sm cursor-pointer border-none"
                >
                  Cài đặt ứng dụng ➜
                </button>
              </div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
          </motion.div>
        </div>
      </div>

      {unpaidClassesCount > 0 && activePortalTab !== 'payment' && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-[32px] p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 text-left">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 animate-pulse">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-extrabold text-lg text-emerald-950">
                Thanh toán phí dịch vụ trực tuyến
              </h4>
              <p className="text-slate-600 text-xs md:text-sm mt-0.5">
                Xem thông báo thanh toán và quét mã VietQR tự động nhanh nhất.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end shrink-0">
            <button
              type="button"
              onClick={() => setShowFee(!showFee)}
              className="px-4 py-3 bg-white hover:bg-slate-50 text-emerald-700 text-xs md:text-sm font-bold rounded-xl border border-emerald-200 whitespace-nowrap cursor-pointer transition-colors shadow-xs flex items-center gap-2"
            >
              Phí chưa đóng:{' '}
              <span className="font-extrabold">
                {showFee
                  ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                      unpaidTotal
                    )
                  : '****** ₫'}
              </span>
              {showFee ? (
                <EyeOff className="w-4 h-4 opacity-70" />
              ) : (
                <Eye className="w-4 h-4 opacity-70" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActivePortalTab('payment')}
              className="px-5 py-3 bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs md:text-sm uppercase tracking-wider rounded-xl transition-all cursor-pointer border-none shadow-md"
            >
              Thanh toán ngay ➜
            </button>
          </div>
        </div>
      )}
    </>
  );
};
