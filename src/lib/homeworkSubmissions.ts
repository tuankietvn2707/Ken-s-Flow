import { doc, runTransaction, type Firestore } from 'firebase/firestore';
import { readParts, stageParts, type Manifest } from './homeworkStorage';
import type { ClassSession } from '../types';

type Kind = 'file' | 'quiz';
type Answer = Record<string, any>;
const submissionKey = (kind: Kind) => kind === 'quiz' ? 'studentQuizSubmission' : 'studentSubmission';
export function assertNotStale(current: Answer | undefined, expected: Answer | undefined, withdraw = false) {
  if (current?.submittedAt !== expected?.submittedAt || current?.isDraft !== expected?.isDraft ||
      (current?.revision ?? 0) !== (expected?.revision ?? 0))
    throw new Error('Bài đã thay đổi ở nơi khác. Hãy mở lại bài trước khi lưu.');
  if (current && !current.isDraft && !withdraw)
    throw new Error('Bài đã nộp. Không thể ghi đè bằng bản nháp.');
}

// Only remember data actually assembled and verified by readParts. The weak key
// is the hydrated submission, so closing the form releases the recording data.
type Loaded = {data: string; manifest: Manifest};
const verifiedAudio = new WeakMap<object, {tutor: string; id: string; entries: Map<string, Loaded>}>();

export function createAttachmentCache(previous?: {tutor: string; cls: ClassSession}) {
  const uploads = new Map<string, { data:string; promise:Promise<Manifest> }>();
  if (previous) {
    const {tutor, cls} = previous;
    for (const submission of [cls.studentSubmission, cls.studentQuizSubmission]) {
      const loaded = submission && verifiedAudio.get(submission);
      if (!loaded || loaded.tutor !== tutor || loaded.id !== cls.id) continue;
      for (const [label, {data, manifest}] of loaded.entries)
        uploads.set(JSON.stringify([tutor, cls.id, label]), {data, promise: Promise.resolve(manifest)});
    }
  }
  return {
    clear: () => uploads.clear(),
    async stage(db: Firestore, tutor: string, id: string, label: string, data: string, progress?: (n:number)=>void) {
      const key = JSON.stringify([tutor,id,label]);
      const existing = uploads.get(key);
      if (existing?.data === data) return existing.promise;
      const promise = stageParts(db,tutor,id,'studentChunks',data,progress);
      uploads.set(key,{data,promise});
      try { return await promise; }
      catch (e) { if (uploads.get(key)?.promise === promise) uploads.delete(key); throw e; }
    }
  };
}

export async function prepareSubmission(db: Firestore, tutor: string, id: string, kind: Kind,
  input: Answer, cache: ReturnType<typeof createAttachmentCache>, progress?: (n:number)=>void) {
  const next = {...input};
  if (kind === 'file') {
    if (input.file?.data === 'deferred') throw new Error('Vui lòng mở lại tệp bài làm trước khi lưu.');
    if (input.file?.data?.startsWith('data:')) {
      const meta = await cache.stage(db,tutor,id,'file',input.file.data,progress);
      next.file = {...input.file,...meta,data:'chunked',formatVersion:1,provider:'chunked'};
    }
    if (input.audio?.data?.startsWith('data:')) {
      const meta = await cache.stage(db,tutor,id,'voice',input.audio.data);
      next.audio = {...input.audio,...meta,data:'chunked'};
    }
  } else {
    next.answers = {...input.answers};
    const audioFiles: Record<string,Manifest> = {};
    const unique = new Map<string, Manifest>();
    for (const [key, value] of Object.entries(next.answers)) {
      if (typeof value !== 'string' || !value.startsWith('data:audio/')) continue;
      const meta = unique.get(value) ?? await cache.stage(db,tutor,id,'voice:'+key,value);
      unique.set(value, meta);
      audioFiles[key] = meta;
      next.answers[key] = 'chunked';
    }
    if (Object.keys(audioFiles).length) next.audioFiles = audioFiles;
  }
  return next;
}

export async function hydrateRecordings(db: Firestore,tutor: string, cls: ClassSession, kind?: Kind) {
  const sub = cls.studentSubmission, quiz = cls.studentQuizSubmission;
  if (kind !== 'quiz' && sub?.audio?.data === 'chunked') {
    const data = await readParts(db,tutor,cls.id,'studentChunks',sub.audio);
    cls.studentSubmission = {...sub,audio:{...sub.audio,data}};
    const {uploadId, totalChunks, checksum} = sub.audio;
    if (uploadId && checksum && totalChunks) {
      const entries = new Map([['voice', {data, manifest:{uploadId, totalChunks, checksum}}]]);
      verifiedAudio.set(cls.studentSubmission, {tutor, id:cls.id, entries});
    }
  }
  if (kind !== 'file' && quiz?.audioFiles) {
    const answers = {...quiz.answers};
    const entries = new Map<string, Loaded>();
    const recordings = new Map<string, string>();
    for (const [key,meta] of Object.entries(quiz.audioFiles)) {
      if (answers[key] !== 'chunked') continue;
      const {uploadId, totalChunks, checksum} = meta;
      const version = JSON.stringify([uploadId, totalChunks, checksum]);
      const data = recordings.get(version) ?? await readParts(db,tutor,cls.id,'studentChunks',meta);
      recordings.set(version, data);
      answers[key] = data;
      if (uploadId && checksum && totalChunks)
        entries.set('voice:' + key, {data, manifest:{uploadId, totalChunks, checksum}});
    }
    cls.studentQuizSubmission = {...quiz,answers};
    verifiedAudio.set(cls.studentQuizSubmission, {tutor, id:cls.id, entries});
  }
  return cls;
}

export async function commitSubmission(db: Firestore,tutor: string,cls: ClassSession,kind: Kind,
  input: Answer, withdraw = false) {
  const ref = doc(db,'users',tutor,'classes',cls.id);
  const key = submissionKey(kind);
  return runTransaction(db,async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists() || snap.get('studentId') !== cls.studentId) throw new Error('Không tìm thấy bài tập.');
    if (kind === 'quiz' && snap.get('assessment')?.version !== cls.assessment?.version)
      throw new Error('Giáo viên đã cập nhật đề. Vui lòng mở lại bài.');
    if (kind === 'quiz' && withdraw && ['test', 'exam'].includes(snap.get('assessment')?.mode))
      throw new Error('Hãy liên hệ giáo viên để thi lại.');
    const current = snap.get(key);
    assertNotStale(current,cls[key],withdraw);
    if (withdraw && (!current || current.isDraft || current.isForceSubmitted || (snap.get('teacherFeedback') && !snap.get('teacherFeedback').isAutoGraded)))
      throw new Error('Hãy liên hệ giáo viên để được trả bài.');
    const next = {...(withdraw ? {...current,isDraft:true} : input),revision:(current?.revision ?? 0)+1};
    tx.update(ref,{[key]:next});
    return next;
  });
}
