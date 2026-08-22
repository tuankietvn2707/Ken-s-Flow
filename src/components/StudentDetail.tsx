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
  Edit3,
  Search,
  ExternalLink,
  QrCode,
  CheckCircle2,
  AlertTriangle,
  CreditCard,
  Save,
  MessageCircle,
  Banknote,
  AlertCircle,
  Lightbulb,
  Compass,
  MapPin,
  CalendarDays,
  Palette
} from 'lucide-react';
import { getAvatarColor, getLevelBadgeStyle, PASTEL_PALETTE, getPastelColorConfig, getGoogleCalendarColorId } from './StudentManagementUtils';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from '../firebase';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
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
  const [activeTab, setActiveTab] = useState<'curriculum' | 'classes' | 'history' | 'profile' | 'payment'>('curriculum');
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  
  // Search state for sessions
  const [sessionSearch, setSessionSearch] = useState('');
  
  // Inline Teacher Notes editing state
  const [teacherNotes, setTeacherNotes] = useState(student.notes || '');
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  const handleUpdateStudentInternal = (updated: Student) => {
    setCurrentStudent(updated);
    if (onUpdateStudent) {
      onUpdateStudent(updated);
    }
  };

  const toggleMonth = (monthKey: string) => {
    setExpandedMonths(prev => ({ ...prev, [monthKey]: !prev[monthKey] }));
  };

  const copyToClipboard = async (text: string, type: 'link' | 'id' | 'phone' = 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'link') {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
        toast.success('Đã sao chép liên kết vào bộ nhớ tạm!');
      } else if (type === 'id') {
        setCopiedId(true);
        setTimeout(() => setCopiedId(false), 2000);
        toast.success('Đã sao chép mã học viên!');
      } else if (type === 'phone') {
        setCopiedPhone(true);
        setTimeout(() => setCopiedPhone(false), 2000);
        toast.success('Đã sao chép số điện thoại!');
      }
    } catch (err) {
      console.error('Failed to copy text: ', err);
      toast.error('Không thể sao chép văn bản.');
    }
  };

  // Save inline notes directly to Firestore
  const handleSaveNotes = async () => {
    if (!auth.currentUser) {
      toast.error('Bạn cần đăng nhập để lưu ghi chú.');
      return;
    }
    setIsSavingNotes(true);
    try {
      const studentDocRef = doc(db, 'users', auth.currentUser.uid, 'students', currentStudent.id);
      await updateDoc(studentDocRef, {
        notes: teacherNotes
      });
      const updated = { ...currentStudent, notes: teacherNotes };
      handleUpdateStudentInternal(updated);
      toast.success('Đã lưu ghi chú sư phạm thành công!');
    } catch (err: any) {
      console.error('Error saving teacher notes:', err);
      toast.error('Lỗi khi lưu ghi chú. Vui lòng thử lại.');
    } finally {
      setIsSavingNotes(false);
    }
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

  const studentFullName = currentStudent.lastName && currentStudent.firstName 
    ? `${currentStudent.lastName} ${currentStudent.firstName}` 
    : (currentStudent.name || 'Học viên');

  const unpaidClasses = classes.filter(c => c.studentId === currentStudent.id && !c.isPaid);
  const paidClasses = classes.filter(c => c.studentId === currentStudent.id && c.isPaid);

  const totalUnpaidDuration = unpaidClasses.reduce((sum, c) => sum + (c.duration !== undefined ? Number(c.duration) : 1), 0);
  const totalUnpaidAmount = totalUnpaidDuration * (currentStudent.fee || 0);

  // Age calculation
  const currentYear = new Date().getFullYear();
  const studentAge = currentStudent.birthYear ? (currentYear - Number(currentStudent.birthYear)) : null;

  // Clean phone for Zalo link
  const cleanPhone = currentStudent.phone ? currentStudent.phone.replace(/[^0-9]/g, '') : '';

  const renderClassCard = (cls: ClassSession, idx: number, isPaid: boolean) => (
    <motion.div 
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.02 + (idx * 0.015), duration: 0.25 }}
      key={cls.id}
    >
      <div className={`bg-white rounded-2xl border ${isPaid ? 'border-slate-200/90' : 'border-amber-200/90 shadow-sm'} overflow-hidden transition-all hover:border-slate-300`}>
        {/* Card Header */}
        <div className={`px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${isPaid ? 'bg-slate-50/80 border-slate-100' : 'bg-gradient-to-r from-amber-50/70 to-orange-50/40 border-amber-100'}`}>
          <div className="flex items-center flex-wrap gap-2.5">
            <span className={`text-xs font-bold px-3 py-1 rounded-xl shadow-2xs ${isPaid ? 'bg-white text-slate-800 border border-slate-200' : 'bg-amber-500 text-white'}`}>
              {cls.type === 'exam_solve' ? 'Khóa' : 'Buổi'} {idx + 1}
            </span>
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {!isNaN(parseDateSafe(cls.date).getTime()) 
                ? parseDateSafe(cls.date).toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }) 
                : 'Chưa có ngày'}
            </span>
            {cls.time && (
              <span className="text-xs font-semibold text-slate-600 bg-white/90 px-2.5 py-0.5 rounded-lg border border-slate-200/80 flex items-center gap-1">
                <Clock className="w-3 h-3 text-sky-500" />
                {calculateTimeRange(cls.time, cls.duration)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700">
              {cls.duration} {cls.type === 'exam_solve' ? 'khoá' : 'buổi'} ({formatVND((cls.duration || 1) * (currentStudent.fee || 0))})
            </span>
            <span className={`text-xs font-extrabold px-3 py-1 rounded-full ${isPaid ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-amber-100 text-amber-900 border border-amber-200'}`}>
              {isPaid ? '✓ Đã thanh toán' : '⏳ Chưa thanh toán'}
            </span>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-5 space-y-4">
          <div>
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
              Chủ đề & Nội dung bài giảng
            </span>
            <h5 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
              {cls.topic || '—'}
            </h5>
          </div>

          {/* Notes */}
          {cls.notes && (
            <div className="p-3.5 rounded-xl bg-sky-50/50 border border-sky-100/80 text-xs text-slate-800 leading-relaxed space-y-1">
              <span className="font-bold text-sky-800 flex items-center gap-1.5 text-[11px]">
                <FileText className="w-3.5 h-3.5 text-sky-600" />
                Nhận xét buổi học:
              </span>
              <p className="text-slate-700 whitespace-pre-wrap">{cls.notes}</p>
            </div>
          )}

          {/* Feedback & Observations Grid - Vibrant & Harmonious Classification Palette */}
          {(cls.strengths || cls.weaknesses || cls.remedies) && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
              {cls.strengths && (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50/90 via-emerald-50/40 to-teal-50/60 border border-emerald-200/90 text-emerald-950 space-y-2 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <p className="font-extrabold text-emerald-800 flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      Ưu điểm
                    </p>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-200/70 text-emerald-800">
                      Tiếp thu tốt
                    </span>
                  </div>
                  <p className="text-slate-700 whitespace-pre-wrap leading-relaxed font-medium">{cls.strengths}</p>
                </div>
              )}

              {cls.weaknesses && (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-50/90 via-rose-50/40 to-orange-50/60 border border-rose-200/90 text-rose-950 space-y-2 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <p className="font-extrabold text-rose-800 flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                      Cần lưu ý
                    </p>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-200/70 text-rose-800">
                      Chưa vững
                    </span>
                  </div>
                  <p className="text-slate-700 whitespace-pre-wrap leading-relaxed font-medium">{cls.weaknesses}</p>
                </div>
              )}

              {cls.remedies && (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/90 via-indigo-50/40 to-purple-50/60 border border-indigo-200/90 text-indigo-950 space-y-2 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <p className="font-extrabold text-indigo-800 flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
                      <Lightbulb className="w-3.5 h-3.5 text-indigo-600" />
                      Giải pháp
                    </p>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-indigo-200/70 text-indigo-800">
                      Khắc phục
                    </span>
                  </div>
                  <p className="text-slate-700 whitespace-pre-wrap leading-relaxed font-medium">{cls.remedies}</p>
                </div>
              )}
            </div>
          )}

          {/* Homework Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
            <div>
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
                Bài tập về nhà
              </span>
              <p className="text-xs font-semibold text-slate-800">
                {cls.homework || 'Không có bài tập được giao'}
              </p>
            </div>

            <div>
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
                Trạng thái làm bài
              </span>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-bold ${
                cls.homeworkDone ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
              }`}>
                {cls.homeworkDone ? '✓ Đã hoàn thành' : '• Chưa hoàn thành / Chưa giao'}
              </span>
            </div>
          </div>

          {/* Homework Attachment */}
          {cls.homeworkFile && (
            <div className="p-3 bg-sky-50/70 border border-sky-100 rounded-xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                  <FileText className="w-5 h-5" />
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
                className="px-3.5 py-1.5 text-xs font-bold text-sky-700 bg-white hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 shadow-2xs"
              >
                <Paperclip className="w-3.5 h-3.5" /> Tải về
              </button>
            </div>
          )}

          {/* Single Class Mark as Paid action */}
          {!isPaid && markClassesAsPaid && (
            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const duration = cls.duration !== undefined ? Number(cls.duration) : 1;
                  markClassesAsPaid(currentStudent.id, [cls.id], currentStudent.name, duration * (currentStudent.fee || 0), duration);
                }}
                className="text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200 cursor-pointer rounded-xl"
              >
                <Check className="w-3.5 h-3.5 mr-1" />
                Đánh dấu đã thu phí buổi này ({formatVND((cls.duration || 1) * (currentStudent.fee || 0))})
              </Button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );

  const levelStyle = getLevelBadgeStyle(currentStudent.currentLevel);

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2.5">
          <span className="text-slate-800 font-bold">Hồ Sơ Học Viên:</span>
          <span className="text-sky-700 font-black underline decoration-sky-300 decoration-2 underline-offset-4">{studentFullName}</span>
        </div>
      }
      maxWidth="5xl"
    >
      <div className="space-y-6 flex-1 text-slate-800">
        {/* ================= 1. HERO PROFILE CARD ================= */}
        <div className="bg-gradient-to-br from-white via-slate-50/50 to-sky-50/40 rounded-3xl p-6 sm:p-7 shadow-xs border border-slate-200/90 relative overflow-hidden">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            {/* Student Avatar & Identity */}
            <div className="flex items-center gap-4.5 w-full lg:w-auto">
              <div className={`h-16 w-16 sm:h-20 sm:w-20 rounded-3xl flex items-center justify-center font-black text-2xl sm:text-3xl shrink-0 ring-4 ring-white/50 ${getAvatarColor(currentStudent.id, currentStudent.targetColor)}`}>
                {currentStudent.firstName ? currentStudent.firstName.charAt(0).toUpperCase() : currentStudent.name.charAt(0).toUpperCase()}
              </div>
              
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 truncate">
                    {studentFullName}
                  </h3>
                  <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                    currentStudent.role === 'client' 
                      ? 'bg-purple-100 text-purple-800 border border-purple-200' 
                      : 'bg-sky-100 text-sky-800 border border-sky-200'
                  }`}>
                    {currentStudent.role === 'client' ? 'Khách giải đề' : 'Học viên'}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(currentStudent.id, 'id')}
                    className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 flex items-center gap-1 cursor-pointer transition-colors"
                    title="Bấm để sao chép mã học viên"
                  >
                    {copiedId ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-slate-400" />}
                    ID: {currentStudent.id?.substring(0, 6).toUpperCase()}
                  </button>
                  <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                    currentStudent.status === 'inactive' 
                      ? 'bg-rose-50 text-rose-800 border border-rose-200' 
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${currentStudent.status === 'inactive' ? 'bg-rose-500' : 'bg-emerald-500 animate-pulse'}`}></span>
                    {currentStudent.status === 'inactive' ? 'Tạm nghỉ' : 'Đang theo học'}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                  {/* Pastel Color Badge & Google Calendar Sync indicator */}
                  {(() => {
                    const pastel = getPastelColorConfig(currentStudent.targetColor);
                    return (
                      <span 
                        className="inline-flex items-center gap-1.5 font-extrabold px-2.5 py-0.5 rounded-lg border shadow-2xs text-xs"
                        style={{ backgroundColor: pastel.lightHex, borderColor: pastel.borderHex, color: pastel.textHex }}
                        title={`Màu Pastel đại diện: ${pastel.name} (Google Calendar Color #${pastel.colorId})`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full shadow-2xs border border-white shrink-0" style={{ backgroundColor: pastel.hex }} />
                        <span>Màu Pastel: {pastel.name}</span>
                        <span className="opacity-75 text-[10px] font-mono font-bold">GCal #{pastel.colorId}</span>
                      </span>
                    );
                  })()}
                  {currentStudent.currentLevel && (
                    <span className={`inline-flex items-center gap-1 font-bold px-2.5 py-0.5 rounded-lg border ${levelStyle.bg}`}>
                      <GraduationCap className="w-3.5 h-3.5" />
                      {currentStudent.currentLevel}
                    </span>
                  )}
                  {currentStudent.birthYear && (
                    <span className="font-medium text-slate-600 bg-white px-2.5 py-0.5 rounded-lg border border-slate-200 shadow-2xs">
                      Sinh năm: <strong className="text-slate-900 font-bold">{currentStudent.birthYear}</strong> {studentAge ? `(${studentAge} tuổi)` : ''}
                    </span>
                  )}
                  {currentStudent.gender && (
                    <span className="font-medium text-slate-600 bg-white px-2.5 py-0.5 rounded-lg border border-slate-200 shadow-2xs">
                      Giới tính: <strong className="text-slate-900 font-bold">{currentStudent.gender === 'Female' ? 'Nữ' : currentStudent.gender === 'Male' ? 'Nam' : currentStudent.gender}</strong>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Action Toolbar */}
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
                onClick={() => setShowShareModal(true)}
              >
                <Share2 className="w-3.5 h-3.5 mr-1.5 text-sky-600" />
                Chia Sẻ Link
              </Button>

              <Button
                className="rounded-xl text-xs bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer h-9 px-4 shadow-sm"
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

          {/* ================= Quick Bento Metrics Strip ================= */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-6 pt-5 border-t border-slate-200/80 text-xs">
            {/* Box 1: Goal */}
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

            {/* Box 2: Schedule */}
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

            {/* Box 3: Fee */}
            <div className="bg-gradient-to-br from-purple-50/70 via-white to-indigo-50/40 p-4 rounded-2xl border border-purple-100/90 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-black uppercase text-purple-800 tracking-wider">Học phí / Buổi</span>
                <div className="w-6 h-6 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
                  <DollarSign className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="font-black text-purple-950 text-sm">
                {formatVND(currentStudent.fee || 0)}
              </p>
            </div>

            {/* Box 4: Tuition Status */}
            <div className={`p-4 rounded-2xl shadow-xs flex flex-col justify-between transition-all ${
              unpaidClasses.length > 0 
                ? 'bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600 text-white' 
                : 'bg-gradient-to-br from-emerald-500 via-teal-500 to-emerald-600 text-white'
            }`}>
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

            {/* Box 5: Curriculum Progress */}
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
                  <span className="text-[10px] text-slate-500 font-bold">{completedUnits}/{totalUnits} bài</span>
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

        {/* ================= 2. NAVIGATION TABS ================= */}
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
            {curriculums.length > 0 && (
              <span className={`text-[11px] px-2 py-0.5 rounded-full font-black ${activeTab === 'curriculum' ? 'bg-sky-100 text-sky-800' : 'bg-slate-200 text-slate-700'}`}>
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
            <span>Lịch Sử Học Tập Toàn Bộ ({paidClasses.length})</span>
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

        {/* ================= 3. TAB CONTENTS ================= */}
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

          {/* TAB 2: CURRENT SESSIONS (UNPAID) */}
          {activeTab === 'classes' && (
            <div className="space-y-5">
              {/* Summary Bar */}
              <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 rounded-2xl p-5 text-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-200" />
                    <h4 className="text-base font-black tracking-tight">Học Phí Kỳ Này Cần Thu</h4>
                  </div>
                  <p className="text-xs text-amber-100 font-medium">
                    Tổng cộng <strong>{unpaidClasses.length} buổi</strong> ({totalUnpaidDuration} ca học) • Thành tiền: <strong className="text-white text-sm underline">{formatVND(totalUnpaidAmount)}</strong>
                  </p>
                </div>

                {unpaidClasses.length > 0 && markClassesAsPaid && (
                  <Button
                    onClick={() => {
                      const unpaidIds = unpaidClasses.map(c => c.id);
                      markClassesAsPaid(currentStudent.id, unpaidIds, currentStudent.name, totalUnpaidAmount, totalUnpaidDuration);
                    }}
                    className="bg-white hover:bg-amber-50 text-amber-900 font-black shadow-md px-5 py-2.5 rounded-xl text-xs transition-all shrink-0 cursor-pointer"
                  >
                    <Check className="w-4 h-4 mr-1.5 text-emerald-600" />
                    Đánh Dấu Đã Thu Tất Cả ({formatVND(totalUnpaidAmount)})
                  </Button>
                )}
              </div>

              {/* Sessions List */}
              {unpaidClasses.length === 0 ? (
                <div className="text-center py-14 bg-slate-50/80 rounded-3xl border border-slate-200 border-dashed space-y-2">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                  <h4 className="text-base font-bold text-slate-800">Tất cả các buổi học kỳ này đã được thanh toán!</h4>
                  <p className="text-xs text-slate-500">Bạn có thể xem lịch sử các buổi học đã thanh toán ở tab "Lịch Sử Học Tập Toàn Bộ".</p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Danh sách {unpaidClasses.length} buổi chưa thu phí:
                    </span>
                  </div>
                  {unpaidClasses.map((cls, idx) => renderClassCard(cls, idx, false))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: LEARNING HISTORY (PAID) */}
          {activeTab === 'history' && (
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
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                    {paidClasses.length} buổi đã học
                  </span>
                </div>
              </div>

              {/* Search in History */}
              {paidClasses.length > 3 && (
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

              {paidClasses.length === 0 ? (
                <div className="text-center py-14 bg-slate-50/80 rounded-3xl border border-slate-200 border-dashed space-y-2">
                  <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-slate-600 font-bold text-sm">Chưa có lịch sử các buổi học đã đóng phí.</p>
                  <p className="text-xs text-slate-400">Khi bạn đánh dấu thanh toán ở tab "Nhật Ký Kỳ Này", các buổi học sẽ được chuyển vào đây.</p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {(() => {
                    const filteredPaid = paidClasses.filter(c => {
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

          {/* TAB 4: FULL PROFILE & INLINE NOTES */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {/* Personal Information Grid */}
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
                      {currentStudent.gender === 'Female' ? 'Nữ' : currentStudent.gender === 'Male' ? 'Nam' : (currentStudent.gender || '—')}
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
                          onClick={() => copyToClipboard(currentStudent.phone || '', 'phone')}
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
                    <p className="text-sm font-black text-emerald-700">{currentStudent.currentLevel || currentStudent.goal || '—'}</p>
                  </div>

                  <div className="bg-slate-50/90 p-4 rounded-2xl border border-slate-200/70 shadow-2xs space-y-1 sm:col-span-2 lg:col-span-3">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-pink-600" /> Màu sắc Pastel & Đồng bộ Google Calendar
                    </p>
                    {(() => {
                      const pastel = getPastelColorConfig(currentStudent.targetColor);
                      return (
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
                      );
                    })()}
                  </div>

                  <div className="bg-slate-50/90 p-4 rounded-2xl border border-slate-200/70 shadow-2xs space-y-1 sm:col-span-2 lg:col-span-3">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-teal-600" /> Địa chỉ liên hệ
                    </p>
                    <p className="text-sm font-bold text-slate-800">{currentStudent.address || '—'}</p>
                  </div>
                </div>
              </div>

              {/* Teaching Direction & Inline Notes */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200/90 space-y-3.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <h5 className="font-black text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <FileText className="w-4 h-4 text-sky-600" />
                    Ghi Chú Sư Phạm & Định Hướng Đào Tạo
                  </h5>
                  <Button
                    size="sm"
                    onClick={handleSaveNotes}
                    disabled={isSavingNotes}
                    className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl px-4 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 mr-1" />
                    {isSavingNotes ? 'Đang lưu...' : 'Lưu Ghi Chú'}
                  </Button>
                </div>
                <p className="text-xs text-slate-400">
                  Bạn có thể chỉnh sửa ghi chú, nhận xét năng lực hoặc lộ trình trực tiếp tại đây và bấm <strong>Lưu Ghi Chú</strong>.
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
          )}

          {/* TAB 5: VIETQR & QUICK PAYMENT UTILITY */}
          {activeTab === 'payment' && (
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
                  {/* Public Link Card */}
                  <div className="space-y-4 bg-slate-50 p-6 rounded-2xl border border-slate-200/80">
                    <h5 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">
                      <Share2 className="w-4 h-4 text-sky-600" />
                      Cổng Học Viên / Tra Cứu Trực Tuyến
                    </h5>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Gửi đường dẫn này cho học viên hoặc phụ huynh để họ tự theo dõi thời khóa biểu, giáo trình và quét mã VietQR đóng học phí:
                    </p>
                    <div className="flex items-center gap-2">
                      <input 
                        type="text" 
                        readOnly 
                        value={`${window.location.origin}/shared/${auth.currentUser?.uid}/${currentStudent.id}`}
                        className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none text-slate-700 font-mono"
                      />
                      <Button 
                        variant={copiedLink ? "default" : "secondary"}
                        className="px-4 py-2 rounded-xl text-xs shrink-0 cursor-pointer"
                        onClick={() => copyToClipboard(`${window.location.origin}/shared/${auth.currentUser?.uid}/${currentStudent.id}`, 'link')}
                      >
                        {copiedLink ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4 text-slate-600" />}
                      </Button>
                    </div>
                    <div className="flex items-center gap-4 flex-wrap pt-1">
                      <a
                        href={`${window.location.origin}/shared/${auth.currentUser?.uid}/${currentStudent.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-800 underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Mở thử giao diện học viên
                      </a>
                      <span className="text-slate-300">|</span>
                      <a
                        href={`${window.location.origin}/materials`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 underline"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> Mở Thư viện Giáo trình (Flipbook)
                      </a>
                    </div>
                  </div>

                  {/* QR Preview Card */}
                  <div className="flex flex-col items-center justify-center p-6 bg-white rounded-2xl border border-slate-200 shadow-2xs text-center space-y-3">
                    <QRCodeSVG 
                      value={`${window.location.origin}/shared/${auth.currentUser?.uid}/${currentStudent.id}`} 
                      size={180}
                      level="Q"
                      includeMargin={true}
                    />
                    <p className="text-[11px] font-bold text-slate-500">
                      Mã QR Cổng Học Viên: {studentFullName}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SHARE MODAL DIALOG */}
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
                  Học viên hoặc phụ huynh quét mã QR bên dưới hoặc truy cập đường link để xem thời khóa biểu, tiến độ sách và lịch sử học tập.
                </div>
                
                <div className="p-4 bg-white rounded-2xl shadow-sm border border-slate-200">
                  <QRCodeSVG 
                    value={`${window.location.origin}/shared/${auth.currentUser?.uid}/${currentStudent.id}`} 
                    size={220}
                    level="Q"
                    includeMargin={true}
                  />
                </div>

                <div className="w-full space-y-2 text-left">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Liên kết truy cập công khai:</label>
                  <div className="flex items-center gap-2">
                    <input 
                      type="text" 
                      readOnly 
                      value={`${window.location.origin}/shared/${auth.currentUser?.uid}/${currentStudent.id}`}
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs outline-none text-slate-700 font-mono"
                    />
                    <Button 
                      variant={copiedLink ? "default" : "secondary"}
                      className="px-4 py-2.5 rounded-xl text-xs shrink-0 cursor-pointer font-bold"
                      onClick={() => copyToClipboard(`${window.location.origin}/shared/${auth.currentUser?.uid}/${currentStudent.id}`, 'link')}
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
