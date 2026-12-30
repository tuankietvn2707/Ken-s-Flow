import {revealAssessment,type ProtectedQuizQuestion} from '../utils/quizSecurityUtils';
import { collection, getDocsFromServer, type Firestore } from 'firebase/firestore';
import type { ClassSession } from '../types';
import { isQuizMarker } from './homeworkStorage';
import { hydrateRecordings } from './homeworkSubmissions';
import { resolveChunkedQuizzes } from './utils';

export type DetailKind = 'questions' | 'quiz' | 'file';

export function quizLabel(cls: ClassSession) {
  const quiz = cls.homeworkQuiz;
  const count = isQuizMarker(quiz)
    ? quiz?.[0]?.originalLength
    : quiz?.length;
  return count ? count + ' câu hỏi' : 'Đề trắc nghiệm';
}

export function needsDetail(cls: ClassSession, kind: DetailKind) {
  if (
    kind === 'quiz' &&
    cls.studentQuizSubmission &&
    !cls.studentQuizSubmission.isDraft &&
    cls.homeworkQuiz?.some((q) => (q as ProtectedQuizQuestion).serverVaultToken)
  )
    return true;
  if (kind === 'file') return cls.studentSubmission?.audio?.data === 'chunked';
  return isQuizMarker(cls.homeworkQuiz) || (kind === 'quiz' &&
    Object.keys(cls.studentQuizSubmission?.audioFiles ?? {}).some(
      key => cls.studentQuizSubmission?.answers?.[key] === 'chunked'
    ));
}

// A new snapshot object invalidates earlier reads. Retain only concurrent requests.
export function createDetailLoader(read: (cls: ClassSession, kind: DetailKind) => Promise<ClassSession>) {
  const pending = new WeakMap<ClassSession, Map<DetailKind, Promise<ClassSession>>>();
  return (cls: ClassSession, kind: DetailKind): Promise<ClassSession> => {
    if (!needsDetail(cls, kind)) return Promise.resolve(cls);
    const requests = pending.get(cls) ?? new Map<DetailKind, Promise<ClassSession>>();
    pending.set(cls, requests);
    const running = requests.get(kind);
    if (running) return running;
    const result = read(cls, kind).finally(() => requests.delete(kind));
    requests.set(kind, result);
    return result;
  };
}

export function portalLoader(db: Firestore, tutor: string) {
  const load = createDetailLoader(async (cls, kind): Promise<ClassSession> => {
    const full = {...cls};
    if (kind === 'questions') {
      await resolveChunkedQuizzes([full], tutor, db, getDocsFromServer, collection);
      if (isQuizMarker(full.homeworkQuiz)) throw new Error('Đề chưa tải đủ. Hãy thử lại hoặc báo giáo viên.');
    } else {
      if (kind === 'quiz') full.homeworkQuiz = (await load(cls, 'questions')).homeworkQuiz;
      if (kind === 'quiz' && full.studentQuizSubmission && !full.studentQuizSubmission.isDraft)
        full.homeworkQuiz = await revealAssessment(full.homeworkQuiz || []);
      await hydrateRecordings(db, tutor, full, kind);
      if (needsDetail(full, kind)) throw new Error('Chưa tải đủ bản ghi âm.');
    }
    return full;
  });
  return load;
}
