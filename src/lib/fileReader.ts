import { partsPath, assembleParts } from './homeworkStorage';
/**
 * GIAI ĐOẠN 2C.2B — SAFE UNIFIED FILE READER FOUNDATION
 * 
 * Helper module thống nhất dùng để đọc và tải xuống tài liệu từ các nguồn:
 * 1. Legacy Inline Base64: data = "data:application/pdf;base64,..."
 * 2. Legacy Chunked Firestore: data = 'chunked', lưu tại chunks hoặc studentChunks
 * 3. Legacy File URL: url = "https://..." hoặc data = "https://..."
 * 4. Versioned Storage: formatVersion >= 1 (định dạng tương lai có phân loại lỗi rõ ràng)
 * 
 * TUYỆT ĐỐI:
 * - Không thực hiện bất kỳ lệnh ghi/xóa Firestore nào (chỉ gọi getDocs để đọc).
 * - Không tự động sửa chunk lỗi.
 * - Kiểm tra tính toàn vẹn (gap check, duplicate check).
 * - Báo cáo rõ ràng nếu thiếu manifest hoặc không xác minh được chunk cuối.
 */

import { collection, getDocs, Firestore } from 'firebase/firestore';
import { downloadBase64File } from './utils';

export type FileReadErrorType =
  | 'MISSING_FILE_METADATA'
  | 'EMPTY_CHUNKS'
  | 'CHUNK_INDEX_GAP'
  | 'CHUNK_INDEX_DUPLICATE'
  | 'UNSUPPORTED_STORAGE_PROVIDER'
  | 'NETWORK_OR_PERMISSION_ERROR'
  | 'CORRUPTED_BASE64'
  | 'NOT_FOUND';

export interface FileReadResult {
  success: boolean;
  fileName: string;
  mimeType: string;
  dataUrl?: string;
  uploadId?: string;
  totalChunks?: number;
  isComplete: boolean;
  warning?: string;
  error?: {
    type: FileReadErrorType;
    message: string;
  };
}

export interface UnifiedFileTarget {
  name: string;
  type?: string;
  size?: number;
  data?: string;
  url?: string;
  storagePath?: string;
  provider?: 'inline' | 'chunked' | 'storage' | 'external_url';
  formatVersion?: number;
  uploadId?: string;
  totalChunks?: number;
  checksum?: string;
}

/**
 * Đọc nội dung tệp theo định dạng thống nhất mà không tải xuống
 */
