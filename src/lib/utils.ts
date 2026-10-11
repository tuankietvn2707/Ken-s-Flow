import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { ClassSession, DuplicateSessionCandidateGroup } from '../types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function safeAtob(str: string): string {
  try {
    if (!str) return '';
    // 1. Remove data URL prefix if present (e.g. "data:image/png;base64,")
    let cleanStr = str;
    if (cleanStr.includes(',')) {
      cleanStr = cleanStr.split(',')[1];
    }
    // 2. Remove all whitespaces, newlines, tabs
    cleanStr = cleanStr.replace(/\s/g, '');
    
    // 3. Convert URL-safe base64 to standard base64
    cleanStr = cleanStr.replace(/-/g, '+').replace(/_/g, '/');
    
    // 4. Pad with '=' if the length is not a multiple of 4
    const padNeeded = (4 - (cleanStr.length % 4)) % 4;
    if (padNeeded > 0) {
      cleanStr += '='.repeat(padNeeded);
    }
    
    return atob(cleanStr);
  } catch (e) {
    console.warn("safeAtob failed to decode string:", e);
    return '';
  }
}

/**
 * Format bytes into a human-readable file size string.
 */
export function formatFileSize(bytes?: number, base64Data?: string): string {
  let size = bytes;
  if ((!size || size <= 0) && base64Data) {
    const cleanStr = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    size = Math.round((cleanStr.length * 3) / 4);
  }
  if (!size || size <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(size) / Math.log(k));
  return parseFloat((size / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function calculateQuizSize(quiz?: any[]): number {
  if (!quiz || quiz.length === 0) return 0;
  try {
    const jsonString = JSON.stringify(quiz);
    return new Blob([jsonString]).size;
  } catch (e) {
    console.warn("Failed to calculate quiz size", e);
    return 0;
  }
}

export async function resolveChunkedQuizzes(
  classesData: any[],
  tutorId: string,
  db: any,
  getDocs: any,
  collection: any
): Promise<any[]> {
  const chunkedClasses = classesData.filter(
    cls => cls.homeworkQuiz && cls.homeworkQuiz.length === 1 && cls.homeworkQuiz[0]?.id === 'chunked_quiz'
  );
  if (chunkedClasses.length === 0) return classesData;

  await Promise.all(
    chunkedClasses.map(async (cls) => {
      try {
        const chunksRef = collection(db, `users/${tutorId}/classes/${cls.id}/quizChunks`);
        const chunkSnap = await getDocs(chunksRef);
        if (!chunkSnap.empty) {
          let sortedChunks = chunkSnap.docs.map((d: any) => d.data());
          sortedChunks.sort((a: any, b: any) => a.chunkIndex - b.chunkIndex);
          const fullQuizString = sortedChunks.map((c: any) => c.data).join('');
          cls.homeworkQuiz = JSON.parse(fullQuizString);
        }
      } catch (e) {
        console.error("Failed to load chunked quiz for class", cls.id, e);
        cls.homeworkQuiz = [];
      }
    })
  );
  return classesData;
}

export function downloadBase64File(base64DataUrl: string, fileName: string) {
  try {
    // If it doesn't look like a standard data URL, just download it directly
    if (!base64DataUrl.startsWith('data:')) {
      const link = document.createElement('a');
      link.href = base64DataUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    const parts = base64DataUrl.split(',');
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : '';
    const b64Data = parts[1];
    
    const byteCharacters = safeAtob(b64Data);
    if (!byteCharacters) {
      throw new Error("Decoding base64 data returned empty string");
    }
    const byteArrays = [];
    
    for (let offset = 0; offset < byteCharacters.length; offset += 512) {
      const slice = byteCharacters.slice(offset, offset + 512);
      
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      
      const byteArray = new Uint8Array(byteNumbers);
      byteArrays.push(byteArray);
    }
    
    const blob = new Blob(byteArrays, { type: mime });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    
    // Clean up
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 100);
  } catch (error) {
    console.error("Error helper downloading file:", error);
    // Fallback to direct link download in case of issues
    const link = document.createElement('a');
    link.href = base64DataUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

/**
 * Chuẩn hóa và lọc các buổi học nhóm nghi ngờ trùng lặp (cùng groupSessionId, studentId và chưa thanh toán).
 * - Giữ bản ghi đầu tiên (activeSession) để hiển thị và tính toán công nợ.
 * - Các bản ghi trùng lặp kế tiếp được chuyển vào hiddenSessions để đối chiếu trong modal kiểm tra.
 * - Tuyệt đối không xóa bất kỳ document nào trên Cloud Firestore.
 */
export function filterDuplicateGroupSessions(classesList: ClassSession[]): {
  sanitizedClasses: ClassSession[];
  duplicateCandidateIds: string[];
  duplicateCandidateGroups: DuplicateSessionCandidateGroup[];
} {
  const seenGroupSessionKeys = new Set<string>();
  const duplicateCandidateIds: string[] = [];
  const sanitizedClasses: ClassSession[] = [];
  const duplicateGroupsMap = new Map<string, DuplicateSessionCandidateGroup>();

  for (const cls of classesList) {
    if (cls.groupSessionId && cls.studentId && !cls.isPaid) {
      const sessionKey = `${cls.groupSessionId}_${cls.studentId}`;
      if (seenGroupSessionKeys.has(sessionKey)) {
        duplicateCandidateIds.push(cls.id);
        const existingGroup = duplicateGroupsMap.get(sessionKey);
        if (existingGroup) {
          existingGroup.hiddenSessions.push(cls);
        }
        continue;
      }
      seenGroupSessionKeys.add(sessionKey);
      duplicateGroupsMap.set(sessionKey, {
        sessionKey,
        groupSessionId: cls.groupSessionId,
        studentId: cls.studentId,
        activeSession: cls,
        hiddenSessions: []
      });
    }
    sanitizedClasses.push(cls);
  }

  const candidateGroups = duplicateCandidateIds.length > 0
    ? Array.from(duplicateGroupsMap.values()).filter(g => g.hiddenSessions.length > 0)
    : [];

  return {
    sanitizedClasses: duplicateCandidateIds.length > 0 ? sanitizedClasses : classesList,
    duplicateCandidateIds,
    duplicateCandidateGroups: candidateGroups
  };
}

