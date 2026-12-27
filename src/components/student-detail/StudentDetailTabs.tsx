import React from 'react';
import {
  Calendar, ChevronUp, ChevronDown, Share2, Copy, Check, FileText, User,
  GraduationCap, Phone, Mail, Edit3, Search, ExternalLink, CheckCircle2,
  AlertTriangle, Save, Banknote, Compass, MapPin, CalendarDays, Palette,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Student, ClassSession, formatVND, parseDateSafe } from '../../types';
import { getPastelColorConfig } from '../StudentManagementUtils';
import { Button } from '../ui/Button';
import { StudentDetailClassCard } from './StudentDetailClassCard';
import { StudentDetailTabKey } from './StudentDetailHeroCard';

interface StudentDetailTabsProps {
  activeTab: Exclude<StudentDetailTabKey, 'curriculum'>;
  currentStudent: Student;
  studentFullName: string;
  studentAge: number | null;
  unpaidClasses: ClassSession[];
  paidClasses: ClassSession[];
  paidTotalCount?: number;
  hasMoreHistory?: boolean;
  isLoadingHistory?: boolean;
  isLoadingMoreHistory?: boolean;
  historyError?: string | null;
  onLoadMoreHistory?: () => void;
  onRetryHistory?: () => void;
  totalUnpaidDuration: number;
  totalUnpaidAmount: number;
  markClassesAsPaid?: (
    studentId: string,
    classIds: string[],
    studentName: string,
    amount: number,
    unpaidSessions: number
  ) => void;
  sessionSearch: string;
  setSessionSearch: (v: string) => void;
  expandedMonths: Record<string, boolean>;
  toggleMonth: (monthKey: string) => void;
  copiedPhone: boolean;
  copiedLink: boolean;
  publicPortalUrl:string;
  shareStatus:string;
  onCopyText: (text: string, type: 'link' | 'id' | 'phone') => void;
  onEdit: (student: Student) => void;
  onClose: () => void;
  teacherNotes: string;
  setTeacherNotes: (v: string) => void;
  isSavingNotes: boolean;
  onSaveNotes: () => void;
}

