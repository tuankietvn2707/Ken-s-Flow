import React, { useState } from 'react';
import { Student, ClassSession, formatVND, parseDateSafe } from '../types';
import {
  BookOpen,
  Calendar,
  ChevronUp,
  ChevronDown,
  Share2,
  Copy,
  Check,
  Paperclip,
  FileText,
  User,
  GraduationCap,
  Sparkles,
  DollarSign,
  Phone,
  Mail,
  Clock,
  Target,
  Layers,
  Edit3
} from 'lucide-react';
import { getAvatarColor } from './StudentManagementUtils';
import { Button } from './ui/Button';
import { Card, CardContent } from './ui/Card';
import { Modal } from './ui/Modal';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from '../firebase';
import { collection, getDocs } from 'firebase/firestore';
import { downloadBase64File } from '../lib/utils';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';
import { CurriculumTracker } from './curriculum/CurriculumTracker';

interface Props {
  student: Student;
  classes: ClassSession[];
  onClose: () => void;
  onEdit: (student: Student) => void;
  onUpdateStudent?: (student: Student) => void;
  markClassesAsPaid?: (studentId: string, classIds: string[], studentName: string, amount: number, unpaidSessions: number) => void;
}

export default function StudentDetail({
  student,
  classes,
  onClose,
  onEdit,
  onUpdateStudent,
  markClassesAsPaid
}: Props) {
  const [currentStudent, setCurrentStudent] = useState<Student>(student);
  const [activeTab, setActiveTab] = useState<'curriculum' | 'classes' | 'history' | 'profile'>('curriculum');
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleUpdateStudentInternal = (updated: Student) => {
    setCurrentStudent(updated);
    if (onUpdateStudent) {
      onUpdateStudent(updated);
    }
  };

  const toggleMonth = (monthKey: string) => {
    setExpandedMonths(prev => ({ ...prev, [monthKey]: !prev[monthKey] }));
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
      toast.success('Đã sao chép liên kết vào bộ nhớ tạm!');
    } catch (err) {
      console.error('Failed to copy text: ', err);
      toast.error('Không thể sao chép liên kết.');
    }
  };

  const getUnpaidAmount = () => {
    const unpaidSessions = classes.filter(c => c.studentId === currentStudent.id && !c.isPaid);
    const totalDuration = unpaidSessions.reduce((sum, c) => sum + (c.duration !== undefined ? Number(c.duration) : 1), 0);
    return totalDuration * currentStudent.fee;
  };

  const calculateTimeRange = (startTime: string | undefined, durationSessions: number) => {
    if (!startTime) return '';
    const [hours, minutes] = startTime.split(':').map(Number);
    if (isNaN(hours) || isNaN(minutes)) return startTime;
    
    const totalMinutes = hours * 60 + minutes + (durationSessions * 90);
    const endHours = Math.floor(totalMinutes / 60) % 24;
    const endMinutes = Math.round(totalMinutes % 60);
    
    const pad = (n: number) => n.toString().padStart(2, '0');
    
    return `${startTime} - ${pad(endHours)}:${pad(endMinutes)}`;
  };

  // Curriculums count & stats for badge
  const curriculums = currentStudent.curriculums || [];
  const totalUnits = curriculums.reduce((sum, c) => sum + (c.units?.length || c.totalUnits || 0), 0);
  const completedUnits = curriculums.reduce((sum, c) => sum + (c.completedUnits || 0), 0);
  const overallPercentage = totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;

  const renderClassCard = (cls: ClassSession, idx: number, isPaid: boolean) => (
    <motion.div 
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.03 + (idx * 0.02), duration: 0.3 }}
      key={cls.id}
    >
      <div className={`bg-white rounded-2xl border ${isPaid ? 'border-slate-200/90' : 'border-sky-200/90 shadow-xs'} overflow-hidden transition-all hover:border-slate-300`}>
        {/* Card Header */}
        <div className={`px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2.5 ${isPaid ? 'bg-slate-50/70 border-slate-100' : 'bg-sky-50/60 border-sky-100/80'}`}>
          <div className="flex items-center flex-wrap gap-2.5">
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-lg ${isPaid ? 'bg-white text-slate-800 border border-slate-200' : 'bg-sky-600 text-white'}`}>
              {cls.type === 'exam_solve' ? 'Course' : 'Buổi'} {idx + 1}
            </span>
            <span className="text-xs font-semibold text-slate-600">
              {!isNaN(parseDateSafe(cls.date).getTime()) ? parseDateSafe(cls.date).toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }) : 'Invalid date'}
            </span>
            {cls.time && (
              <span className="text-[11px] font-medium text-slate-500 bg-white/80 px-2 py-0.5 rounded-md border border-slate-200/60">
                {calculateTimeRange(cls.time, cls.duration)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">
              {cls.duration} {cls.type === 'exam_solve' ? 'khoá' : 'buổi'}
            </span>
            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
              {isPaid ? 'Đã đóng phí' : 'Chưa thanh toán'}
            </span>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-5 space-y-4">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Chủ đề & Nội dung bài học
            </span>
            <h5 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
              {cls.topic || '—'}
            </h5>
          </div>

          {/* Feedback & Observations Grid */}
          {(cls.strengths || cls.weaknesses || cls.remedies) && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
              {cls.strengths && (
                <div className="p-3.5 rounded-xl bg-emerald-50/40 border border-emerald-100/70 space-y-1">
                  <p className="font-bold text-emerald-800 flex items-center gap-1.5 text-[11px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    Ưu điểm / Tiếp thu tốt
                  </p>
                  <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{cls.strengths}</p>
                </div>
              )}
              {cls.weaknesses && (
                <div className="p-3.5 rounded-xl bg-rose-50/40 border border-rose-100/70 space-y-1">
                  <p className="font-bold text-rose-800 flex items-center gap-1.5 text-[11px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                    Cần lưu ý / Chưa vững
                  </p>
                  <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{cls.weaknesses}</p>
                </div>
              )}
              {cls.remedies && (
                <div className="p-3.5 rounded-xl bg-amber-50/40 border border-amber-100/70 space-y-1">
                  <p className="font-bold text-amber-800 flex items-center gap-1.5 text-[11px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                    Khắc phục & Luyện tập
                  </p>
                  <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{cls.remedies}</p>
                </div>
              )}
            </div>
          )}

          {/* Next Lesson Prep */}
          {cls.nextLessonPrep && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60 text-xs space-y-1">
              <span className="font-bold text-slate-700 block text-[11px]">📝 Chuẩn bị cho buổi học tiếp theo:</span>
              <p className="text-slate-600 whitespace-pre-wrap leading-relaxed">{cls.nextLessonPrep}</p>
            </div>
          )}

          {/* Homework Attachment */}
          {cls.homeworkFile && (
            <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 bg-white text-sky-600 rounded-lg border border-slate-200 shadow-2xs shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate max-w-[200px] sm:max-w-md">
                    {cls.homeworkFile.name}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {(cls.homeworkFile.size / 1024).toFixed(1)} KB • Tệp đính kèm
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!cls.homeworkFile) return;
                  if (cls.homeworkFile.data === 'chunked') {
                    const tutorId = auth.currentUser?.uid;
                    if (!tutorId) {
                      toast.error('Không tìm thấy thông tin gia sư.');
                      return;
                    }
                    const toastId = toast.loading('Đang chuẩn bị tải tệp về...');
                    try {
                      const chunksRef = collection(db, `users/${tutorId}/classes/${cls.id}/chunks`);
                      const snapshot = await getDocs(chunksRef);
                      let sortedChunks = snapshot.docs.map(d => d.data());
                      sortedChunks.sort((a, b) => a.chunkIndex - b.chunkIndex);
                      const fullBase64 = sortedChunks.map(c => c.data).join('');
                      downloadBase64File(fullBase64, cls.homeworkFile.name);
                      toast.dismiss(toastId);
                      toast.success('Tải tệp xuống thành công!');
                    } catch (error) {
                      console.error("Error downloading chunked file:", error);
                      toast.dismiss(toastId);
                      toast.error('Lỗi khi tải tệp. Vui lòng thử lại.');
                    }
                  } else {
                    try {
                      downloadBase64File(cls.homeworkFile.data, cls.homeworkFile.name);
                      toast.success('Đang tải file...');
                    } catch (error) {
                      console.error("Error direct download:", error);
                      toast.error('Lỗi khi tải tệp.');
                    }
                  }
                }}
                className="px-3 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Paperclip className="w-3.5 h-3.5" /> Tải về
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );

  const studentFullName = currentStudent.lastName && currentStudent.firstName 
    ? `${currentStudent.lastName} ${currentStudent.firstName}` 
    : (currentStudent.name || 'Học viên');

  const unpaidClasses = classes.filter(c => c.studentId === currentStudent.id && !c.isPaid);
  const paidClasses = classes.filter(c => c.studentId === currentStudent.id && c.isPaid);

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`Hồ Sơ Học Viên: ${studentFullName}`}
      maxWidth="4xl"
    >
      <div className="space-y-6 flex-1 text-slate-800">
        {/* TOP PROFILE HEADER CARD */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200/90 relative overflow-hidden">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div className="flex items-center gap-4 w-full md:w-auto">
              <div className={`h-14 w-14 sm:h-16 sm:w-16 rounded-2xl flex items-center justify-center font-bold text-xl sm:text-2xl shrink-0 shadow-2xs border border-slate-100 ${getAvatarColor(currentStudent.id)}`}>
                {currentStudent.firstName ? currentStudent.firstName.charAt(0).toUpperCase() : currentStudent.name.charAt(0).toUpperCase()}
              </div>
              
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 truncate">
                    {studentFullName}
                  </h3>
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200/60">
                    {currentStudent.role === 'client' ? 'Khách giải đề' : 'Học viên'}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-medium bg-slate-100 text-slate-500 border border-slate-200/60">
                    ID: {currentStudent.id?.substring(0, 6).toUpperCase()}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 text-xs text-slate-500 flex-wrap">
                  {currentStudent.currentLevel && (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/60">
                      <GraduationCap className="w-3.5 h-3.5" />
                      {currentStudent.currentLevel}
                    </span>
                  )}
                  {currentStudent.birthYear && (
                    <span>Sinh năm: <strong className="text-slate-700 font-semibold">{currentStudent.birthYear}</strong></span>
                  )}
                  {currentStudent.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span className="text-slate-700 font-medium">{currentStudent.phone}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 w-full md:w-auto justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
              <Button
                variant="outline"
                className="rounded-xl text-xs bg-white hover:bg-slate-50 text-slate-700 border-slate-200 cursor-pointer h-8.5 px-3.5"
                onClick={() => setShowShareModal(true)}
              >
                <Share2 className="w-3.5 h-3.5 mr-1.5 text-sky-600" />
                Chia Sẻ Link
              </Button>
              <Button
                className="rounded-xl text-xs bg-sky-600 hover:bg-sky-700 text-white font-semibold cursor-pointer h-8.5 px-3.5 shadow-2xs"
                onClick={() => {
                  onClose();
                  onEdit(currentStudent);
                }}
              >
                <Edit3 className="w-3.5 h-3.5 mr-1.5" />
                Sửa Hồ Sơ
              </Button>
            </div>
          </div>

          {/* Quick Info Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5 pt-4 border-t border-slate-100 text-xs">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60">
              <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1 mb-0.5">
                <Target className="w-3 h-3 text-emerald-600" /> Mục tiêu
              </p>
              <p className="font-bold text-slate-800 truncate" title={currentStudent.goal || undefined}>
                {currentStudent.goal || '—'}
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60">
              <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1 mb-0.5">
                <Clock className="w-3 h-3 text-sky-600" /> Lịch học
              </p>
              <p className="font-semibold text-slate-800 truncate" title={currentStudent.schedule || undefined}>
                {currentStudent.schedule || 'Linh động theo tuần'}
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60">
              <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1 mb-0.5">
                <DollarSign className="w-3 h-3 text-amber-600" /> Học phí / Buổi
              </p>
              <p className="font-bold text-slate-800">
                {formatVND(currentStudent.fee || 0)}
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60">
              <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1 mb-0.5">
                <Layers className="w-3 h-3 text-indigo-600" /> Tiến độ giáo trình
              </p>
              <p className="font-bold text-slate-800">
                {curriculums.length > 0 ? `${curriculums.length} bộ (${overallPercentage}%)` : 'Chưa thiết lập'}
              </p>
            </div>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="flex bg-slate-100/80 p-1 rounded-xl border border-slate-200 overflow-x-auto gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('curriculum')}
            className={`py-2 px-3.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'curriculum'
                ? 'bg-white text-sky-700 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <BookOpen className={`w-3.5 h-3.5 ${activeTab === 'curriculum' ? 'text-sky-600' : 'text-slate-400'}`} />
            <span>Tiến Độ Giáo Trình</span>
            {curriculums.length > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${activeTab === 'curriculum' ? 'bg-sky-100 text-sky-700' : 'bg-slate-200 text-slate-600'}`}>
                {overallPercentage}%
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('classes')}
            className={`py-2 px-3.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'classes'
                ? 'bg-white text-sky-700 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Clock className={`w-3.5 h-3.5 ${activeTab === 'classes' ? 'text-blue-600' : 'text-slate-400'}`} />
            <span>Nhật Ký Kỳ Này</span>
            {unpaidClasses.length > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${activeTab === 'classes' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-600'}`}>
                {unpaidClasses.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-2 px-3.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'history'
                ? 'bg-white text-sky-700 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Calendar className={`w-3.5 h-3.5 ${activeTab === 'history' ? 'text-emerald-600' : 'text-slate-400'}`} />
            <span>Lịch Sử Học Tập ({paidClasses.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`py-2 px-3.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-white text-sky-700 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <User className={`w-3.5 h-3.5 ${activeTab === 'profile' ? 'text-indigo-600' : 'text-slate-400'}`} />
            <span>Thông Tin & Ghi Chú</span>
          </button>
        </div>

        {/* TAB CONTENTS */}
        <div>
          {/* TAB 1: CURRICULUM TRACKER */}
          {activeTab === 'curriculum' && (
            <div className="space-y-6">
              <CurriculumTracker
                student={currentStudent}
                onUpdateStudent={handleUpdateStudentInternal}
              />
            </div>
          )}

          {/* TAB 2: CURRENT PERIOD CLASSES */}
          {activeTab === 'classes' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-sky-600" />
                  Nhật Ký Kỳ Hiện Tại (Chưa Đóng Phí)
                </h4>
                <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                  {unpaidClasses.length} buổi
                </span>
              </div>

              {unpaidClasses.length === 0 ? (
                <div className="text-center py-10 bg-slate-50/60 rounded-2xl border border-slate-200 border-dashed space-y-1.5">
                  <Clock className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-slate-700 font-semibold text-sm">Không có buổi học nào chưa đóng phí trong kỳ này.</p>
                  <p className="text-xs text-slate-400">Tất cả các buổi học trước đó đã được đối soát và lưu vào lịch sử.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {(() => {
                    const sortedUnpaid = [...unpaidClasses].sort((a, b) => parseDateSafe(a.date).getTime() - parseDateSafe(b.date).getTime());
                    const paidCount = paidClasses.length;
                    return sortedUnpaid.map((cls, idx) => renderClassCard(cls, paidCount + idx, false));
                  })()}
                </div>
              )}

              {/* Financial card */}
              <div className="bg-gradient-to-r from-sky-50 to-blue-50/80 border border-sky-100 p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold text-sky-700 uppercase tracking-wider mb-0.5">Tổng Học Phí Kỳ Này</p>
                  <div className="flex items-baseline gap-2">
                    <p className="text-xl sm:text-2xl font-black text-slate-900">{formatVND(getUnpaidAmount())}</p>
                    <span className="text-xs font-semibold text-slate-600 bg-white px-2 py-0.5 rounded-md border border-sky-100">
                      {unpaidClasses.reduce((sum, c) => sum + (c.duration !== undefined ? Number(c.duration) : 1), 0)} buổi
                    </span>
                  </div>
                </div>

                {markClassesAsPaid && getUnpaidAmount() > 0 && (
                  <Button 
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const unpaid = classes.filter(c => c.studentId === currentStudent.id && !c.isPaid);
                      const unpaidIds = unpaid.map(c => c.id);
                      if (unpaidIds.length > 0) {
                        const duration = unpaid.reduce((sum, c) => sum + (c.duration !== undefined ? Number(c.duration) : 1), 0);
                        markClassesAsPaid(currentStudent.id, unpaidIds, currentStudent.name, duration * currentStudent.fee, duration);
                      }
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs px-5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer"
                  >
                    <Check className="w-4 h-4 mr-1.5" />
                    Đánh Dấu Đã Thanh Toán
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: LEARNING HISTORY (PAID) */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-600" />
                  Lịch Sử Các Buổi Học Đã Đóng Phí
                </h4>
                <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                  {paidClasses.length} buổi đã học
                </span>
              </div>

              {paidClasses.length === 0 ? (
                <div className="text-center py-10 bg-slate-50/60 rounded-2xl border border-slate-200 border-dashed space-y-1.5">
                  <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-slate-600 font-semibold text-sm">Chưa có lịch sử các buổi học đã đóng phí.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {(() => {
                    const sortedPaid = [...paidClasses].sort((a, b) => parseDateSafe(a.date).getTime() - parseDateSafe(b.date).getTime());
                    const classesWithIndex = sortedPaid.map((cls, idx) => ({ cls, idx }));
                    classesWithIndex.sort((a, b) => parseDateSafe(b.cls.date).getTime() - parseDateSafe(a.cls.date).getTime());

                    const groupedClasses: Record<string, {cls: ClassSession, idx: number}[]> = {};
                    classesWithIndex.forEach(item => {
                      const date = parseDateSafe(item.cls.date);
                      if (isNaN(date.getTime())) return;
                      const monthYear = `Tháng ${date.getMonth() + 1}/${date.getFullYear()}`;
                      if (!groupedClasses[monthYear]) {
                        groupedClasses[monthYear] = [];
                      }
                      groupedClasses[monthYear].push(item);
                    });

                    return Object.entries(groupedClasses).map(([monthYear, monthClasses]) => (
                      <div key={monthYear} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                        <button
                          type="button"
                          onClick={() => toggleMonth(monthYear)}
                          className="w-full px-5 py-3.5 flex justify-between items-center bg-slate-50/80 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <div className="font-bold text-slate-800 text-xs sm:text-sm flex items-center gap-2">
                            <span>{monthYear}</span>
                            <span className="text-xs font-normal text-slate-500">
                              ({monthClasses.length} buổi)
                            </span>
                          </div>
                          <div className="p-1 rounded-lg bg-white text-slate-500 border border-slate-200 shadow-2xs">
                            {expandedMonths[monthYear] ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </div>
                        </button>
                        {expandedMonths[monthYear] && (
                          <div className="p-4 space-y-3 border-t border-slate-100">
                            {monthClasses.map(({ cls, idx }) => renderClassCard(cls, idx, true))}
                          </div>
                        )}
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: FULL PROFILE & NOTES */}
          {activeTab === 'profile' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 shadow-2xs">
                <h5 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <User className="w-4 h-4 text-sky-600" />
                  Thông Tin Cá Nhân & Liên Hệ
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">Họ và tên đầy đủ</p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5">{studentFullName}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">Năm sinh / Giới tính</p>
                    <p className="text-sm font-semibold text-slate-800 mt-0.5">
                      {currentStudent.birthYear || '—'} / {currentStudent.gender === 'Female' ? 'Nữ' : currentStudent.gender === 'Male' ? 'Nam' : (currentStudent.gender || '—')}
                    </p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">Số điện thoại</p>
                    <p className="text-sm font-semibold text-slate-800 mt-0.5">{currentStudent.phone || '—'}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">Email</p>
                    <p className="text-sm font-semibold text-slate-800 mt-0.5">{currentStudent.email || '—'}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 sm:col-span-2">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">Địa chỉ liên hệ</p>
                    <p className="text-sm font-semibold text-slate-800 mt-0.5">{currentStudent.address || '—'}</p>
                  </div>
                </div>
              </div>

              {/* Teaching direction & notes */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-3 shadow-2xs">
                <h5 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <FileText className="w-4 h-4 text-sky-600" />
                  Định Hướng Đào Tạo & Ghi Chú Riêng
                </h5>
                <div className="p-4 rounded-xl bg-sky-50/30 border border-sky-100/70 text-xs font-normal text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {currentStudent.notes || 'Chưa có ghi chú định hướng cụ thể.'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SHARE MODAL */}
        <AnimatePresence>
          {showShareModal && (
            <Modal
              isOpen={true}
              onClose={() => setShowShareModal(false)}
              title="Chia Sẻ Cổng Học Viên / Public Link"
              maxWidth="md"
            >
              <div className="flex flex-col items-center py-4 space-y-5 text-center">
                <div className="bg-sky-50 text-sky-800 p-4 rounded-2xl text-xs font-medium border border-sky-100 w-full leading-relaxed">
                  Học viên quét mã QR hoặc truy cập đường link để xem thời khóa biểu, giáo trình theo dõi và lịch sử buổi học của mình.
                </div>
                
                <div className="p-4 bg-white rounded-2xl shadow-sm border border-slate-200">
                  <QRCodeSVG 
                    value={`${window.location.origin}/shared/${auth.currentUser?.uid}/${currentStudent.id}`} 
                    size={200}
                    level="Q"
                    includeMargin={true}
                  />
                </div>

                <div className="w-full space-y-2 text-left">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Liên kết truy cập:</label>
                  <div className="flex items-center gap-2">
                    <input 
                      type="text" 
                      readOnly 
                      value={`${window.location.origin}/shared/${auth.currentUser?.uid}/${currentStudent.id}`}
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none text-slate-700 font-mono"
                    />
                    <Button 
                      variant={copiedLink ? "default" : "secondary"}
                      className="px-4 py-2 rounded-xl text-xs shrink-0 cursor-pointer"
                      onClick={() => copyToClipboard(`${window.location.origin}/shared/${auth.currentUser?.uid}/${currentStudent.id}`)}
                    >
                      {copiedLink ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4 text-slate-600" />}
                    </Button>
                  </div>
                </div>
              </div>
            </Modal>
          )}
        </AnimatePresence>
      </div>
    </Modal>
  );
}
