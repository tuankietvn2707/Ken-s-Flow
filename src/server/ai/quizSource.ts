import mammoth from 'mammoth';
import { MAX_AI_SOURCE_BYTES, MAX_AI_SOURCE_TEXT_LENGTH } from '../../types/quizGeneration.js';
import { QuizGenerationError, type QuizSource } from './quizAgent.js';

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp',
  heic: 'image/heic', heif: 'image/heif',
};

export function cleanSourceText(text: string): string {
  return text.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<(?:br\s*\/|br|\/p|\/div|\/li)>/gi, '\n')
    .replace(/<\/?(?:p|br|div|span|b|strong|i|em|u|s|ul|ol|li|h[1-6]|table|tbody|tr|td|th|blockquote|pre|code)\b[^>]*>/gi, ' ')
    .replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (_, e) => ({ nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }[e] || ' '))
    .replace(/\u0000/g, '').trim();
}

export async function prepareQuizSource(body: Record<string, unknown>): Promise<QuizSource> {
  if (body.sourceText !== undefined && typeof body.sourceText !== 'string') {
    throw new QuizGenerationError('INVALID_SOURCE', 'Nội dung nguồn phải là văn bản.', 400);
  }
  if (String(body.sourceText || '').length > 240_000) {
    throw new QuizGenerationError('SOURCE_TOO_LARGE', 'Nội dung nguồn quá dài. Hãy chia thành từng phần.', 413);
  }
  const textParts = [cleanSourceText(String(body.sourceText || ''))];
  let attachment: QuizSource['attachment'];
  if (body.fileData !== undefined && body.fileData !== null && body.fileData !== '') {
    if (typeof body.fileData !== 'string' || body.fileData.length > Math.ceil(MAX_AI_SOURCE_BYTES * 4 / 3) + 1024) {
      throw new QuizGenerationError('SOURCE_TOO_LARGE', 'File dùng tạo bài AI tối đa 2 MB. Hãy chọn trang cần dùng hoặc dán nội dung.', 413);
    }
    const prefix = body.fileData.match(/^data:([^;,]+)[^,]*;base64,/i);
    const encoded = (prefix ? body.fileData.slice(prefix[0].length) : body.fileData).replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (!encoded || !/^[A-Za-z0-9+/]*={0,2}$/.test(encoded) || encoded.length % 4 === 1) {
      throw new QuizGenerationError('INVALID_SOURCE', 'File tải lên không đọc được. Hãy chọn lại file.', 400);
    }
    const bytes = Buffer.from(encoded, 'base64');
    if (!bytes.length || bytes.length > MAX_AI_SOURCE_BYTES) {
      throw new QuizGenerationError('SOURCE_TOO_LARGE', 'File dùng tạo bài AI phải có dữ liệu và không vượt quá 2 MB.', 413);
    }
    const extension = typeof body.fileName === 'string' ? body.fileName.split('.').pop()?.toLowerCase() || '' : '';
    const suppliedMime = typeof body.fileType === 'string' ? body.fileType.split(';')[0].toLowerCase() : '';
    const mimeType = suppliedMime && suppliedMime !== 'application/octet-stream'
      ? suppliedMime : MIME_BY_EXTENSION[extension] || prefix?.[1]?.toLowerCase() || '';
    if (!Object.values(MIME_BY_EXTENSION).includes(mimeType)) {
      throw new QuizGenerationError('UNSUPPORTED_SOURCE', 'Hãy dùng PDF, DOCX, TXT UTF-8, JPG, PNG, WebP hoặc HEIC.', 400);
    }
    if (mimeType === 'text/plain') {
      textParts.push(bytes.toString('utf8').replace(/^\uFEFF/, '').trim());
    } else if (mimeType.includes('wordprocessingml')) {
      try {
        const result = await mammoth.extractRawText({ buffer: bytes });
        if (!result.value.trim()) throw new Error('empty');
        textParts.push(result.value.trim());
      } catch {
        throw new QuizGenerationError('INVALID_SOURCE', 'Không đọc được nội dung Word. Hãy lưu lại dạng DOCX hoặc dán văn bản.', 400);
      }
    } else {
      if (mimeType === 'application/pdf' && bytes.subarray(0, 5).toString() !== '%PDF-') {
        throw new QuizGenerationError('INVALID_SOURCE', 'File PDF không hợp lệ. Hãy chọn lại file gốc.', 400);
      }
      attachment = { mimeType, data: bytes.toString('base64') };
    }
  }
  const text = textParts.filter(Boolean).join('\n\n');
  if (text.length > MAX_AI_SOURCE_TEXT_LENGTH) {
    throw new QuizGenerationError('SOURCE_TOO_LARGE', 'Nguồn văn bản tối đa 60.000 ký tự. Hãy chọn phần bài học cần tạo câu hỏi.', 413);
  }
  if (!text && !attachment && (body.fileData || body.sourceText)) {
    throw new QuizGenerationError('INVALID_SOURCE', 'Nguồn tài liệu chưa có nội dung đọc được.', 400);
  }
  return { text, ...(attachment ? { attachment } : {}) };
}