export const StudentDetailTabs: React.FC<StudentDetailTabsProps> = ({
  activeTab,
  currentStudent,
  studentFullName,
  studentAge,
  unpaidClasses,
  paidClasses,
  paidTotalCount,
  hasMoreHistory = false,
  isLoadingHistory = false,
  isLoadingMoreHistory = false,
  historyError = null,
  onLoadMoreHistory,
  onRetryHistory,
  totalUnpaidDuration,
  totalUnpaidAmount,
  markClassesAsPaid,
  sessionSearch,
  setSessionSearch,
  expandedMonths,
  toggleMonth,
  copiedPhone,
  copiedLink,
  onCopyText,
  shareStatus,
  publicPortalUrl,
  onEdit,
  onClose,
  teacherNotes,
  setTeacherNotes,
  isSavingNotes,
  onSaveNotes,
}) => {
  if (activeTab === 'classes') {
    return (
      <div className="space-y-5">
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 rounded-2xl p-5 text-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-200" />
              <h4 className="text-base font-black tracking-tight">Học Phí Kỳ Này Cần Thu</h4>
            </div>
            <p className="text-xs text-amber-100 font-medium">
              Tổng cộng <strong>{unpaidClasses.length} buổi</strong> ({totalUnpaidDuration} ca học) • Thành tiền:{' '}
              <strong className="text-white text-sm underline">{formatVND(totalUnpaidAmount)}</strong>
            </p>
          </div>

          {unpaidClasses.length > 0 && markClassesAsPaid && (
            <Button
              onClick={() => {
                const unpaidIds = unpaidClasses.map((c) => c.id);
                markClassesAsPaid(
                  currentStudent.id,
                  unpaidIds,
                  currentStudent.name,
                  totalUnpaidAmount,
                  totalUnpaidDuration
                );
              }}
              className="bg-white hover:bg-amber-50 text-amber-900 font-black shadow-md px-5 py-2.5 rounded-xl text-xs transition-all shrink-0 cursor-pointer"
            >
              <Check className="w-4 h-4 mr-1.5 text-emerald-600" />
              Đánh Dấu Đã Thu Tất Cả ({formatVND(totalUnpaidAmount)})
            </Button>
          )}
        </div>

        {unpaidClasses.length === 0 ? (
          <div className="text-center py-14 bg-slate-50/80 rounded-3xl border border-slate-200 border-dashed space-y-2">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h4 className="text-base font-bold text-slate-800">Tất cả các buổi học kỳ này đã được thanh toán!</h4>
            <p className="text-xs text-slate-500">
              Bạn có thể xem lịch sử các buổi học đã thanh toán ở tab "Lịch Sử Học Tập Toàn Bộ".
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Danh sách {unpaidClasses.length} buổi chưa thu phí:
              </span>
            </div>
            {unpaidClasses.map((cls, idx) => (
              <StudentDetailClassCard
                key={cls.id}
                cls={cls}
                idx={idx}
                isPaid={false}
                currentStudent={currentStudent}
                markClassesAsPaid={markClassesAsPaid}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'history') {
    const filteredPaid = paidClasses.filter((c) => {
      if (!sessionSearch.trim()) return true;
      const term = sessionSearch.toLowerCase();
      return (
        c.topic?.toLowerCase().includes(term) ||
        c.notes?.toLowerCase().includes(term) ||
        c.homework?.toLowerCase().includes(term) ||
        c.date?.includes(term)
      );
    });

    const sortedPaid = [...filteredPaid].sort((a, b) => parseDateSafe(a.date).getTime() - parseDateSafe(b.date).getTime());
    const classesWithIndex = sortedPaid.map((cls, idx) => ({ cls, idx }));
    classesWithIndex.sort((a, b) => parseDateSafe(b.cls.date).getTime() - parseDateSafe(a.cls.date).getTime());

    const groupedClasses: Record<string, { cls: ClassSession; idx: number }[]> = {};
    classesWithIndex.forEach((item) => {
      const date = parseDateSafe(item.cls.date);
      if (isNaN(date.getTime())) return;
      const monthYear = `Tháng ${date.getMonth() + 1}/${date.getFullYear()}`;
      if (!groupedClasses[monthYear]) groupedClasses[monthYear] = [];
      groupedClasses[monthYear].push(item);
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-1">
          <div>
            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600" />
              Lịch Sử Các Buổi Học Đã Đóng Phí
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Toàn bộ nhật ký các buổi học đã hoàn thành và đã thanh toán học phí.
            </p>
          </div>
          <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
            {paidTotalCount ?? paidClasses.length} buổi đã học
          </span>
        </div>

        {(paidClasses.length > 3 || (paidTotalCount ?? 0) > 3 || sessionSearch.trim().length > 0) && (
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={sessionSearch}
              onChange={(e) => setSessionSearch(e.target.value)}
              placeholder="Tìm kiếm buổi học theo chủ đề, bài tập hoặc ngày..."
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-slate-200 rounded-xl outline-none focus:border-sky-500 transition-colors"
            />
          </div>
        )}

        {isLoadingHistory && paidClasses.length === 0 ? (
          <div className="text-center py-14 bg-slate-50/80 rounded-3xl border border-slate-200 space-y-2">
            <div className="w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-slate-600 font-bold text-sm">Đang tải lịch sử buổi học...</p>
          </div>
        ) : historyError && paidClasses.length === 0 ? (
          <div className="text-center py-12 bg-rose-50/70 rounded-3xl border border-rose-200 space-y-3">
            <p className="text-rose-700 font-bold text-sm">Không thể tải lịch sử buổi học</p>
            <p className="text-xs text-rose-500">{historyError}</p>
            {onRetryHistory && (
              <Button variant="secondary" onClick={onRetryHistory} className="text-xs px-4 py-2 rounded-xl cursor-pointer">
                Thử lại
              </Button>
            )}
          </div>
        ) : paidClasses.length === 0 ? (
          <div className="text-center py-14 bg-slate-50/80 rounded-3xl border border-slate-200 border-dashed space-y-2">
            <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-slate-600 font-bold text-sm">Chưa có lịch sử các buổi học đã đóng phí.</p>
            <p className="text-xs text-slate-400">
              Khi bạn đánh dấu thanh toán ở tab "Nhật Ký Kỳ Này", các buổi học sẽ được chuyển vào đây.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {Object.entries(groupedClasses).map(([monthYear, monthClasses]) => (
              <div key={monthYear} className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
                <button
                  type="button"
                  onClick={() => toggleMonth(monthYear)}
                  className="w-full px-5 py-4 flex justify-between items-center bg-gradient-to-r from-slate-50 to-white hover:bg-slate-100/80 transition-colors cursor-pointer"
                >
                  <div className="font-bold text-slate-800 text-xs sm:text-sm flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-sky-600" />
                    <span>{monthYear}</span>
                    <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      {monthClasses.length} buổi
                    </span>
                  </div>
                  <div className="p-1 rounded-lg bg-white text-slate-500 border border-slate-200 shadow-2xs">
                    {expandedMonths[monthYear] ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>
                {expandedMonths[monthYear] && (
                  <div className="p-4 space-y-3 border-t border-slate-100 bg-slate-50/40">
                    {monthClasses.map(({ cls, idx }) => (
                      <StudentDetailClassCard
                        key={cls.id}
                        cls={cls}
                        idx={idx}
                        isPaid={true}
                        currentStudent={currentStudent}
                        markClassesAsPaid={markClassesAsPaid}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}

            {(hasMoreHistory || isLoadingMoreHistory) && onLoadMoreHistory && (
              <div className="pt-2 flex flex-col items-center gap-2">
                <p className="text-xs text-slate-400">
                  Đang hiển thị {paidClasses.length} / {paidTotalCount ?? paidClasses.length} buổi đã thanh toán
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isLoadingMoreHistory}
                  onClick={onLoadMoreHistory}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 text-sky-700 cursor-pointer"
                >
                  {isLoadingMoreHistory ? 'Đang tải thêm...' : 'Xem thêm buổi học cũ'}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'profile') {
    const pastel = getPastelColorConfig(currentStudent.targetColor);
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h5 className="font-black text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <User className="w-4 h-4 text-sky-600" />
              Thông Tin Cá Nhân & Liên Hệ
            </h5>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                onClose();
                onEdit(currentStudent);
              }}
              className="text-xs font-bold text-slate-700 rounded-xl"
            >
              <Edit3 className="w-3.5 h-3.5 mr-1" /> Sửa thông tin
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
            <div className="bg-slate-50/90 p-4 rounded-2xl border border-slate-200/70 shadow-2xs space-y-1">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-sky-600" /> Họ và tên đầy đủ
              </p>
              <p className="text-sm font-black text-slate-900">{studentFullName}</p>
            </div>

            <div className="bg-slate-50/90 p-4 rounded-2xl border border-slate-200/70 shadow-2xs space-y-1">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 text-indigo-600" /> Năm sinh / Độ tuổi
              </p>
              <p className="text-sm font-black text-slate-900">
                {currentStudent.birthYear || '—'} {studentAge ? `(${studentAge} tuổi)` : ''}
              </p>
            </div>

            <div className="bg-slate-50/90 p-4 rounded-2xl border border-slate-200/70 shadow-2xs space-y-1">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-purple-600" /> Giới tính
              </p>
              <p className="text-sm font-black text-slate-900">
                {currentStudent.gender === 'Female'
                  ? 'Nữ'
                  : currentStudent.gender === 'Male'
                  ? 'Nam'
                  : currentStudent.gender || '—'}
              </p>
            </div>

            <div className="bg-slate-50/90 p-4 rounded-2xl border border-slate-200/70 shadow-2xs space-y-1">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-emerald-600" /> Số điện thoại
              </p>
              <div className="flex items-center justify-between">
                <p className="text-sm font-black text-slate-900">{currentStudent.phone || '—'}</p>
                {currentStudent.phone && (
                  <button
                    type="button"
                    onClick={() => onCopyText(currentStudent.phone || '', 'phone')}
                    className="text-[10px] text-sky-600 hover:text-sky-800 font-bold underline cursor-pointer"
                  >
                    {copiedPhone ? 'Đã chép' : 'Sao chép'}
                  </button>
                )}
              </div>
            </div>

            <div className="bg-slate-50/90 p-4 rounded-2xl border border-slate-200/70 shadow-2xs space-y-1">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-rose-600" /> Email
              </p>
              <p className="text-sm font-black text-slate-900 truncate">{currentStudent.email || '—'}</p>
            </div>

            <div className="bg-slate-50/90 p-4 rounded-2xl border border-slate-200/70 shadow-2xs space-y-1">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-amber-600" /> Trình độ mục tiêu
              </p>
              <p className="text-sm font-black text-emerald-700">
                {currentStudent.currentLevel || currentStudent.goal || '—'}
              </p>
            </div>

            <div className="bg-slate-50/90 p-4 rounded-2xl border border-slate-200/70 shadow-2xs space-y-1 sm:col-span-2 lg:col-span-3">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-pink-600" /> Màu sắc Pastel & Đồng bộ Google Calendar
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-3">
                  <span
                    className="w-7 h-7 rounded-xl shadow-xs border-2 border-white flex items-center justify-center text-xs font-bold"
                    style={{ backgroundColor: pastel.hex }}
                  />
                  <div>
                    <p className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <span>{pastel.name}</span>
                      <span className="font-mono text-xs text-slate-500 font-semibold">{pastel.hex}</span>
                    </p>
                    <p className="text-xs text-slate-500 font-medium">
                      Mã màu trên Google Calendar: <strong className="text-slate-800 font-bold">Màu #{pastel.colorId}</strong>
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onEdit(currentStudent)}
                  className="text-xs font-bold rounded-xl border-slate-200 hover:bg-slate-100 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 mr-1" />
                  Đổi màu học viên
                </Button>
              </div>
            </div>

            <div className="bg-slate-50/90 p-4 rounded-2xl border border-slate-200/70 shadow-2xs space-y-1 sm:col-span-2 lg:col-span-3">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-teal-600" /> Địa chỉ liên hệ
              </p>
              <p className="text-sm font-bold text-slate-800">{currentStudent.address || '—'}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 space-y-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <h5 className="font-black text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-600" />
              Ghi Chú Sư Phạm & Định Hướng Đào Tạo
            </h5>
            <Button
              size="sm"
              onClick={onSaveNotes}
              disabled={isSavingNotes}
              className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl px-4 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 mr-1" />
              {isSavingNotes ? 'Đang lưu...' : 'Lưu Ghi Chú'}
            </Button>
          </div>
          <p className="text-xs text-slate-400">
            Bạn có thể chỉnh sửa ghi chú, nhận xét năng lực hoặc lộ trình trực tiếp tại đây và bấm{' '}
            <strong>Lưu Ghi Chú</strong>.
          </p>
          <textarea
            value={teacherNotes}
            onChange={(e) => setTeacherNotes(e.target.value)}
            rows={6}
            placeholder="Nhập ghi chú định hướng đào tạo, lưu ý về tính cách, năng khiếu, điểm cần cải thiện của học viên..."
            className="w-full p-4 text-xs sm:text-sm bg-slate-50/80 border border-slate-200 rounded-2xl outline-none focus:border-sky-500 focus:bg-white transition-all text-slate-800 leading-relaxed font-sans"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
        <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h4 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Banknote className="w-5 h-5 text-emerald-600" />
              Tiện Ích Thu Phí & Cổng Thanh Toán VietQR
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Mã thanh toán học phí tự động đính kèm tên học viên và số tiền kỳ này.
            </p>
          </div>
          <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-2 rounded-2xl text-xs font-bold">
            Số tiền cần thu: {formatVND(totalUnpaidAmount)}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="space-y-4 bg-slate-50 p-6 rounded-2xl border border-slate-200/80">
            <h5 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Share2 className="w-4 h-4 text-sky-600" />
              Cổng Học Viên / Tra Cứu Trực Tuyến
            </h5>
            <p className="text-xs text-slate-600 leading-relaxed">
              Chỉ gửi liên kết hoặc mã QR cho học viên này hoặc phụ huynh của em. Người có liên kết
              có thể xem lịch học, học phí và truy cập bài tập.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={publicPortalUrl}
                className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none text-slate-700 font-mono"
              />
              <Button
                variant={copiedLink ? 'default' : 'secondary'}
                className="px-4 py-2 rounded-xl text-xs shrink-0 cursor-pointer"
                disabled={!publicPortalUrl}
                onClick={() => onCopyText(publicPortalUrl, 'link')}
              >
                {copiedLink ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4 text-slate-600" />}
              </Button>
            </div>
            <div className="flex items-center gap-4 flex-wrap pt-1">
              <a
                href={publicPortalUrl || undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-800 underline"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Mở thử giao diện học viên
              </a>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center p-6 bg-white rounded-2xl border border-slate-200 shadow-2xs text-center space-y-3">
            {publicPortalUrl ? <QRCodeSVG value={publicPortalUrl} size={180} level="Q" includeMargin={true} /> : shareStatus}
            <p className="text-[11px] font-bold text-slate-500">Mã QR Cổng Học Viên: {studentFullName}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