export async function readUnifiedFile(
  db: Firestore,
  tutorId: string,
  classId: string,
  fileTarget: UnifiedFileTarget | null | undefined,
  subcollectionType: 'chunks' | 'studentChunks' = 'studentChunks'
): Promise<FileReadResult> {
  if (!fileTarget || (!fileTarget.data && !fileTarget.url && !fileTarget.storagePath)) {
    return {
      success: false,
      fileName: fileTarget?.name || 'unknown',
      mimeType: fileTarget?.type || 'application/octet-stream',
      isComplete: false,
      error: {
        type: 'MISSING_FILE_METADATA',
        message: 'Tài liệu không có siêu dữ liệu hoặc nội dung hợp lệ.'
      }
    };
  }

  const fileName = fileTarget.name || 'document';
  const mimeType = fileTarget.type || 'application/octet-stream';

  // 1. Phân định Versioned Storage (Storage Adapter)
  if (fileTarget.formatVersion && fileTarget.formatVersion >= 1 && fileTarget.provider === 'storage') {
    return {
      success: false,
      fileName,
      mimeType,
      isComplete: false,
      error: {
        type: 'UNSUPPORTED_STORAGE_PROVIDER',
        message: 'Lưu trữ đám mây Firebase Storage chưa được kích hoạt quyền tải trực tiếp trong phiên bản này.'
      }
    };
  }

  // 2. Phân định File URL trực tiếp nếu có
  const directUrl = fileTarget.url || (fileTarget.data?.startsWith('http') ? fileTarget.data : null);
  if (directUrl) {
    return {
      success: true,
      fileName,
      mimeType,
      dataUrl: directUrl,
      isComplete: true
    };
  }

  // 3. Phân định Legacy Chunked Firestore
  if (fileTarget.data === 'chunked') {
    try {
      const chunksCollectionPath = partsPath(tutorId,classId,subcollectionType,fileTarget);
      const chunksRef = collection(db, chunksCollectionPath);
      const snapshot = await getDocs(chunksRef);

      if (snapshot.empty) {
        return {
          success: false,
          fileName,
          mimeType,
          isComplete: false,
          error: {
            type: 'EMPTY_CHUNKS',
            message: `Không tìm thấy các phân mảnh tệp trong bộ sưu tập ${subcollectionType}. Tệp có thể chưa hoàn tất tải lên hoặc đã bị di dời.`
          }
        };
      }

      const chunkDocs = snapshot.docs.map(d => d.data());
      
      // Sắp xếp các chunk theo chunkIndex
      chunkDocs.sort((a, b) => (Number(a.chunkIndex) || 0) - (Number(b.chunkIndex) || 0));

      // Kiểm tra chỉ số trùng lặp và khoảng trống (Gap / Duplicate Validation)
      const seenIndices = new Set<number>();
      for (let i = 0; i < chunkDocs.length; i++) {
        const idx = Number(chunkDocs[i].chunkIndex);
        if (isNaN(idx)) {
          return {
            success: false,
            fileName,
            mimeType,
            isComplete: false,
            error: {
              type: 'CHUNK_INDEX_GAP',
              message: `Phát hiện phân mảnh không hợp lệ ở vị trí ${i}.`
            }
          };
        }

        if (seenIndices.has(idx)) {
          return {
            success: false,
            fileName,
            mimeType,
            isComplete: false,
            error: {
              type: 'CHUNK_INDEX_DUPLICATE',
              message: `Phát hiện phân mảnh bị trùng lặp ở chỉ số chunkIndex ${idx}.`
            }
          };
        }
        seenIndices.add(idx);
      }

      // Kiểm tra khoảng trống liên tục (0, 1, 2, ..., N-1)
      const minIndex = Math.min(...Array.from(seenIndices));
      const maxIndex = Math.max(...Array.from(seenIndices));

      if (minIndex !== 0) {
        return {
          success: false,
          fileName,
          mimeType,
          isComplete: false,
          error: {
            type: 'CHUNK_INDEX_GAP',
            message: `Thiếu phân mảnh đầu tiên (bắt đầu từ ${minIndex} thay vì 0).`
          }
        };
      }

      if (maxIndex !== chunkDocs.length - 1) {
        return {
          success: false,
          fileName,
          mimeType,
          isComplete: false,
          error: {
            type: 'CHUNK_INDEX_GAP',
            message: `Phát hiện khoảng trống trong dãy phân mảnh (thiếu phân mảnh giữa 0 và ${maxIndex}).`
          }
        };
      }

      // Nối các chunk lại thành Base64 hoàn chỉnh
      const fullBase64 = await assembleParts(chunkDocs.map(c => ({ chunkIndex:c.chunkIndex, data:c.data })), fileTarget);

      // Cảnh báo trung thực theo Quy tắc 3: Không có manifest, không thể khẳng định 100% chunk cuối đã tới
      let warningMsg: string | undefined;
      const expectedTotalChunks = fileTarget.totalChunks;
      if (expectedTotalChunks && chunkDocs.length < expectedTotalChunks) {
        return {
          success: false,
          fileName,
          mimeType,
          isComplete: false,
          error: {
            type: 'CHUNK_INDEX_GAP',
            message: `Thiếu phân mảnh cuối: Đọc được ${chunkDocs.length}/${expectedTotalChunks} phân mảnh.`
          }
        };
      } else if (!expectedTotalChunks) {
        warningMsg = 'Tệp chunked legacy không có manifest metadata tổng số chunk; hệ thống xác minh các chunk đọc được là liên tục từ 0 đến N-1.';
      }

      return {
        success: true,
        fileName,
        mimeType,
        dataUrl: fullBase64,
        totalChunks: chunkDocs.length,
        isComplete: true,
        warning: warningMsg
      };
    } catch (err: any) {
      console.error('[UnifiedFileReader] Error reading chunked file:', err);
      return {
        success: false,
        fileName,
        mimeType,
        isComplete: false,
        error: {
          type: 'NETWORK_OR_PERMISSION_ERROR',
          message: 'Không thể đọc dữ liệu phân mảnh do lỗi kết nối mạng hoặc quyền truy cập.'
        }
      };
    }
  }

  // 4. Phân định Legacy Inline Base64
  if (typeof fileTarget.data === 'string' && fileTarget.data.startsWith('data:')) {
    return {
      success: true,
      fileName,
      mimeType,
      dataUrl: fileTarget.data,
      isComplete: true
    };
  }

  // Nếu là chuỗi Base64 raw không có tiền tố data:
  if (typeof fileTarget.data === 'string' && fileTarget.data.length > 20) {
    const safeDataUrl = fileTarget.data.startsWith('data:') 
      ? fileTarget.data 
      : `data:${mimeType};base64,${fileTarget.data}`;
    return {
      success: true,
      fileName,
      mimeType,
      dataUrl: safeDataUrl,
      isComplete: true
    };
  }

  return {
    success: false,
    fileName,
    mimeType,
    isComplete: false,
    error: {
      type: 'NOT_FOUND',
      message: 'Không tìm thấy định dạng tệp tương thích.'
    }
  };
}

/**
 * Đọc và tải tệp về máy người dùng một cách an toàn
 */
export async function downloadUnifiedFile(
  db: Firestore,
  tutorId: string,
  classId: string,
  fileTarget: UnifiedFileTarget | null | undefined,
  subcollectionType: 'chunks' | 'studentChunks' = 'studentChunks',
  onProgress?: (percent: number) => void
): Promise<FileReadResult> {
  if (onProgress) onProgress(15);
  
  const readResult = await readUnifiedFile(db, tutorId, classId, fileTarget, subcollectionType);

  if (!readResult.success || !readResult.dataUrl) {
    return readResult;
  }

  if (onProgress) onProgress(85);

  if (readResult.dataUrl.startsWith('http')) {
    // Tải qua direct URL
    const link = document.createElement('a');
    link.href = readResult.dataUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.download = readResult.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } else {
    // Tải qua Base64 data URL
    downloadBase64File(readResult.dataUrl, readResult.fileName);
  }

  if (onProgress) onProgress(100);
  return readResult;
}
