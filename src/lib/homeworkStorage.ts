import { collection, doc, getDocsFromServer, setDoc, type Firestore } from 'firebase/firestore';

export type PartKind = 'chunks' | 'quizChunks' | 'studentChunks';
export type Manifest = { uploadId?: string; totalChunks?: number; checksum?: string };
export const isQuizMarker = (quiz?: { id: string }[] | null) =>
  quiz?.length === 1 && ['summary_quiz', 'chunked_quiz'].includes(quiz[0].id);

export function partsPath(tutorId: string, classId: string, kind: PartKind, meta: Manifest) {
  const root = `users/${tutorId}/classes/${classId}/${kind}`;
  if (!meta.uploadId && !meta.checksum) return root;
  if (!meta.uploadId?.match(/^[A-Za-z0-9_-]{16,64}$/) || !meta.totalChunks || !meta.checksum)
    throw new Error('Thiếu thông tin phiên bản tệp.');
  return `${root}/${meta.uploadId}/parts`;
}

async function digest(data: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('');
}

// Split Unicode JSON on code point boundaries. Files encoded as Base64 are ASCII.
export function splitParts(data: string) {
  const parts: string[] = [];
  for (let i = 0; i < data.length;) {
    let end = Math.min(i + 750000, data.length);
    while (true) {
      if (end < data.length && /[\uD800-\uDBFF]/.test(data[end-1])) end--;
      if (new TextEncoder().encode(data.slice(i, end)).length <= 800000) break;
      end = i + Math.floor((end - i) / 2);
    }
    parts.push(data.slice(i, end));
    i = end;
  }
  return parts;
}

export async function assembleParts(rows: {chunkIndex: number; data: string}[], meta: Manifest) {
  rows.sort((a,b) => a.chunkIndex - b.chunkIndex);
  if (!rows.length || (meta.totalChunks != null && rows.length !== meta.totalChunks) ||
      rows.some((r, i) => r.chunkIndex !== i || typeof r.data !== 'string' || !r.data))
    throw new Error('Tệp thiếu dữ liệu. Vui lòng tải lại trước khi chỉnh sửa.');
  const data = rows.map(r => r.data).join('');
  if (meta.checksum && await digest(data) !== meta.checksum)
    throw new Error('Nội dung tệp không khớp với phiên bản đã lưu.');
  return data;
}

export async function readParts(db: Firestore, tutor: string, id: string, kind: PartKind, meta: Manifest) {
  const snap = await getDocsFromServer(collection(db, partsPath(tutor, id, kind, meta)));
  return assembleParts(snap.docs.map(d => ({chunkIndex:d.get('chunkIndex'), data:d.get('data')})),meta);
}

// Never change published parts. Commit the new manifest on the class only after every write succeeds.
export async function stageParts(db: Firestore, tutor: string, id: string, kind: PartKind, data: string,
  progress?: (percent: number) => void) {
  if (!data) throw new Error('Tệp trống.');
  const parts = splitParts(data);
  const meta = { uploadId: crypto.randomUUID(), totalChunks: parts.length, checksum: await digest(data) };
  const path = partsPath(tutor, id, kind, meta);
  for (const [chunkIndex, part] of parts.entries()) {
    await setDoc(doc(db, path, 'part_' + chunkIndex), {chunkIndex, data:part});
    progress?.(Math.round(100 * (chunkIndex + 1) / parts.length));
  }
  return meta;
}

export async function stageQuiz(db: Firestore, tutor: string, id: string, quiz: any[]) {
  if (isQuizMarker(quiz)) throw new Error('Cần mở đầy đủ đề trước khi thay đổi nội dung.');
  const data = JSON.stringify(quiz);
  if (new TextEncoder().encode(data).length <= 700000) return quiz;
  const meta = await stageParts(db,tutor,id,'quizChunks',data);
  return [{ id:'chunked_quiz', type:'chunked', originalLength:quiz.length, ...meta }];
}

export async function stageFile<T extends {data:string}>(db: Firestore, tutor: string, id: string,
  kind: 'chunks'|'studentChunks', file: T, progress?: (percent:number)=>void) {
  if (!file.data.startsWith('data:')) return file;
  const meta = await stageParts(db,tutor,id,kind,file.data,progress);
  return {...file, ...meta, data:'chunked', provider:'chunked' as const, formatVersion:1};
}
