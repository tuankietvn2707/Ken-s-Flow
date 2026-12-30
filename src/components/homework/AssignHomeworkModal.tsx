import {prepareAssessment} from '../../utils/quizSecurityUtils';
import type {Assessment} from '../../types';
import {defaultAssessment,validate} from '../../lib/assessment';
import React from 'react';
import { createPortal } from 'react-dom';
import { Student, ClassSession, QuizQuestion } from '../../types';
import { X, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { Button } from '../ui/Button';
import { auth, db } from '../../firebase';
import { addDoc, collection } from 'firebase/firestore';
import { HomeworkQuizBuilder } from './HomeworkQuizBuilder';
import { ensureQuizAudioData } from './homeworkQuizUtils';

interface AssignHomeworkModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  addClass?: (cls: ClassSession) => Promise<void>;
  assignStudentId: string;
  setAssignStudentId: React.Dispatch<React.SetStateAction<string>>;
  assignTopic: string;
  setAssignTopic: React.Dispatch<React.SetStateAction<string>>;
  assignFile: { name: string; type: string; size: number; data: string } | null;
  setAssignFile: React.Dispatch<React.SetStateAction<{ name: string; type: string; size: number; data: string } | null>>;
  assignError: string;
  setAssignError: React.Dispatch<React.SetStateAction<string>>;
  assessment?:Assessment;
  setAssessment?:React.Dispatch<React.SetStateAction<Assessment>>;
  quizQuestions: QuizQuestion[];
  setQuizQuestions: React.Dispatch<React.SetStateAction<QuizQuestion[]>>;
  setHasHomeworkQuiz: React.Dispatch<React.SetStateAction<boolean>>;
  quizGenFile: { name: string; data: string; type: string } | null;
  setQuizGenFile: React.Dispatch<React.SetStateAction<{ name: string; data: string; type: string } | null>>;
  quizGenFileInputRef: React.RefObject<HTMLInputElement | null>;
  quizQuestionCount: number;
  setQuizQuestionCount: React.Dispatch<React.SetStateAction<number>>;
  quizSourceText: string;
  setQuizSourceText: React.Dispatch<React.SetStateAction<string>>;
  isGeneratingQuiz: boolean;
  onGenerateQuiz: () => void;
  submitting: boolean;
  setSubmitting: React.Dispatch<React.SetStateAction<boolean>>;
  onImportJsonClick: () => void;
}

