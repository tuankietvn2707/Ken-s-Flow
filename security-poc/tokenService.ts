import crypto from 'node:crypto';

/**
 * Cấu hình bảo mật Token
 * - 256-bit cryptographic entropy (32 bytes ngẫu nhiên)
 * - URL-safe Base64 encoding (không ký tự +, /, =)
 * - SHA-256 hash lưu trữ (Firestore không bao giờ lưu raw token)
 */
export const TOKEN_CONFIG = {
  ENTROPY_BYTES: 32, // 256 bits
  DEFAULT_TTL_DAYS: 90, // Thời hạn mặc định 90 ngày
  PREFIX: 'tf_st_', // Prefix nhận diện token học viên TutorFlow
};

export interface GenerateTokenResult {
  rawToken: string;       // Chỉ hiển thị cho gia sư 1 lần duy nhất để tạo link
  tokenHash: string;      // Lưu trữ an toàn trong Firestore: sha256(rawToken)
  issuedAt: string;       // ISO Timestamp
  expiresAt: string;      // ISO Timestamp
}

/**
 * Tạo Secure Student Access Token với CSPRNG (crypto.randomBytes)
 * Tuyệt đối không dùng Math.random(), không dùng tutorId/studentId làm secret
 */
export function generateStudentAccessToken(ttlDays = TOKEN_CONFIG.DEFAULT_TTL_DAYS): GenerateTokenResult {
  const randomBytes = crypto.randomBytes(TOKEN_CONFIG.ENTROPY_BYTES);
  // Base64URL encoding (RFC 4648 §5)
  const base64UrlToken = randomBytes
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const rawToken = `${TOKEN_CONFIG.PREFIX}${base64UrlToken}`;
  const tokenHash = hashStudentAccessToken(rawToken);

  const now = new Date();
  const expires = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);

  return {
    rawToken,
    tokenHash,
    issuedAt: now.toISOString(),
    expiresAt: expires.toISOString(),
  };
}

/**
 * Băm token bằng SHA-256 an toàn
 * Toàn bộ so sánh hash phải dùng timingSafeEqual để chống Timing Attack
 */
export function hashStudentAccessToken(rawToken: string): string {
  if (!rawToken || typeof rawToken !== 'string') {
    throw new Error('Invalid token format');
  }
  return crypto.createHash('sha256').update(rawToken.trim()).digest('hex');
}

/**
 * Xác minh token an toàn chống timing attack
 */
export function verifyTokenHashConstantTime(rawToken: string, storedHash: string): boolean {
  if (!rawToken || !storedHash) return false;
  try {
    const computedHash = hashStudentAccessToken(rawToken);
    const bufA = Buffer.from(computedHash, 'utf8');
    const bufB = Buffer.from(storedHash, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

/**
 * Kiểm tra cấu trúc token format trước khi xử lý sâu
 */
export function isValidTokenFormat(rawToken: unknown): boolean {
  if (typeof rawToken !== 'string') return false;
  const trimmed = rawToken.trim();
  // Prefix 'tf_st_' + 43 ký tự Base64URL (cho 32 bytes) = 49 ký tự
  // Cho phép linh hoạt từ 40 đến 128 ký tự an toàn
  const regex = /^tf_st_[A-Za-z0-9_-]{40,100}$/;
  return regex.test(trimmed);
}
