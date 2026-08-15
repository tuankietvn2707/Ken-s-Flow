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
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 + (idx * 0.03), duration: 0.4 }}
      key={cls.id}
    >
      <Card className="overflow-hidden border border-slate-200/80 shadow-xs bg-white rounded-3xl">
        <div className={`${isPaid ? 'bg-emerald-50/70 border-emerald-100' : 'bg-sky-50/70 border-sky-100'} px-5 py-3.5 border-b flex justify-between items-center`}>
          <div className={`font-bold ${isPaid ? 'text-emerald-900' : 'text-sky-950'} flex items-center flex-wrap gap-2 text-xs sm:text-sm`}>
            <span>{cls.type === 'exam_solve' ? 'Course' : 'Buổi'} {idx + 1}</span>
            <span className="opacity-70 font-medium">
              ({!isNaN(parseDateSafe(cls.date).getTime()) ? parseDateSafe(cls.date).toLocaleDateString('vi-VN') : 'Invalid date'})
            </span>
            {cls.time && (
              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${isPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-sky-100 text-sky-700'}`}>
                {calculateTimeRange(cls.time, cls.duration)}
              </span>
            )}
          </div>
          <div className={`text-xs font-black px-2.5 py-0.5 rounded-full border ${isPaid ? 'text-emerald-700 bg-emerald-100/60 border-emerald-200' : 'text-sky-700 bg-sky-100/60 border-sky-200'}`}>
            {cls.duration} {cls.type === 'exam_solve' ? 'khoá' : 'buổi'}
          </div>
        </div>
        <CardContent className="p-5 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-sky-600" />
              Nội dung bài học / Topic
            </p>
            <p className="text-slate-900 font-extrabold text-base tracking-tight">{cls.topic || '—'}</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div className="bg-emerald-50/50 p-3.5 rounded-2xl border border-emerald-100/60">
              <p className="font-extrabold text-emerald-800 mb-1 flex items-center gap-1 uppercase tracking-wide text-[11px]">👍 Ưu điểm / Strengths</p>
              <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{cls.strengths || '—'}</p>
            </div>
            <div className="bg-rose-50/50 p-3.5 rounded-2xl border border-rose-100/60">
              <p className="font-extrabold text-rose-800 mb-1 flex items-center gap-1 uppercase tracking-wide text-[11px]">👎 Nhược điểm / Weaknesses</p>
              <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{cls.weaknesses || '—'}</p>
            </div>
            <div className="bg-amber-50/50 p-3.5 rounded-2xl border border-amber-100/60">
              <p className="font-extrabold text-amber-800 mb-1 flex items-center gap-1 uppercase tracking-wide text-[11px]">🛠️ Khắc phục / Remedies</p>
              <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{cls.remedies || '—'}</p>
            </div>
            {cls.nextLessonPrep && (
              <div className="md:col-span-2 lg:col-span-3 bg-sky-50/40 p-3.5 rounded-2xl border border-sky-100/60">
                <p className="font-extrabold text-sky-800 mb-1 flex items-center gap-1 uppercase tracking-wide text-[11px]">📝 Chuẩn bị buổi tới / Next Lesson Prep</p>
                <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{cls.nextLessonPrep}</p>
              </div>
            )}
            {cls.homeworkFile && (
              <div className="md:col-span-2 lg:col-span-3 bg-sky-50/70 border border-sky-100 rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white text-sky-600 rounded-xl border border-sky-100 shadow-2xs shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-sky-700 uppercase tracking-wider mb-0.5">📚 Bài tập đính kèm</p>
                    <p className="text-xs font-black text-slate-800 truncate max-w-[200px] sm:max-w-md">{cls.homeworkFile.name}</p>
                    <p className="text-[10px] text-slate-400">
                      {(cls.homeworkFile.size / 1024).toFixed(1)} KB • {cls.homeworkFile.name.split('.').pop()?.toUpperCase()}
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
                  className="px-3 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Paperclip className="w-3.5 h-3.5" /> Tải bài tập
                </button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );

  const studentFullName = currentStudent.lastName && currentStudent.firstName 
    ? `${currentStudent.lastName} ${currentStudent.firstName}` 
    : (currentStudent.name || 'Học viên');

  const unpaidClasses = classes.filter(c => c.studentId === currentStudent.id && !c.isPaid);
  const paidClasses = classes.filter(c => c.studentId === currentStudent.id && !c.isPaid ? false : c.isPaid);

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`Hồ Sơ: ${studentFullName}`}
      maxWidth="4xl"
    >
      <div className="space-y-6 flex-1 text-slate-800">
        {/* TOP PROFILE HEADER CARD */}
        <div className="bg-white rounded-[24px] p-6 sm:p-7 shadow-sm border border-slate-200 relative overflow-hidden">
          {/* Subtle background glow */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-sky-50/50 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5 w-full md:w-auto">
              <div className={`h-16 w-16 sm:h-20 sm:w-20 rounded-[20px] flex items-center justify-center font-black text-2xl sm:text-3xl shrink-0 shadow-sm border-[3px] border-white ${getAvatarColor(currentStudent.id)}`}>
                {currentStudent.firstName ? currentStudent.firstName.charAt(0).toUpperCase() : currentStudent.name.charAt(0).toUpperCase()}
              </div>
              
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="text-xl sm:text-2xl font-black tracking-tight text-slate-800">
                    {studentFullName}
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-sky-100/80 text-sky-700 border border-sky-200/50">
                    {currentStudent.role === 'client' ? 'Khách giải đề' : 'Học viên chính thức'}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-100 text-slate-500 border border-slate-200/50">
                    TF-{currentStudent.id?.substring(0, 6).toUpperCase()}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                  {currentStudent.currentLevel && (
                    <span className="flex items-center gap-1 font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/50 shadow-xs">
                      <GraduationCap className="w-3.5 h-3.5" />
                      Trình độ: {currentStudent.currentLevel}
                    </span>
                  )}
                  {currentStudent.birthYear && (
                    <span>Năm sinh: <strong className="text-slate-700">{currentStudent.birthYear}</strong></span>
                  )}
                  {currentStudent.phone && (
                    <span className="flex items-center gap-1">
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
                className="rounded-xl text-xs bg-white hover:bg-slate-50 text-slate-700 border-slate-200 cursor-pointer h-9 px-3.5"
                onClick={() => setShowShareModal(true)}
              >
                <Share2 className="w-3.5 h-3.5 mr-1.5 text-sky-500" />
                Chia Sẻ Link
              </Button>
              <Button
                className="rounded-xl text-xs bg-sky-500 hover:bg-sky-600 text-white font-bold cursor-pointer h-9 px-3.5 shadow-sm"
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
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-100 text-xs">
            <div className="bg-slate-50/50 p-3 rounded-2xl border border-slate-100">
              <p className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1 mb-1">
                <Target className="w-3 h-3 text-emerald-500" /> Mục tiêu
              </p>
              <p className="font-extrabold text-slate-800 truncate" title={currentStudent.goal || undefined}>
                {currentStudent.goal || '—'}
              </p>
            </div>

            <div className="bg-slate-50/50 p-3 rounded-2xl border border-slate-100">
              <p className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1 mb-1">
                <Clock className="w-3 h-3 text-sky-500" /> Lịch học cố định
              </p>
              <p className="font-bold text-slate-800 truncate" title={currentStudent.schedule || undefined}>
                {currentStudent.schedule || 'Linh động theo tuần'}
              </p>
            </div>

            <div className="bg-slate-50/50 p-3 rounded-2xl border border-slate-100">
              <p className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1 mb-1">
                <DollarSign className="w-3 h-3 text-amber-500" /> Học phí / Buổi
              </p>
              <p className="font-extrabold text-slate-800">
                {formatVND(currentStudent.fee || 0)}
              </p>
            </div>

            <div className="bg-slate-50/50 p-3 rounded-2xl border border-slate-100">
              <p className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1 mb-1">
                <Layers className="w-3 h-3 text-purple-500" /> Giáo trình theo dõi
              </p>
              <p className="font-extrabold text-slate-800">
                {curriculums.length > 0 ? `${curriculums.length} sách (${overallPercentage}%)` : 'Chưa thiết lập'}
              </p>
            </div>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="flex bg-slate-50 p-1.5 rounded-[16px] border border-slate-200 overflow-x-auto gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('curriculum')}
            className={`py-2 px-4 rounded-[12px] text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'curriculum'
                ? 'bg-white text-sky-700 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 border border-transparent'
            }`}
          >
            <BookOpen className={`w-4 h-4 ${activeTab === 'curriculum' ? 'text-sky-600' : 'text-slate-400'}`} />
            <span>Tiến Độ Giáo Trình</span>
            {curriculums.length > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${activeTab === 'curriculum' ? 'bg-sky-100 text-sky-700' : 'bg-slate-200 text-slate-500'}`}>
                {overallPercentage}%
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('classes')}
            className={`py-2 px-4 rounded-[12px] text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'classes'
                ? 'bg-white text-sky-700 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 border border-transparent'
            }`}
          >
            <Clock className={`w-4 h-4 ${activeTab === 'classes' ? 'text-blue-600' : 'text-slate-400'}`} />
            <span>Nhật Ký Kỳ Này</span>
            {unpaidClasses.length > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${activeTab === 'classes' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-500'}`}>
                {unpaidClasses.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-2 px-4 rounded-[12px] text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'history'
                ? 'bg-white text-sky-700 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 border border-transparent'
            }`}
          >
            <Calendar className={`w-4 h-4 ${activeTab === 'history' ? 'text-emerald-600' : 'text-slate-400'}`} />
            <span>Lịch Sử Học Tập ({paidClasses.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`py-2 px-4 rounded-[12px] text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-white text-sky-700 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 border border-transparent'
            }`}
          >
            <User className={`w-4 h-4 ${activeTab === 'profile' ? 'text-purple-600' : 'text-slate-400'}`} />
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
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-black text-slate-800 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-sky-600" />
                  Nhật Ký Buổi Học (Kỳ Hiện Tại Chưa Đóng Phí)
                </h4>
                <span className="text-xs font-bold text-slate-500">
                  {unpaidClasses.length} buổi chưa thanh toán
                </span>
              </div>

              {unpaidClasses.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-3xl border border-slate-200/80 border-dashed space-y-2">
                  <Clock className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-slate-600 font-bold text-sm">Không có buổi học nào chưa đóng phí trong kỳ này.</p>
                  <p className="text-xs text-slate-400">Tất cả các buổi học trước đó đã được đối soát và lưu vào lịch sử.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {(() => {
                    const sortedUnpaid = [...unpaidClasses].sort((a, b) => parseDateSafe(a.date).getTime() - parseDateSafe(b.date).getTime());
                    const paidCount = paidClasses.length;
                    return sortedUnpaid.map((cls, idx) => renderClassCard(cls, paidCount + idx, false));
                  })()}
                </div>
              )}

              {/* Financial card */}
              <div className="bg-gradient-to-r from-sky-50 to-blue-50 border border-sky-100 p-6 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold text-sky-600 uppercase tracking-widest mb-1">Tổng Học Phí Kỳ Này</p>
                  <div className="flex items-baseline gap-2.5">
                    <p className="text-2xl font-black text-slate-900">{formatVND(getUnpaidAmount())}</p>
                    <span className="text-xs font-bold text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-sky-100">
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
                    className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm px-6 py-2.5 rounded-xl text-xs font-bold transition-all"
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
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-black text-slate-800 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-emerald-600" />
                  Lịch Sử Học Tập Đã Hoàn Tất Học Phí
                </h4>
                <span className="text-xs font-bold text-slate-500">
                  {paidClasses.length} buổi đã học
                </span>
              </div>

              {paidClasses.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-3xl border border-slate-200/80 border-dashed space-y-2">
                  <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-slate-600 font-bold text-sm">Chưa có lịch sử các buổi học đã đóng phí.</p>
                </div>
              ) : (
                <div className="space-y-4">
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
                      <div key={monthYear} className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-2xs">
                        <button
                          type="button"
                          onClick={() => toggleMonth(monthYear)}
                          className="w-full px-6 py-4 flex justify-between items-center bg-slate-50/70 hover:bg-slate-100/70 transition-colors cursor-pointer"
                        >
                          <div className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                            <span>{monthYear}</span>
                            <span className="text-xs font-semibold text-slate-500">
                              ({monthClasses.length} buổi)
                            </span>
                          </div>
                          <div className="p-1.5 rounded-xl bg-white text-slate-600 shadow-2xs">
                            {expandedMonths[monthYear] ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </div>
                        </button>
                        {expandedMonths[monthYear] && (
                          <div className="p-5 space-y-4 border-t border-slate-100">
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
            <div className="space-y-5">
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 space-y-4">
                <h5 className="font-black text-sm text-slate-800 uppercase tracking-wide flex items-center gap-2">
                  <User className="w-4 h-4 text-sky-600" />
                  Thông Tin Cá Nhân & Liên Hệ
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Họ và tên đầy đủ</p>
                    <p className="text-sm font-black text-slate-800 mt-0.5">{studentFullName}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Năm sinh / Giới tính</p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5">
                      {currentStudent.birthYear || '—'} / {currentStudent.gender === 'Female' ? 'Nữ' : currentStudent.gender === 'Male' ? 'Nam' : (currentStudent.gender || '—')}
                    </p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Số điện thoại</p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5">{currentStudent.phone || '—'}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Email</p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5">{currentStudent.email || '—'}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 sm:col-span-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Địa chỉ liên hệ</p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5">{currentStudent.address || '—'}</p>
                  </div>
                </div>
              </div>

              {/* Teaching direction & notes */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 space-y-4">
                <h5 className="font-black text-sm text-slate-800 uppercase tracking-wide flex items-center gap-2">
                  <FileText className="w-4 h-4 text-sky-600" />
                  Định Hướng Đào Tạo & Ghi Chú Riêng
                </h5>
                <div className="p-4 rounded-2xl bg-sky-50/40 border border-sky-100/60 text-xs font-medium text-slate-700 leading-relaxed whitespace-pre-wrap">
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
