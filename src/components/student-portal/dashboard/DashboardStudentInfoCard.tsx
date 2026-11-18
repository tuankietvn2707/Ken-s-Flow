import React from 'react';
import { motion } from 'motion/react';
import { DollarSign, Activity } from 'lucide-react';
import { SparkleIcon } from '../../SparkleIcon';
import { DefaultAvatar } from '../../ui/DefaultAvatar';
import { Student } from '../../../types';

interface DashboardStudentInfoCardProps {
  isNationalDayTheme: boolean;
  student: Student | null;
  studentId: string;
  studentFullName: string;
  formatVND: (amount: number) => string;
}

const SPARKLE_POSITIONS = [
  { top: '22%', left: '18%', size: 8, duration: 4.5, delay: 0.2 },
  { top: '34%', left: '78%', size: 9, duration: 5.2, delay: 0.8 },
  { top: '60%', left: '24%', size: 7, duration: 4.8, delay: 1.1 },
  { top: '72%', left: '74%', size: 10, duration: 6.1, delay: 0.4 },
  { top: '20%', left: '52%', size: 8, duration: 5.5, delay: 1.5 },
  { top: '48%', left: '16%', size: 7, duration: 4.3, delay: 0.9 },
  { top: '52%', left: '84%', size: 9, duration: 5.9, delay: 1.3 },
  { top: '78%', left: '48%', size: 8, duration: 4.9, delay: 0.6 },
];