export const AssignHomeworkModal: React.FC<AssignHomeworkModalProps> = ({
  isOpen,
  onClose,
  students,
  addClass,
  assignStudentId,
  setAssignStudentId,
  assignTopic,
  setAssignTopic,
  assignFile,
  setAssignFile,
  assignError,
  setAssignError,
  assessment = defaultAssessment(),
  setAssessment,
  quizQuestions,
  setQuizQuestions,
  setHasHomeworkQuiz,
  quizGenFile,
  setQuizGenFile,
  quizGenFileInputRef,
  quizQuestionCount,
  setQuizQuestionCount,
  quizSourceText,
  setQuizSourceText,
  isGeneratingQuiz,
  onGenerateQuiz,
  submitting,
  setSubmitting,
  onImportJsonClick,
}) => {
  const handleAssign = async () => {
    if (!assignStudentId) {
      const msg = 'Please select a student';
      setAssignError(msg);
      toast.error(msg);
      return;
    }
    if (!assignTopic.trim()) {
      const msg = 'Vui lòng nhập chủ đề.';
      setAssignError(msg);
      toast.error(msg);
      return;
    }
    if (!addClass) {
      const msg = 'System error: addClass missing';
      setAssignError(msg);
      toast.error(msg);
      return;
    }
    const error = validate(quizQuestions, assessment);
    if (error) {
      setAssignError(error);
      toast.error(error);
      return;
    }
    if (!quizQuestions.length && !assignFile) {
      const msg = 'Vui lòng thêm ít nhất một câu hỏi hoặc dán văn bản bài tập.';
      setAssignError(msg);
      toast.error(msg);
      return;
    }

    setSubmitting(true);
    try {
      const generateUUID = () => {
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
          return crypto.randomUUID();
        }
        return 'hw_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now().toString(36);
      };
      const newHomeworkId = generateUUID();
      const processedQuiz = await prepareAssessment(
        await ensureQuizAudioData(quizQuestions),
        assessment.mode
      );

      await addClass({
        id: newHomeworkId,
        studentId: assignStudentId,
        date: new Date().toISOString().split('T')[0],
        time: '',
        duration: 0,
        topic: assignTopic,
        isSupplementary: true,
        isPaid: true,
        homeworkQuiz: processedQuiz,
        assessment: { ...assessment, version: newHomeworkId },
        homeworkFile: assignFile || undefined,
      });

      if (auth.currentUser) {
        try {
          const notificationsRef = collection(
            db,
            `users/${auth.currentUser.uid}/students/${assignStudentId}/notifications`
          );
          await addDoc(notificationsRef, {
            title: 'Bài tập mới 📚',
            message: `Tuấn Kiệt vừa gửi bài tập cho bạn với tựa đề là: "${assignTopic || 'Không xác định'}"`,
            type: 'homework',
            timestamp: new Date().toISOString(),
            read: false,
            classId: newHomeworkId,
          });
        } catch (notifErr) {
          console.error('Error creating student notification:', notifErr);
        }
      }

      onClose();
      setAssignStudentId('');
      setAssignTopic('');
      setAssignFile(null);
      setQuizQuestions([]);
      setAssessment?.(defaultAssessment());
      setHasHomeworkQuiz(false);
      setQuizGenFile(null);
      setQuizSourceText('');
    } catch (err: any) {
      const msg = err?.message || 'Error creating homework';
      setAssignError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative bg-white rounded-3xl shadow-2xl p-6 md:p-8 w-full max-w-5xl border border-slate-100 my-auto max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center mb-5 sticky top-0 bg-white/90 backdrop-blur z-10 py-2 -mt-2">
              <h3 className="text-xl font-extrabold text-slate-800">Giao bài tập bổ sung</h3>
              <button
                onClick={onClose}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer border-none bg-transparent"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {assignError && (
              <div className="mb-4 p-3 bg-rose-50 text-rose-600 rounded-xl text-sm font-medium border border-rose-100 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <p>{assignError}</p>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Học viên <span className="text-rose-500">*</span>
                </label>
                <select
                  value={assignStudentId}
                  onChange={(e) => setAssignStudentId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-colors"
                >
                  <option value="">Chọn học viên</option>
                  {students
                    .filter((s) => s.status !== 'inactive' && s.role !== 'client')
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Chủ đề <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={assignTopic}
                  onChange={(e) => setAssignTopic(e.target.value)}
                  placeholder="Nhập tên bài tập…"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-colors"
                />
              </div>

              <HomeworkQuizBuilder
                assessment={assessment}
                setAssessment={setAssessment}
                quizQuestions={quizQuestions}
                setQuizQuestions={setQuizQuestions}
                quizGenFile={quizGenFile}
                setQuizGenFile={setQuizGenFile}
                quizGenFileInputRef={quizGenFileInputRef}
                quizQuestionCount={quizQuestionCount}
                setQuizQuestionCount={setQuizQuestionCount}
                quizSourceText={quizSourceText}
                setQuizSourceText={setQuizSourceText}
                isGeneratingQuiz={isGeneratingQuiz}
                onGenerateQuiz={onGenerateQuiz}
                topicValue={assignTopic}
                showImportExport={true}
                onImportJsonClick={onImportJsonClick}
                assignFile={assignFile}
              />

              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={onClose}>
                  Hủy
                </Button>
                <Button
                  className="flex-1 bg-sky-600 hover:bg-sky-700 text-white"
                  disabled={submitting}
                  onClick={handleAssign}
                >
                  {submitting ? 'Đang giao…' : 'Giao bài tập'}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
