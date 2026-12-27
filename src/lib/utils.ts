import { assembleParts, partsPath, isQuizMarker } from './homeworkStorage';
import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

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
    const commaIdx = base64Data.indexOf(',');
    const cleanLen = commaIdx >= 0 ? base64Data.length - commaIdx - 1 : base64Data.length;
    size = Math.round((cleanLen * 3) / 4);
  }
  if (!size || size <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(size) / Math.log(k));
  return parseFloat((size / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

const quizSizeCache = new WeakMap<object, number>();

export function calculateQuizSize(quiz?: any[]): number {
  if (!quiz || quiz.length === 0) return 0;
  const cached = quizSizeCache.get(quiz);
  if (cached !== undefined) return cached;
  try {
    const jsonString = JSON.stringify(quiz);
    const size = jsonString.length;
    quizSizeCache.set(quiz, size);
    return size;
  } catch (e) {
    console.warn("Failed to calculate quiz size", e);
    return 0;
  }
}

// Bound retained content by serialized length as well as item count.
const maxQuizChars = 4_000_000;
const resolvedChunkedQuizMemoryCache = new Map<string, { parsed: any[]; chars: number }>();

function cacheQuiz(key: string, parsed: any[], chars: number) {
  if (chars > maxQuizChars) return;
  resolvedChunkedQuizMemoryCache.delete(key);
  let total = chars;
  for (const item of resolvedChunkedQuizMemoryCache.values()) total += item.chars;
  for (const [id, item] of resolvedChunkedQuizMemoryCache) {
    if (total <= maxQuizChars && resolvedChunkedQuizMemoryCache.size < 12) break;
    resolvedChunkedQuizMemoryCache.delete(id);
    total -= item.chars;
  }
  resolvedChunkedQuizMemoryCache.set(key, { parsed, chars });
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
      const marker = cls.homeworkQuiz[0];
      const cacheKey = JSON.stringify([tutorId,cls.id,marker.uploadId,marker.checksum]);
      // 1. Đọc từ bộ nhớ đệm RAM (không lưu localStorage để tránh tràn quota 5MB)
      const memEntry = marker.uploadId && resolvedChunkedQuizMemoryCache.get(cacheKey);
      if (memEntry && Array.isArray(memEntry.parsed) && memEntry.parsed.length > 0) {
        cls.homeworkQuiz = memEntry.parsed;
        return;
      }

      try {
        const chunksRef = collection(db, partsPath(tutorId,cls.id,'quizChunks',marker));
        const chunkSnap = await getDocs(chunksRef);
        const raw = await assembleParts(chunkSnap.docs.map((d:any) => d.data()),marker);
        const resolved = JSON.parse(raw);
        if (!Array.isArray(resolved) || !resolved.length || isQuizMarker(resolved) ||
            (marker.originalLength && marker.originalLength !== resolved.length)) {
          throw new Error('Đề chưa đầy đủ.');
        }
        if (marker.uploadId) cacheQuiz(cacheKey, resolved, raw.length);
        cls.homeworkQuiz = resolved;
      } catch (e) {
        console.warn("Could not load chunked quiz within timeout for class", cls.id, e);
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

