import React from 'react';
import { motion } from 'motion/react';
import { 
  Calendar, BookOpen, FileText, Search, ShieldCheck, DollarSign, Activity 
} from 'lucide-react';
import { SparkleIcon } from '../SparkleIcon';
import { DefaultAvatar } from '../ui/DefaultAvatar';
import { Student, ClassSession } from '../../types';

interface DashboardTabProps {
  student: Student | null;
  studentId: string;
  studentFullName: string;
  setShowWeeklyScheduleModal: (show: boolean) => void;
  getWeekStart: (date: Date) => string;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  setCurrentPage: (page: number) => void;
  setActivePortalTab: (tab: 'home' | 'history' | 'homework' | 'payment' | 'profile') => void;
  homeworkSessions: ClassSession[];
  formatVND: (amount: number) => string;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  student,
  studentId,
  studentFullName,
  setShowWeeklyScheduleModal,
  getWeekStart,
  searchQuery,
  setSearchQuery,
  setCurrentPage,
  setActivePortalTab,
  homeworkSessions,
  formatVND
}) => {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* A. WELCOME GREETING BANNER */}
      <div className="bg-gradient-to-r from-sky-200 to-emerald-200 rounded-3xl p-6 text-slate-800 shadow-md relative overflow-hidden flex flex-col md:flex-row items-center gap-6 border-b-4 border-emerald-300">
        {/* Background elements */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/40 rounded-full blur-2xl -mr-10 -mt-10" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/40 rounded-full blur-xl -ml-6 -mb-6" />
        
        <div className="relative shrink-0 bg-white/50 p-4 rounded-2xl border-2 border-white/60 shadow-inner text-4xl">
          🎓
        </div>
        <div className="flex-1 text-center md:text-left space-y-2">
          <h3 className="text-xl font-extrabold tracking-tight text-slate-800">
            {`Chào mừng ${student?.name || 'học viên'} quay trở lại!`}
          </h3>
          <p className="text-sm font-medium text-slate-700 leading-relaxed">
            Chúc bạn có một ngày học tập thật hiệu quả và tràn đầy năng lượng! Hãy khám phá bài tập và lịch sử học tập của bạn ở bên dưới nhé. ✨
          </p>
        </div>
      </div>

      {/* B. WEEKLY SCHEDULE BOARD (LỊCH HỌC ĐÃ ĐỒNG BỘ) */}
      <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-6 w-2 h-8 bg-amber-500 rounded-b-md"></div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 pl-5">
            <Calendar className="w-5 h-5 text-amber-500" />
            <h3 className="text-[13px] font-black text-slate-800 uppercase tracking-widest">
              Lịch học tuần này (Từ giáo viên)
            </h3>
          </div>
          <button
            onClick={() => setShowWeeklyScheduleModal(true)}
            className="text-xs font-bold text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 rounded-xl transition-all cursor-pointer border-none outline-none flex items-center gap-1.5"
          >
            Xem chi tiết
          </button>
        </div>
        {(() => {
          const currentWeekStart = getWeekStart(new Date());
          const activeSyncedEvents = (student?.syncedEvents || []).filter(e => e.weekStart === currentWeekStart && e.confirmed);
          
          const formatEventDateTime = (startDateTimeStr: string) => {
            if (!startDateTimeStr) return { dayName: 'Lịch học', dateStr: '', timeStr: '' };
            const d = new Date(startDateTimeStr);
            const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
            const dayName = days[d.getDay()];
            const dateStr = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
            const timeStr = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
            return { dayName, dateStr, timeStr };
          };

          if (activeSyncedEvents.length === 0) {
            return (
              <div className="p-4 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 flex flex-col items-center justify-center">
                <p className="text-xs font-bold text-slate-500">Chưa có lịch học nào được chốt tuần này</p>
                <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                  Lịch học được sắp xếp và xác nhận bởi giáo viên sẽ hiển thị tự động tại đây.
                </p>
              </div>
            );
          }

          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeSyncedEvents.map((event) => {
                const { dayName, dateStr, timeStr } = formatEventDateTime(event.startDateTime);
                return (
                  <div 
                    key={event.id}
                    className="bg-emerald-50/20 border-2 border-emerald-100/50 hover:border-emerald-200 rounded-2xl p-4 flex items-center justify-between gap-3 transition-all hover:shadow-xs"
                  >
                    <div className="min-w-0 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100/80 text-emerald-600 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-extrabold text-slate-800 text-sm">{dayName}</span>
                          <span className="text-[10px] text-slate-400 font-bold bg-slate-100 px-1.5 py-0.5 rounded-md">{dateStr}</span>
                        </div>
                        <p className="text-xs text-slate-500 font-medium truncate mt-1">{event.summary}</p>
                      </div>
                    </div>
                    <div className="shrink-0 flex flex-col items-end">
                      <span className="font-mono text-xs font-extrabold text-[#154398] bg-blue-50/80 px-2.5 py-1 rounded-lg border border-blue-100/50">
                        {timeStr}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* D. SEARCH BOX */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-5 mt-2">
        <div className="md:col-span-12 relative w-full">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4 stroke-[2.5]" />
          </div>
          <input
            type="text"
            placeholder="Tìm kiếm chủ đề, bài tập..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-11 pr-12 py-3 bg-white/80 backdrop-blur-md hover:bg-white focus:bg-white border border-[#5A8CDC]/15 focus:border-[#3D8BFF] text-[#1B2745] rounded-[24px] text-sm font-semibold transition-all placeholder-slate-400 outline-none shadow-[inset_0_2px_4px_rgba(0,0,0,0.02),0_4px_12px_rgba(42,84,170,0.03)]"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 font-bold text-[10px] bg-slate-100/80 hover:bg-slate-200 px-2.5 py-1 rounded-full border-none uppercase tracking-wider"
            >
              Xóa
            </button>
          )}
        </div>
      </div>

      {/* E. ACTION BUTTONS */}
      <div className="grid grid-cols-2 gap-4 mt-6">
        <button
          onClick={() => {
            setActivePortalTab('history');
            setCurrentPage(1);
          }}
          className="bg-gradient-to-b from-[#3D8BFF] to-[#2563EB] text-white border border-[#3D8BFF]/50 shadow-[0_6px_18px_rgba(18,38,63,0.08),0_20px_45px_rgba(42,84,170,0.10),inset_0_-2px_6px_rgba(255,255,255,0.2)] active:scale-[0.98] hover:-translate-y-[2px] hover:shadow-[0_8px_24px_rgba(18,38,63,0.12),0_24px_54px_rgba(42,84,170,0.15),inset_0_2px_6px_rgba(255,255,255,0.3)] px-4 py-5 rounded-[28px] font-bold uppercase tracking-wider text-xs sm:text-sm transition-all duration-300 flex flex-col items-center justify-center gap-3"
        >
          <BookOpen className="w-8 h-8 text-sky-100 stroke-[2]" />
          <span>Lịch sử học tập</span>
        </button>
        
        <button
          onClick={() => {
            setActivePortalTab('homework');
            setCurrentPage(1);
          }}
          className="bg-white text-[#1B2745] border border-[#5A8CDC]/15 shadow-[0_6px_18px_rgba(18,38,63,0.08),0_20px_45px_rgba(42,84,170,0.10),inset_0_-2px_6px_rgba(255,255,255,0.85)] active:scale-[0.98] hover:-translate-y-[2px] hover:shadow-[0_8px_24px_rgba(18,38,63,0.12),0_24px_54px_rgba(42,84,170,0.15),inset_0_2px_6px_rgba(255,255,255,1)] px-4 py-5 rounded-[28px] font-bold uppercase tracking-wider text-xs sm:text-sm transition-all duration-300 flex flex-col items-center justify-center gap-3 relative"
        >
          <FileText className="w-8 h-8 text-[#3D8BFF] stroke-[2]" />
          <span>Bài tập về nhà</span>
          {homeworkSessions.filter(c => !c.studentSubmission && !c.studentQuizSubmission).length > 0 && (
            <span className="absolute -top-2 -right-2 w-7 h-7 bg-rose-500 border-2 border-white rounded-full flex items-center justify-center text-[11px] font-black text-white animate-bounce">
              {homeworkSessions.filter(c => !c.studentSubmission && !c.studentQuizSubmission).length}
            </span>
          )}
        </button>
      </div>

      {/* G. SYNCHRONIZED STUDENT INFO CARD */}
      <div className="bg-white/80 backdrop-blur-xl border border-[#5A8CDC]/15 rounded-[30px] p-8 shadow-[0_6px_18px_rgba(18,38,63,0.08),0_20px_45px_rgba(42,84,170,0.10),inset_0_-2px_6px_rgba(255,255,255,0.85)] relative overflow-hidden mt-8 transition-transform duration-500 hover:-translate-y-[2px]">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-[#8FD3FF]/10 rounded-full blur-[60px] pointer-events-none"></div>
        
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute text-sky-400 opacity-0 pointer-events-none"
            style={{
              top: `${15 + Math.random() * 70}%`,
              left: `${15 + Math.random() * 70}%`,
              width: `${6 + Math.random() * 4}px`,
              height: `${6 + Math.random() * 4}px`,
            }}
            animate={{
              y: [0, -3, 0],
              scale: [0.9, 1.1, 0.9],
              opacity: [0, 0.4, 0]
            }}
            transition={{
              duration: 4 + Math.random() * 3,
              repeat: Infinity,
              ease: "easeInOut",
              delay: Math.random() * 2
            }}
          >
            <SparkleIcon className="w-full h-full" />
          </motion.div>
        ))}

        <h3 className="text-[13px] font-bold text-[#3D8BFF] uppercase tracking-[0.02em] mb-8 text-center relative z-10">Thông Tin Học Sinh</h3>
        
        <div className="flex flex-col items-center gap-5 mt-2 relative z-10">
          <div className="relative">
            <div className="absolute -inset-4 bg-gradient-to-tr from-[#A9D8FF]/30 to-white/70 rounded-[36px] blur-md"></div>
            
            <div className="w-28 h-32 bg-gradient-to-b from-[#F8FCFF] to-[#BFE2FF] border-4 border-white/90 rounded-[32px] flex items-center justify-center text-6xl shadow-[0_8px_16px_rgba(61,139,255,0.15),inset_0_4px_12px_rgba(255,255,255,1)] relative overflow-hidden shrink-0 z-10 transition-transform duration-500 hover:scale-[1.02]">
              {student && <DefaultAvatar gender={student.gender} />}
            </div>
          </div>

          <div className="text-center space-y-2.5">
            <h4 className="text-2xl font-black text-[#1B2745] tracking-tight mt-2">{studentFullName}</h4>
            
            <div className="inline-block bg-white/75 backdrop-blur-[20px] border-2 border-white px-4 py-1.5 rounded-full shadow-[0_4px_12px_rgba(61,139,255,0.1)]">
              <p className="text-[13px] text-[#3D8BFF] font-bold">
                {student?.currentLevel || 'Trình độ Tiêu chuẩn'}
              </p>
            </div>
            
            <div className="text-[11px] font-bold text-slate-400 mt-2">
              Mã học viên: <span className="font-mono text-slate-500">{studentId}</span>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4 mt-8 relative z-10">
          <div className="bg-gradient-to-b from-white to-[#F8FCFF] border-2 border-[#5A8CDC]/10 border-b-[6px] border-b-[#5A8CDC]/20 p-4 rounded-[24px] text-center shadow-sm flex flex-col items-center gap-1 active:translate-y-[4px] active:border-b-2 hover:-translate-y-1 transition-all cursor-default">
            <div className="w-6 h-6 rounded-full bg-[#3D8BFF]/10 flex items-center justify-center mb-1">
              <DollarSign className="w-3.5 h-3.5 text-[#3D8BFF] stroke-[2.5]" />
            </div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Học phí</p>
            <p className="text-[15px] font-black text-[#1B2745] mt-0.5">
              {student?.fee ? formatVND(student.fee) : '300.000 đ'}<span className="text-[10px] text-slate-400 font-bold ml-1">/buổi</span>
            </p>
          </div>
          
          <div className="bg-gradient-to-b from-white to-[#F2FCF7] border-2 border-[#52C98B]/10 border-b-[6px] border-b-[#52C98B]/20 p-4 rounded-[24px] text-center shadow-sm flex flex-col items-center gap-1 active:translate-y-[4px] active:border-b-2 hover:-translate-y-1 transition-all cursor-default">
            <div className="w-6 h-6 rounded-full bg-[#52C98B]/10 flex items-center justify-center mb-1">
              <Activity className="w-3.5 h-3.5 text-[#52C98B] stroke-[2.5]" />
            </div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Trạng thái</p>
            <p className="text-[15px] font-black text-[#52C98B] mt-0.5">Học chính thức</p>
          </div>
        </div>
      </div>
    </div>
  );
};
