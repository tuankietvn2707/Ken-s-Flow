import { Camera } from 'lucide-react';
import { LearnerAvatar } from '../ui/LearnerAvatar';
import React from 'react';
import {
  BookOpen, Calendar, Share2, Copy, Check, User, GraduationCap, DollarSign,
  Phone, Mail, Clock, Target, Layers, Edit3, QrCode, CreditCard, MessageCircle,
} from 'lucide-react';
import { Student, ClassSession, formatVND } from '../../types';
import { getLevelBadgeStyle, getPastelColorConfig } from '../StudentManagementUtils';
import { Button } from '../ui/Button';

export type StudentDetailTabKey = 'curriculum' | 'classes' | 'history' | 'profile' | 'payment';

interface StudentDetailHeroCardProps {
  currentStudent: Student;
  studentFullName: string;
  studentAge: number | null;
  cleanPhone: string;
  copiedId: boolean;
  onCopyId: () => void;
  onOpenShare: () => void;
  onEditStudent: () => void;
  onEditAvatar: () => void;
  unpaidClasses: ClassSession[];
  paidClassesCount: number;
  totalUnpaidAmount: number;
  curriculumsCount: number;
  totalUnits: number;
  completedUnits: number;
  overallPercentage: number;
  activeTab: StudentDetailTabKey;
  setActiveTab: (tab: StudentDetailTabKey) => void;
}