export const DashboardStudentInfoCard: React.FC<DashboardStudentInfoCardProps> = ({
  isNationalDayTheme,
  student,
  studentId,
  studentFullName,
  formatVND,
}) => (
  <div
    className={
      isNationalDayTheme
        ? 'bg-gradient-to-br from-red-950/95 via-red-900/90 to-amber-950/95 border-2 border-[#ffc107]/60 border-b-[8px] border-b-[#ffc107]/80 rounded-[32px] p-8 shadow-2xl relative overflow-hidden mt-8 hover:-translate-y-1 transition-all duration-300 backdrop-blur-md text-white'
        : 'bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300/80 rounded-[32px] p-8 shadow-[0_8px_24px_rgba(0,0,0,0.04)] hover:border-slate-300 hover:border-b-slate-400 hover:shadow-[0_20px_40px_-10px_rgba(148,163,184,0.25)] relative overflow-hidden mt-8 hover:-translate-y-1 transition-all duration-300'
    }
  >
    <div
      className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full blur-[60px] pointer-events-none ${
        isNationalDayTheme ? 'bg-[#ffff00]/15' : 'bg-[#8FD3FF]/10'
      }`}
    />

    {SPARKLE_POSITIONS.map((pos, i) => (
      <motion.div
        key={i}
        className={`absolute opacity-0 pointer-events-none ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-sky-400'}`}
        style={{ top: pos.top, left: pos.left, width: `${pos.size}px`, height: `${pos.size}px` }}
        animate={{ y: [0, -3, 0], scale: [0.9, 1.1, 0.9], opacity: [0, 0.4, 0] }}
        transition={{ duration: pos.duration, repeat: Infinity, ease: 'easeInOut', delay: pos.delay }}
      >
        <SparkleIcon className="w-full h-full" />
      </motion.div>
    ))}

    <h3
      className={`text-[13px] font-bold uppercase tracking-[0.02em] mb-8 text-center relative z-10 ${
        isNationalDayTheme ? 'text-[#ffff00] drop-shadow-md' : 'text-[#3D8BFF]'
      }`}
    >
      Thông Tin Học Sinh
    </h3>

    <div className="flex flex-col items-center gap-5 mt-2 relative z-10">
      <div className="relative">
        <div
          className={`absolute -inset-4 rounded-[36px] blur-md ${
            isNationalDayTheme
              ? 'bg-gradient-to-tr from-[#ffc107]/30 to-[#ffff00]/30'
              : 'bg-gradient-to-tr from-[#A9D8FF]/30 to-white/70'
          }`}
        />

        <div
          className={`w-28 h-32 rounded-[32px] flex items-center justify-center text-6xl relative overflow-hidden shrink-0 z-10 transition-transform duration-500 hover:scale-[1.02] ${
            isNationalDayTheme
              ? 'bg-gradient-to-b from-red-900 to-amber-950 border-4 border-[#ffc107] shadow-xl'
              : 'bg-gradient-to-b from-[#F8FCFF] to-[#BFE2FF] border-4 border-white/90 shadow-[0_8px_16px_rgba(61,139,255,0.15),inset_0_4px_12px_rgba(255,255,255,1)]'
          }`}
        >
          {student && <DefaultAvatar gender={student.gender} />}
        </div>
      </div>

      <div className="text-center space-y-2.5">
        <h4
          className={`text-2xl font-black tracking-tight mt-2 ${
            isNationalDayTheme ? 'text-white drop-shadow-md' : 'text-[#1B2745]'
          }`}
        >
          {studentFullName}
        </h4>

        <div
          className={
            isNationalDayTheme
              ? 'inline-block bg-red-950/80 backdrop-blur-[20px] border-2 border-[#ffc107]/60 px-4 py-1.5 rounded-full shadow-md'
              : 'inline-block bg-white/75 backdrop-blur-[20px] border-2 border-white px-4 py-1.5 rounded-full shadow-[0_4px_12px_rgba(61,139,255,0.1)]'
          }
        >
          <p className={`text-[13px] font-bold ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-[#3D8BFF]'}`}>
            {student?.currentLevel || 'Trình độ Tiêu chuẩn'}
          </p>
        </div>

        <div className={`text-[11px] font-bold mt-2 ${isNationalDayTheme ? 'text-amber-200/80' : 'text-slate-400'}`}>
          Mã học viên:{' '}
          <span className={`font-mono ${isNationalDayTheme ? 'text-amber-100 font-bold' : 'text-slate-500'}`}>
            {studentId}
          </span>
        </div>
      </div>
    </div>

    <div className="grid grid-cols-2 gap-4 mt-8 relative z-10">
      <div
        className={
          isNationalDayTheme
            ? 'bg-red-900/60 border-2 border-[#ffc107]/50 border-b-[6px] border-b-[#ffc107]/80 p-4 rounded-[24px] text-center shadow-lg flex flex-col items-center gap-1 active:translate-y-[4px] active:border-b-2 hover:-translate-y-1 transition-all cursor-default text-white'
            : 'bg-gradient-to-b from-white to-[#F8FCFF] border-2 border-[#5A8CDC]/10 border-b-[6px] border-b-[#5A8CDC]/20 p-4 rounded-[24px] text-center shadow-sm flex flex-col items-center gap-1 active:translate-y-[4px] active:border-b-2 hover:-translate-y-1 transition-all cursor-default'
        }
      >
        <div
          className={`w-6 h-6 rounded-full flex items-center justify-center mb-1 ${
            isNationalDayTheme ? 'bg-[#ffff00] text-red-950 font-bold' : 'bg-[#3D8BFF]/10 text-[#3D8BFF]'
          }`}
        >
          <DollarSign className="w-3.5 h-3.5 stroke-[2.5]" />
        </div>
        <p className={`text-[10px] font-bold uppercase tracking-wider ${isNationalDayTheme ? 'text-amber-200/90' : 'text-slate-400'}`}>
          Học phí
        </p>
        <p className={`text-[15px] font-black mt-0.5 ${isNationalDayTheme ? 'text-[#ffff00]' : 'text-[#1B2745]'}`}>
          {student?.fee ? formatVND(student.fee) : '300.000 đ'}
          <span className={`text-[10px] font-bold ml-1 ${isNationalDayTheme ? 'text-amber-200/70' : 'text-slate-400'}`}>
            /buổi
          </span>
        </p>
      </div>

      <div
        className={
          isNationalDayTheme
            ? 'bg-red-900/60 border-2 border-emerald-400/50 border-b-[6px] border-b-emerald-400/80 p-4 rounded-[24px] text-center shadow-lg flex flex-col items-center gap-1 active:translate-y-[4px] active:border-b-2 hover:-translate-y-1 transition-all cursor-default text-white'
            : 'bg-gradient-to-b from-white to-[#F2FCF7] border-2 border-[#52C98B]/10 border-b-[6px] border-b-[#52C98B]/20 p-4 rounded-[24px] text-center shadow-sm flex flex-col items-center gap-1 active:translate-y-[4px] active:border-b-2 hover:-translate-y-1 transition-all cursor-default'
        }
      >
        <div
          className={`w-6 h-6 rounded-full flex items-center justify-center mb-1 ${
            isNationalDayTheme ? 'bg-emerald-400 text-slate-950 font-bold' : 'bg-[#52C98B]/10 text-[#52C98B]'
          }`}
        >
          <Activity className="w-3.5 h-3.5 stroke-[2.5]" />
        </div>
        <p className={`text-[10px] font-bold uppercase tracking-wider ${isNationalDayTheme ? 'text-emerald-200' : 'text-slate-400'}`}>
          Trạng thái
        </p>
        <p className={`text-[15px] font-black mt-0.5 ${isNationalDayTheme ? 'text-emerald-300' : 'text-[#52C98B]'}`}>
          Học chính thức
        </p>
      </div>
    </div>
  </div>
);
