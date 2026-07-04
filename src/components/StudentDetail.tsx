import React, { useState } from 'react';
import { Student, ClassSession, formatVND, parseDateSafe } from '../types';
import { BookOpen, Calendar, ChevronUp, ChevronDown, Sparkles, Share2, Copy, Check, Paperclip, FileText } from 'lucide-react';
import { getAvatarColor } from './StudentManagementUtils';
import { Button } from './ui/Button';
import { Card, CardContent } from './ui/Card';
import { Modal } from './ui/Modal';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from '@google/genai';
import { auth, db } from '../firebase';
import { collection, getDocs } from 'firebase/firestore';
import { downloadBase64File } from '../lib/utils';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';

interface Props {
  student: Student;
  classes: ClassSession[];
  onClose: () => void;
  onEdit: (student: Student) => void;
  markClassesAsPaid?: (studentId: string, classIds: string[], studentName: string, amount: number, unpaidSessions: number) => void;
}

export default function StudentDetail({ student, classes, onClose, onEdit, markClassesAsPaid }: Props) {
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  
  const toggleMonth = (monthKey: string) => {
    setExpandedMonths(prev => ({ ...prev, [monthKey]: !prev[monthKey] }));
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const generateAiSummary = async () => {
    setIsGeneratingSummary(true);
    try {
      const studentClasses = classes.filter(c => c.studentId === student.id).sort((a, b) => parseDateSafe(a.date).getTime() - parseDateSafe(b.date).getTime());
      
      let promptData = `Student: ${student.name}, Level: ${student.currentLevel}, Goal: ${student.goal}\n\nClasses history:\n`;
      studentClasses.forEach((cls, i) => {
          promptData += `Session ${i+1} (${cls.date}): Topic: ${cls.topic}. Strengths: ${cls.strengths || 'None'}. Weaknesses: ${cls.weaknesses || 'None'}. Mistakes: ${cls.mistakes || 'None'}. Remedies: ${cls.remedies || 'None'}.\n`;
      });
      
      const prompt = `Bạn là một giáo viên chuyên nghiệp. Dựa vào lịch sử học tập sau của học viên ${student.name}, hãy đưa ra một bản tóm tắt cực kỳ chuyên nghiệp (nhưng thân thiện, độ dài 4-6 câu) về tiến độ học tập, và sự tiến bộ, những điểm yếu còn tồn tại, và những gì học viên cần tập trung sắp tới. Viết bằng Tiếng Việt.\n\n${promptData}`;
      
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = await res.json();
      if (res.ok) {
        setAiSummary(data.reply || 'No summary generated.');
      } else {
        setAiSummary(data.error || 'Failed to generate summary.');
      }
    } catch (error) {
      console.error('Error generating summary:', error);
      setAiSummary('Sorry, failed to generate AI summary at this moment.');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const getUnpaidAmount = () => {
    const unpaidSessions = classes.filter(c => c.studentId === student.id && !c.isPaid);
    const totalDuration = unpaidSessions.reduce((sum, c) => sum + (c.duration !== undefined ? Number(c.duration) : 1), 0);
    return totalDuration * student.fee;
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

  const renderClassCard = (cls: ClassSession, idx: number, isPaid: boolean) => (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + (idx * 0.05), duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      key={cls.id}
    >
      <Card className="overflow-hidden border border-sky-100 shadow-[0_4px_16px_rgba(14,165,233,0.03)] bg-white/80 backdrop-blur-xl ">
          <div className={`${isPaid ? 'bg-emerald-50/50 border-emerald-100/50' : 'bg-blue-50/50 border-blue-100/50'} px-6 py-4 border-b flex justify-between items-center`}>
          <div className={`font-bold ${isPaid ? 'text-emerald-900' : 'text-blue-900'} flex items-center flex-wrap gap-2`}>
            <span>{cls.type === 'exam_solve' ? 'Course' : 'Session'} {idx + 1}</span>
            <span className="opacity-70 font-medium text-sm">
              ({!isNaN(parseDateSafe(cls.date).getTime()) ? parseDateSafe(cls.date).toLocaleDateString('vi-VN') : 'Invalid date'})
            </span>
            {cls.time && (
              <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full drop-shadow-sm whitespace-nowrap ${isPaid ? 'bg-emerald-100/80 text-emerald-700' : 'bg-blue-100/80 text-blue-700'}`}>
                {calculateTimeRange(cls.time, cls.duration)}
              </span>
            )}
          </div>
          <div className={`text-sm font-bold px-3 py-1 rounded-full border hidden sm:block ${isPaid ? 'text-emerald-700 bg-emerald-100/50 border-emerald-200' : 'text-blue-700 bg-blue-100/50 border-blue-200'} shadow-sm `}>
            {cls.duration} {cls.type === 'exam_solve' ? 'course' : 'sessions'}
          </div>
        </div>
        <CardContent className="p-6">
          <div className="mb-6 pb-6 border-b border-sky-100">
            <p className="text-[11px] font-bold text-sky-600/80 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              Topic / Content
            </p>
            <p className="text-sky-950 font-extrabold text-xl tracking-tight">{cls.topic || '—'}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-emerald-50/50 p-4 rounded-[20px] border border-emerald-100/50">
              <p className="text-[12px] font-bold text-emerald-700 mb-2 flex items-center gap-2 uppercase tracking-wide">👍 Strengths</p>
              <p className="text-[15px] font-medium text-sky-900 whitespace-pre-wrap">{cls.strengths || '—'}</p>
            </div>
            <div className="bg-rose-50/50 p-4 rounded-[20px] border border-rose-100/50">
              <p className="text-[12px] font-bold text-rose-700 mb-2 flex items-center gap-2 uppercase tracking-wide">👎 Weaknesses</p>
              <p className="text-[15px] font-medium text-sky-900 whitespace-pre-wrap">{cls.weaknesses || '—'}</p>
            </div>
            <div className="bg-red-50/50 p-4 rounded-[20px] border border-red-100/50">
              <p className="text-[12px] font-bold text-red-700 mb-2 flex items-center gap-2 uppercase tracking-wide">❌ Mistakes</p>
              <p className="text-[15px] font-medium text-sky-900 whitespace-pre-wrap">{cls.mistakes || '—'}</p>
            </div>
            <div className="bg-amber-50/50 p-4 rounded-[20px] border border-amber-100/50">
              <p className="text-[12px] font-bold text-amber-700 mb-2 flex items-center gap-2 uppercase tracking-wide">🛠️ Remedies</p>
              <p className="text-[15px] font-medium text-sky-900 whitespace-pre-wrap">{cls.remedies || '—'}</p>
            </div>
            <div className="md:col-span-2 lg:col-span-2 bg-sky-50/50 p-4 rounded-[20px] border border-sky-100/50">
              <p className="text-[12px] font-bold text-sky-700 mb-2 flex items-center gap-2 uppercase tracking-wide">📝 Next Lesson Prep</p>
              <p className="text-[15px] font-medium text-sky-900 whitespace-pre-wrap">{cls.nextLessonPrep || '—'}</p>
            </div>
            {cls.homeworkFile && (
              <div className="md:col-span-2 lg:col-span-3 bg-sky-50/80 border border-sky-100 rounded-[20px] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white text-sky-600 rounded-xl border border-sky-100 shadow-sm shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-sky-600/80 uppercase tracking-widest mb-0.5">📚 Bài tập về nhà / Homework</p>
                    <p className="text-sm font-extrabold text-sky-950 truncate max-w-[200px] sm:max-w-md">{cls.homeworkFile.name}</p>
                    <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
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
                      const toastId = toast.loading('Đang chuẩn bị tải tệp về, vui lòng chờ...');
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
                      } catch (error) {
                        console.error("Error direct download:", error);
                        toast.error('Lỗi khi tải tệp.');
                      }
                    }
                  }}
                  className="px-4 py-2 text-xs font-extrabold text-white bg-sky-600 hover:bg-sky-700 rounded-xl shadow-sm transition-all flex items-center gap-1.5 self-stretch sm:self-auto justify-center cursor-pointer shrink-0"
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

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`Profile: ${student.name}`}
      maxWidth="3xl"
    >
      <div className="space-y-8 flex-1">
            <div className="flex justify-between items-center bg-white/80 backdrop-blur-xl  px-6 py-4 rounded-3xl border border-white shadow-[0_4px_16px_rgba(14,165,233,0.04)] mb-8">
           <div className="flex items-center gap-3">
             <div className="flex flex-col">
               <span className="text-sm font-semibold text-sky-800">Actions</span>
             </div>
           </div>
           <div className="flex items-center gap-2">
             <Button
               variant="outline"
               className="rounded-[14px] bg-white text-sky-700 border-sky-200 hover:bg-sky-50"
               onClick={() => setShowShareModal(true)}
             >
               <Share2 className="w-4 h-4 mr-2" />
               Share Link
             </Button>
             <Button
              variant="secondary"
              className="rounded-[14px]"
              onClick={() => {
                onClose();
                onEdit(student);
              }}
             >
              Edit Profile
             </Button>
           </div>
        </div>

        {/* Share Modal */}
        <AnimatePresence>
          {showShareModal && (
            <Modal
              isOpen={true}
              onClose={() => setShowShareModal(false)}
              title="Chia sẻ thông tin học viên"
              maxWidth="md"
            >
              <div className="flex flex-col items-center py-4 space-y-6">
                <div className="bg-sky-50 text-sky-800 p-4 rounded-xl text-sm font-medium border border-sky-100 text-center w-full">
                  Học viên có thể xem lịch học và học phí bằng liên kết này.
                </div>
                
                <div className="p-4 bg-white/80 backdrop-blur-xl rounded-2xl shadow-sm border border-slate-100">
                  <QRCodeSVG 
                    value={`${window.location.origin}/shared/${auth.currentUser?.uid}/${student.id}`} 
                    size={200}
                    level="Q"
                    includeMargin={true}
                  />
                </div>

                <div className="w-full space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Liên kết công khai (Public Link)</label>
                  <div className="flex items-center gap-2">
                    <input 
                      type="text" 
                      readOnly 
                      value={`${window.location.origin}/shared/${auth.currentUser?.uid}/${student.id}`}
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none text-slate-600 focus:border-sky-300"
                    />
                    <Button 
                      variant={copiedLink ? "default" : "secondary"}
                      className="px-4 py-2.5 rounded-xl shrink-0"
                      onClick={() => copyToClipboard(`${window.location.origin}/shared/${auth.currentUser?.uid}/${student.id}`)}
                    >
                      {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4 text-slate-600" />}
                    </Button>
                  </div>
                </div>
              </div>
            </Modal>
          )}
        </AnimatePresence>

        <Card className="p-8 bg-white/80 backdrop-blur-xl  border-white shadow-[0_8px_32px_rgba(0,0,0,0.04)] rounded-[32px]">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-8">
            <div className={`h-24 w-24 rounded-[24px] flex items-center justify-center font-bold text-4xl shrink-0 shadow-[0_8px_24px_rgba(0,0,0,0.06)] border border-white/60  transition-transform hover:scale-105 duration-300 ${getAvatarColor(student.id)}`}>
              {student.firstName ? student.firstName.charAt(0).toUpperCase() : student.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-6 w-full">
              <div className="bg-sky-50/30 p-4 rounded-2xl border border-sky-100/50">
                <p className="text-[11px] font-bold text-sky-600/80 uppercase tracking-widest mb-1.5">
                  {student.role === 'client' ? 'Customer Name' : 'Full Name'}
                </p>
                <p className="font-extrabold text-sky-950 text-lg tracking-tight">
                  {student.lastName && student.firstName ? `${student.lastName} ${student.firstName}` : (student.name || '')}
                </p>
              </div>
              <div className="bg-sky-50/30 p-4 rounded-2xl border border-sky-100/50">
                <p className="text-[11px] font-bold text-sky-600/80 uppercase tracking-widest mb-1.5">Birth Year</p>
                <p className="font-extrabold text-sky-950 text-lg tracking-tight">{student.birthYear || '—'}</p>
              </div>
              <div className="bg-sky-50/30 p-4 rounded-2xl border border-sky-100/50">
                <p className="text-[11px] font-bold text-sky-600/80 uppercase tracking-widest mb-1.5">
                  {student.role === 'client' ? 'Service Registered' : 'Current Level'}
                </p>
                <p className="font-extrabold text-sky-950 text-lg tracking-tight">{student.currentLevel || '—'}</p>
              </div>
              <div className="bg-sky-50/30 p-4 rounded-2xl border border-sky-100/50">
                <p className="text-[11px] font-bold text-sky-600/80 uppercase tracking-widest mb-1.5">
                  {student.role === 'client' ? 'Project Goal' : 'Goal'}
                </p>
                {student.goal ? (
                   <button 
                    onClick={() => {
                      onClose();
                      onEdit(student);
                    }}
                    className="px-3.5 py-1.5 inline-flex text-[13px] font-bold rounded-full text-sky-900 shadow-sm border border-white hover:scale-105 transition-all duration-300"
                    style={{ backgroundColor: student.targetColor || '#D1F2EB' }}
                    title="Click to edit goal"
                  >
                    {student.goal}
                  </button>
                ) : (
                  <p className="font-bold text-sky-950">—</p>
                )}
              </div>
              <div className="md:col-span-2 bg-sky-50/30 p-4 rounded-2xl border border-sky-100/50">
                <p className="text-[11px] font-bold text-sky-600/80 uppercase tracking-widest mb-1.5">Schedule</p>
                <p className="font-extrabold text-sky-950 text-lg tracking-tight">{student.schedule || '—'}</p>
              </div>
              <div className="bg-sky-50/30 p-4 rounded-2xl border border-sky-100/50">
                <p className="text-[11px] font-bold text-sky-600/80 uppercase tracking-widest mb-1.5">Phone Number</p>
                <p className="font-extrabold text-sky-950 text-lg tracking-tight truncate" title={student.phone || undefined}>
                  {student.phone || '—'}
                </p>
              </div>
              <div className="bg-sky-50/30 p-4 rounded-2xl border border-sky-100/50">
                <p className="text-[11px] font-bold text-sky-600/80 uppercase tracking-widest mb-1.5">Email Address</p>
                <p className="font-extrabold text-sky-950 text-lg tracking-tight truncate" title={student.email || undefined}>
                  {student.email || '—'}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {classes.filter(c => c.studentId === student.id).length > 0 && (
          <Card className="p-6 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 border-indigo-100/60 shadow-[0_4px_24px_rgba(99,102,241,0.04)] rounded-[24px]">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-100/80 rounded-xl text-indigo-600">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-indigo-950 tracking-tight flex items-center gap-2">
                    AI Student Profile
                  </h3>
                  <p className="text-xs font-semibold text-indigo-800/60 uppercase tracking-widest mt-0.5">Automated Learning Insights</p>
                </div>
              </div>
              {!aiSummary && !isGeneratingSummary && (
                 <Button 
                   onClick={generateAiSummary}
                   className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm hover:shadow-md text-xs px-4 py-2 rounded-xl transition-all"
                 >
                   Generate Insight
                 </Button>
              )}
            </div>
            
            {isGeneratingSummary && (
              <div className="flex items-center justify-center p-8 border border-white/40 bg-white rounded-[20px] shadow-inner text-indigo-600/70">
                 <Sparkles className="w-5 h-5 animate-pulse mr-2" />
                 <span className="font-medium text-sm animate-pulse">Analyzing class history...</span>
              </div>
            )}

            {aiSummary && !isGeneratingSummary && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-6 border border-white/60 bg-white/80 backdrop-blur-xl rounded-[20px] shadow-[0_2px_12px_rgba(99,102,241,0.03)]  relative overflow-hidden"
              >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-200/20  rounded-full pointer-events-none -mr-10 -mt-10" />
                  <p className="text-indigo-950/90 text-[15px] leading-relaxed font-medium relative z-10 whitespace-pre-wrap">{aiSummary}</p>
                  <div className="mt-4 pt-3 border-t border-indigo-100/50 flex justify-between items-center relative z-10">
                     <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400">Generated by Gemini AI</span>
                     <button onClick={generateAiSummary} className="text-indigo-600 hover:text-indigo-800 text-xs font-bold transition-colors">Regenerate</button>
                  </div>
              </motion.div>
            )}
          </Card>
        )}



        <div>
          <h3 className="text-xl font-extrabold text-sky-950 mb-6 flex items-center tracking-tight">
            <BookOpen className="w-6 h-6 mr-3 text-blue-600" />
            Class Tracker (Current Period)
          </h3>
          
          <div className="space-y-5">
            {(() => {
              const unpaidClasses = classes.filter(c => c.studentId === student.id && !c.isPaid);
              unpaidClasses.sort((a, b) => parseDateSafe(a.date).getTime() - parseDateSafe(b.date).getTime());
              const paidClassesCount = classes.filter(c => c.studentId === student.id && c.isPaid).length;
              
              if (unpaidClasses.length === 0) {
                return (
                  <div className="text-center py-12 bg-sky-50/50 rounded-[32px] border border-sky-200/60 border-dashed ">
                    <p className="text-sky-700/80 font-medium text-[15px]">No unpaid classes in this period.</p>
                  </div>
                );
              }

              return unpaidClasses.map((cls, idx) => renderClassCard(cls, paidClassesCount + idx, false));
            })()}
          </div>
        </div>

        <div>
          <h3 className="text-xl font-extrabold text-sky-950 mb-6 flex items-center tracking-tight">
            <Calendar className="w-6 h-6 mr-3 text-emerald-600" />
            Learning History (Paid)
          </h3>
          
          <div className="space-y-5">
            {(() => {
              const paidClasses = classes.filter(c => c.studentId === student.id && c.isPaid);
              if (paidClasses.length === 0) {
                return (
                  <div className="text-center py-12 bg-sky-50/50 rounded-[32px] border border-sky-200/60 border-dashed ">
                    <p className="text-sky-700/80 font-medium text-[15px]">No history available.</p>
                  </div>
                );
              }

              paidClasses.sort((a, b) => parseDateSafe(a.date).getTime() - parseDateSafe(b.date).getTime());
              const classesWithIndex = paidClasses.map((cls, idx) => ({ cls, idx }));
              classesWithIndex.sort((a, b) => parseDateSafe(b.cls.date).getTime() - parseDateSafe(a.cls.date).getTime());

              const groupedClasses: Record<string, {cls: ClassSession, idx: number}[]> = {};
              classesWithIndex.forEach(item => {
                const date = parseDateSafe(item.cls.date);
                if (isNaN(date.getTime())) return;
                const monthYear = `Month ${date.getMonth() + 1}/${date.getFullYear()}`;
                if (!groupedClasses[monthYear]) {
                  groupedClasses[monthYear] = [];
                }
                groupedClasses[monthYear].push(item);
              });

              return Object.entries(groupedClasses).map(([monthYear, monthClasses]) => (
                <Card key={monthYear} className="overflow-hidden rounded-[24px] border-sky-100 shadow-[0_4px_16px_rgba(14,165,233,0.03)] bg-white/80 backdrop-blur-xl">
                  <button
                    onClick={() => toggleMonth(monthYear)}
                    className="w-full px-8 py-5 flex justify-between items-center bg-transparent hover:bg-sky-50/50 transition-colors"
                  >
                    <div className="font-extrabold text-sky-950 text-lg">
                      {monthYear} <span className="opacity-60 font-medium ml-2 text-[15px]">({monthClasses.length} sessions)</span>
                    </div>
                    <div className="bg-white/80 backdrop-blur-xl p-2 rounded-xl shadow-sm border border-sky-50">
                      {expandedMonths[monthYear] ? (
                        <ChevronUp className="w-5 h-5 text-sky-600" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-sky-600" />
                      )}
                    </div>
                  </button>
                  {expandedMonths[monthYear] && (
                    <CardContent className="p-6 space-y-5 bg-sky-50/30 border-t border-sky-100">
                      {monthClasses.map(({ cls, idx }) => renderClassCard(cls, idx, true))}
                    </CardContent>
                  )}
                </Card>
              ));
            })()}
          </div>
        </div>

        <Card className="p-8 bg-gradient-to-r from-sky-50 to-blue-50 border-sky-100/60 shadow-[0_8px_32px_rgba(14,165,233,0.05)] rounded-[32px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="text-[11px] font-bold text-sky-600/80 uppercase tracking-widest mb-1.5">Financial Summary</p>
            <div className="flex items-baseline gap-3">
              <p className="text-3xl font-extrabold text-sky-950 tracking-tight">{formatVND(getUnpaidAmount())}</p>
              <p className="text-[15px] font-medium text-sky-700/80 bg-white px-3 py-1 rounded-full border border-sky-100/50 ">
                ({classes.filter(c => c.studentId === student.id && !c.isPaid).reduce((sum, c) => sum + (c.duration !== undefined ? Number(c.duration) : 1), 0)} {classes.some(c => c.studentId === student.id && c.type === 'exam_solve') ? 'items' : 'sessions'} unpaid)
              </p>
            </div>
          </div>
          {markClassesAsPaid && getUnpaidAmount() > 0 && (
            <Button 
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const unpaid = classes.filter(c => c.studentId === student.id && !c.isPaid);
                const unpaidIds = unpaid.map(c => c.id);
                if (unpaidIds.length > 0) {
                  const duration = unpaid.reduce((sum, c) => sum + (c.duration !== undefined ? Number(c.duration) : 1), 0);
                  markClassesAsPaid(student.id, unpaidIds, student.name, duration * student.fee, duration);
                }
              }}
              className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-[0_8px_24px_rgba(16,185,129,0.3)] hover:shadow-[0_12px_32px_rgba(16,185,129,0.4)] whitespace-nowrap px-8 py-3 rounded-[20px] text-[15px] font-bold transition-all duration-300 hover:scale-105"
            >
              Mark as Paid
            </Button>
          )}
        </Card>
      </div>


    </Modal>
  );
}