export const StudentDetailHeroCard: React.FC<StudentDetailHeroCardProps> = ({
  currentStudent,
  studentFullName,
  studentAge,
  cleanPhone,
  copiedId,
  onCopyId,
  onOpenShare,
  onEditStudent,
  onEditAvatar,
  unpaidClasses,
  paidClassesCount,
  totalUnpaidAmount,
  curriculumsCount,
  totalUnits,
  completedUnits,
  overallPercentage,
  activeTab,
  setActiveTab,
}) => {
  const levelStyle = getLevelBadgeStyle(currentStudent.currentLevel);
  const pastel = getPastelColorConfig(currentStudent.targetColor);

  return (
    <>
      <div className="bg-gradient-to-br from-white via-slate-50/50 to-sky-50/40 rounded-3xl p-6 sm:p-7 shadow-xs border border-slate-200/90 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4.5 w-full lg:w-auto">
            <button type="button" onClick={onEditAvatar} title="Đổi ảnh đại diện" aria-label="Đổi ảnh đại diện"
              className="relative h-16 w-16 sm:h-20 sm:w-20 rounded-3xl shrink-0 shadow-md ring-4 ring-white hover:ring-sky-200">
              <LearnerAvatar student={currentStudent}/>
              <span className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-sky-700 text-white ring-2 ring-white">
                <Camera size={15}/>
              </span>
            </button>

            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 truncate">
                  {studentFullName}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                    currentStudent.role === 'client'
                      ? 'bg-purple-100 text-purple-800 border border-purple-200'
                      : 'bg-sky-100 text-sky-800 border border-sky-200'
                  }`}
                >
                  {currentStudent.role === 'client' ? 'Khách giải đề' : 'Học viên'}
                </span>
                <button
                  type="button"
                  onClick={onCopyId}
                  className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 flex items-center gap-1 cursor-pointer transition-colors"
                  title="Bấm để sao chép mã học viên"
                >
                  {copiedId ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3 text-slate-400" />
                  )}
                  ID: {currentStudent.id?.substring(0, 6).toUpperCase()}
                </button>
                <span
                  className={`px-2.5 py-0.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                    currentStudent.status === 'inactive'
                      ? 'bg-rose-50 text-rose-800 border border-rose-200'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      currentStudent.status === 'inactive' ? 'bg-rose-500' : 'bg-emerald-500 animate-pulse'
                    }`}
                  />
                  {currentStudent.status === 'inactive' ? 'Tạm nghỉ' : 'Đang theo học'}
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                <span
                  className="inline-flex items-center gap-1.5 font-extrabold px-2.5 py-0.5 rounded-lg border shadow-2xs text-xs"
                  style={{
                    backgroundColor: pastel.lightHex,
                    borderColor: pastel.borderHex,
                    color: pastel.textHex,
                  }}
                  title={`Màu Pastel đại diện: ${pastel.name} (Google Calendar Color #${pastel.colorId})`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shadow-2xs border border-white shrink-0"
                    style={{ backgroundColor: pastel.hex }}
                  />
                  <span>Màu Pastel: {pastel.name}</span>
                  <span className="opacity-75 text-[10px] font-mono font-bold">GCal #{pastel.colorId}</span>
                </span>
                {currentStudent.currentLevel && (
                  <span className={`inline-flex items-center gap-1 font-bold px-2.5 py-0.5 rounded-lg border ${levelStyle.bg}`}>
                    <GraduationCap className="w-3.5 h-3.5" />
                    {currentStudent.currentLevel}
                  </span>
                )}
                {currentStudent.birthYear && (
                  <span className="font-medium text-slate-600 bg-white px-2.5 py-0.5 rounded-lg border border-slate-200 shadow-2xs">
                    Sinh năm: <strong className="text-slate-900 font-bold">{currentStudent.birthYear}</strong>{' '}
                    {studentAge ? `(${studentAge} tuổi)` : ''}
                  </span>
                )}
                {currentStudent.gender && (
                  <span className="font-medium text-slate-600 bg-white px-2.5 py-0.5 rounded-lg border border-slate-200 shadow-2xs">
                    Giới tính:{' '}
                    <strong className="text-slate-900 font-bold">
                      {currentStudent.gender === 'Female'
                        ? 'Nữ'
                        : currentStudent.gender === 'Male'
                        ? 'Nam'
                        : currentStudent.gender}
                    </strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2 w-full lg:w-auto justify-start lg:justify-end border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-100">
            {currentStudent.phone && (
              <>
                <a
                  href={`tel:${currentStudent.phone}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors shadow-2xs"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Gọi điện
                </a>
                {cleanPhone && (
                  <a
                    href={`https://zalo.me/${cleanPhone}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors shadow-2xs"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Nhắn Zalo
                  </a>
                )}
              </>
            )}

            {currentStudent.email && (
              <a
                href={`mailto:${currentStudent.email}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 transition-colors shadow-2xs"
              >
                <Mail className="w-3.5 h-3.5" />
                Email
              </a>
            )}

            <Button
              variant="outline"
              className="rounded-xl text-xs bg-white hover:bg-slate-50 text-slate-700 border-slate-200 cursor-pointer h-9 px-3.5 shadow-2xs"
              onClick={onOpenShare}
            >
              <Share2 className="w-3.5 h-3.5 mr-1.5 text-sky-600" />
              Chia Sẻ Link
            </Button>

            <Button
              className="rounded-xl text-xs bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer h-9 px-4 shadow-sm"
              onClick={onEditStudent}
            >
              <Edit3 className="w-3.5 h-3.5 mr-1.5" />
              Sửa Hồ Sơ
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-6 pt-5 border-t border-slate-200/80 text-xs">
          <div className="bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/40 p-4 rounded-2xl border border-emerald-100/90 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-black uppercase text-emerald-800 tracking-wider">Mục tiêu</span>
              <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Target className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="font-black text-slate-900 truncate text-sm" title={currentStudent.goal || undefined}>
              {currentStudent.goal || '—'}
            </p>
          </div>

          <div className="bg-gradient-to-br from-sky-50/70 via-white to-blue-50/40 p-4 rounded-2xl border border-sky-100/90 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-black uppercase text-sky-800 tracking-wider">Lịch học</span>
              <div className="w-6 h-6 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
                <Clock className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="font-bold text-slate-900 truncate text-xs sm:text-sm" title={currentStudent.schedule || undefined}>
              {currentStudent.schedule || 'Linh động theo tuần'}
            </p>
          </div>

          <div className="bg-gradient-to-br from-purple-50/70 via-white to-indigo-50/40 p-4 rounded-2xl border border-purple-100/90 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-black uppercase text-purple-800 tracking-wider">Học phí / Buổi</span>
              <div className="w-6 h-6 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
                <DollarSign className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="font-black text-purple-950 text-sm">{formatVND(currentStudent.fee || 0)}</p>
          </div>

          <div
            className={`p-4 rounded-2xl shadow-xs flex flex-col justify-between transition-all ${
              unpaidClasses.length > 0
                ? 'bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600 text-white'
                : 'bg-gradient-to-br from-emerald-500 via-teal-500 to-emerald-600 text-white'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-white/90">Học phí kỳ này</span>
              <CreditCard className="w-4 h-4 text-white/90" />
            </div>
            <div>
              <p className="font-black text-sm text-white">
                {unpaidClasses.length > 0 ? `Còn nợ: ${formatVND(totalUnpaidAmount)}` : '✓ Đã đóng đủ'}
              </p>
              <p className="text-[10px] font-semibold mt-0.5 text-white/80">
                {unpaidClasses.length > 0 ? `${unpaidClasses.length} buổi chưa thu` : 'Không có nợ kỳ này'}
              </p>
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-50/70 via-white to-sky-50/40 p-4 rounded-2xl border border-indigo-100/90 shadow-2xs flex flex-col justify-between col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-black uppercase text-indigo-800 tracking-wider">Tiến độ sách</span>
              <div className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <Layers className="w-3.5 h-3.5" />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-black text-indigo-950 text-sm">{overallPercentage}%</span>
                <span className="text-[10px] text-slate-500 font-bold">
                  {completedUnits}/{totalUnits} bài
                </span>
              </div>
              <div className="w-full bg-slate-200/80 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-indigo-500 to-sky-500 h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${overallPercentage}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200/80 overflow-x-auto gap-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('curriculum')}
          className={`py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'curriculum'
              ? 'bg-white text-sky-800 shadow-sm border border-slate-200/80'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          <BookOpen className={`w-4 h-4 ${activeTab === 'curriculum' ? 'text-sky-600' : 'text-slate-400'}`} />
          <span>Tiến Độ Giáo Trình & Sách</span>
          {curriculumsCount > 0 && (
            <span
              className={`text-[11px] px-2 py-0.5 rounded-full font-black ${
                activeTab === 'curriculum' ? 'bg-sky-100 text-sky-800' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {overallPercentage}%
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('classes')}
          className={`py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'classes'
              ? 'bg-white text-amber-900 shadow-sm border border-slate-200/80'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          <Clock className={`w-4 h-4 ${activeTab === 'classes' ? 'text-amber-600' : 'text-slate-400'}`} />
          <span>Nhật Ký Kỳ Này (Chưa Đóng Phí)</span>
          {unpaidClasses.length > 0 && (
            <span className="text-[11px] px-2.5 py-0.5 rounded-full font-black bg-amber-500 text-white shadow-2xs animate-pulse">
              {unpaidClasses.length} buổi
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'history'
              ? 'bg-white text-emerald-900 shadow-sm border border-slate-200/80'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          <Calendar className={`w-4 h-4 ${activeTab === 'history' ? 'text-emerald-600' : 'text-slate-400'}`} />
          <span>Lịch Sử Học Tập Toàn Bộ ({paidClassesCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-white text-indigo-900 shadow-sm border border-slate-200/80'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          <User className={`w-4 h-4 ${activeTab === 'profile' ? 'text-indigo-600' : 'text-slate-400'}`} />
          <span>Thông Tin Cá Nhân & Ghi Chú</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('payment')}
          className={`py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'payment'
              ? 'bg-white text-rose-900 shadow-sm border border-slate-200/80'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          <QrCode className={`w-4 h-4 ${activeTab === 'payment' ? 'text-rose-600' : 'text-slate-400'}`} />
          <span>VietQR & Phiếu Thu Nhanh</span>
        </button>
      </div>
    </>
  );
};
