import {defaultAssessment} from '../lib/assessment';
import { uniqueQuestions,validate } from '../lib/assessment';
import type {Assessment} from '../types';
import { ClassSession, QuizQuestion } from '../types';
import { toast } from 'sonner';
import { soundEffects } from './soundEffects';

/**
 * Checks if a session date is older than 30 days (1 month)
 */
export const isHomeworkOlderThanOneMonth = (dateStr?: string): boolean => {
  if (!dateStr) return false;
  const sessionTime = new Date(dateStr).getTime();
  if (isNaN(sessionTime)) return false;
  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
  return (Date.now() - sessionTime) > THIRTY_DAYS_MS;
};

/**
 * Determines whether a class session's homework belongs to the archive:
 * - If manually archived: true
 * - If tutor manually clicked "keep active / restore": false
 * - Automatically: true if older than 30 days
 */
export const isClassHomeworkArchived = (cls: ClassSession): boolean => {
  if (cls.isHomeworkArchived === true) return true;
  if (cls.isHomeworkActive === true) return false;
  return isHomeworkOlderThanOneMonth(cls.date);
};

/**
 * Exports a homework session as a downloadable JSON package
 */
export const exportHomeworkPackage = (cls: ClassSession, studentName?: string) => {
  const packageData = {
    tutorflow_type: 'homework_quiz_package',
    version: '1.0',
    exportedAt: new Date().toISOString(),
    topic: cls.topic || 'Homework',
    studentName: studentName || '',
    date: cls.date || '',
    totalQuestions: cls.homeworkQuiz?.length || 0,
    questions: cls.homeworkQuiz || [],
    assessment:cls.assessment,
    homeworkFile: cls.homeworkFile || null,
    notes: cls.homework || ''
  };

  const safeTopic = (cls.topic || 'BaiTap')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .substring(0, 40);

  const filename = `BaiTap_${safeTopic || 'DeBai'}_${cls.homeworkQuiz?.length || 0}cau.json`;
  
  const blob = new Blob([JSON.stringify(packageData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  soundEffects.playSuccess();
  toast.success(`Đã xuất file bài tập "${filename}" thành công!`);
};

/**
 * Exports created quiz questions as a reusable JSON template
 */
export const exportQuizQuestionsPackage = (
  topic: string,
  questions: QuizQuestion[],
  homeworkFile?: any,
  assessment?: Assessment
) => {
  if (!questions || questions.length === 0) {
    toast.error('Chưa có câu hỏi nào để xuất file!');
    return;
  }
  const packageData = {
    tutorflow_type: 'homework_quiz_package',
    version: '1.0',
    exportedAt: new Date().toISOString(),
    topic: topic || 'BaiTap',
    totalQuestions: questions.length,
    assessment,
    questions: questions,
    homeworkFile: homeworkFile || null,
  };

  const safeTopic = (topic || 'BaiTap')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .substring(0, 40);

  const filename = `DeBai_${safeTopic || 'Quiz'}_${questions.length}cau.json`;
  const blob = new Blob([JSON.stringify(packageData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  soundEffects.playSuccess();
  toast.success(`Đã xuất file đề bài "${filename}" thành công!`);
};

/**
 * Parses and validates an uploaded homework JSON file
 */
export const parseHomeworkPackageJson = (
  jsonStr: string
): { topic: string; questions: QuizQuestion[]; homeworkFile?: any; assessment?: Assessment } => {
  let data: any;
  try {
    data = JSON.parse(jsonStr);
  } catch (err) {
    throw new Error('File không hợp lệ hoặc không đúng định dạng JSON.');
  }

  let questions: QuizQuestion[] = [];
  let topic = '';
  let homeworkFile = null;

  if (data && typeof data === 'object') {
    if (data.topic && typeof data.topic === 'string') {
      topic = data.topic;
    }
    if (data.homeworkFile) {
      homeworkFile = data.homeworkFile;
    }
    if (Array.isArray(data.questions)) {
      questions = data.questions;
    } else if (Array.isArray(data.homeworkQuiz)) {
      questions = data.homeworkQuiz;
    } else if (Array.isArray(data)) {
      questions = data;
    }
  }

  // Normalize questions so all required fields are present
  questions = uniqueQuestions(
    questions.map((q, idx) => ({
      sectionId: data.assessment?.mode === 'exam' ? q.sectionId : undefined,
      id: q.id || `q_${Date.now()}_${idx}`,
      type: q.type || 'multiple-choice',
      questionText: q.questionText || '',
      options: Array.isArray(q.options) ? q.options : ['', '', '', ''],
      correctOptionIndex: typeof q.correctOptionIndex === 'number' ? q.correctOptionIndex : undefined,
      correctText: q.correctText || '',
      clozeAnswers: Array.isArray(q.clozeAnswers) ? q.clozeAnswers : [],
      explanation: q.explanation || '',
      audioData: q.audioData || undefined,
      audioPrompt: q.audioPrompt || undefined,
    }))
  );
  const assessment = data?.assessment ? { ...defaultAssessment(), ...data.assessment } : undefined;
  if (assessment && assessment.mode !== 'exam') assessment.sections = defaultAssessment().sections;
  const error = validate(questions, assessment);
  if (error) throw new Error(error);

  if (questions.length === 0 && !homeworkFile) {
    throw new Error('Không tìm thấy danh sách câu hỏi hoặc tài liệu bài tập trong file JSON.');
  }

  return { topic, questions, homeworkFile, assessment };
};
