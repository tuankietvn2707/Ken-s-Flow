import { isValidTokenFormat, verifyTokenHashConstantTime } from './tokenService.js';
import { ICustomTokenSigner, buildStudentUid, StudentClaims } from './tokenSigner.js';
import { toStudentSafeProfile, StudentSafeProfile } from './studentSafeContracts.js';

export interface VerifySessionRequest {
  tutorId: unknown;
  studentId: unknown;
  portalToken: unknown;
}

export interface VerifySessionResponseSuccess {
  ok: true;
  customToken: string;
  studentSafeProfile: StudentSafeProfile;
}

export interface VerifySessionResponseError {
  ok: false;
  error: string; // Thông điệp an toàn, không rò rỉ chi tiết nội bộ
  code: string;
}

export type VerifySessionResponse = VerifySessionResponseSuccess | VerifySessionResponseError;

export interface IStudentRepository {
  getStudent(tutorId: string, studentId: string): Promise<Record<string, any> | null>;
}

/**
 * Backend Auth Controller cho Student Session
 */
export class StudentAuthController {
  private studentRepo: IStudentRepository;
  private tokenSigner: ICustomTokenSigner;
  // [POC-ONLY IN-MEMORY RATE LIMITER]
  // Note: Production single-instance or multi-pod deployment must use Redis or Firestore persistent rate limiting.
  private rateLimitMap: Map<string, { count: number; resetAt: number }>;

  constructor(studentRepo: IStudentRepository, tokenSigner: ICustomTokenSigner) {
    this.studentRepo = studentRepo;
    this.tokenSigner = tokenSigner;
    this.rateLimitMap = new Map();
  }

  /**
   * Endpoint POC: POST /api/student/session/verify
   */
  async verifySession(
    reqBody: VerifySessionRequest,
    clientIp = '127.0.0.1'
  ): Promise<{ status: number; headers: Record<string, string>; body: VerifySessionResponse }> {
    const headers = {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      'Pragma': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    };

    // 1. Rate limiting chống Brute Force (5 attempts / phút cho mỗi IP)
    const now = Date.now();
    const rateData = this.rateLimitMap.get(clientIp) || { count: 0, resetAt: now + 60000 };
    if (now > rateData.resetAt) {
      rateData.count = 0;
      rateData.resetAt = now + 60000;
    }
    rateData.count++;
    this.rateLimitMap.set(clientIp, rateData);

    if (rateData.count > 15) { // Giới hạn 15 req/phút
      return {
        status: 429,
        headers,
        body: {
          ok: false,
          code: 'AUTH_RATE_LIMITED',
          error: 'Quá nhiều yêu cầu. Vui lòng thử lại sau giây lát.',
        },
      };
    }

    // 2. Kiểm tra cấu trúc request & kiểu dữ liệu
    if (!reqBody || typeof reqBody !== 'object') {
      return {
        status: 400,
        headers,
        body: { ok: false, code: 'AUTH_INVALID_REQUEST', error: 'Yêu cầu không hợp lệ.' },
      };
    }

    const { tutorId, studentId, portalToken } = reqBody;

    // 3. Giới hạn độ dài input & Format validation (phòng chống DoS và Injection)
    if (
      typeof tutorId !== 'string' || tutorId.trim().length === 0 || tutorId.length > 64 ||
      typeof studentId !== 'string' || studentId.trim().length === 0 || studentId.length > 64 ||
      typeof portalToken !== 'string' || portalToken.trim().length === 0 || portalToken.length > 128
    ) {
      return {
        status: 400,
        headers,
        body: { ok: false, code: 'AUTH_INVALID_INPUT', error: 'Thông tin xác thực không đúng định dạng.' },
      };
    }

    const cleanTutorId = tutorId.trim();
    const cleanStudentId = studentId.trim();
    const cleanToken = portalToken.trim();

    // 4. Kiểm tra token format cơ bản (Prefix tf_st_, URL-safe Base64)
    if (!isValidTokenFormat(cleanToken)) {
      // Tuyệt đối không log token thô
      return {
        status: 401,
        headers,
        body: { ok: false, code: 'AUTH_INVALID_CREDENTIALS', error: 'Liên kết truy cập không hợp lệ hoặc đã hết hạn.' },
      };
    }

    // 5. Truy vấn hồ sơ học viên từ Repository
    const student = await this.studentRepo.getStudent(cleanTutorId, cleanStudentId);
    if (!student) {
      // Trả cùng một thông báo lỗi để chống User Enumeration
      return {
        status: 401,
        headers,
        body: { ok: false, code: 'AUTH_INVALID_CREDENTIALS', error: 'Liên kết truy cập không hợp lệ hoặc đã hết hạn.' },
      };
    }

    // 6. Kiểm tra trạng thái học viên
    if (student.status !== 'active') {
      return {
        status: 403,
        headers,
        body: { ok: false, code: 'AUTH_STUDENT_INACTIVE', error: 'Tài khoản học viên hiện đang bị tạm khóa.' },
      };
    }

    // 7. Xác minh Token Hash bằng thuật toán thời gian hằng số (Constant-time)
    const storedHash = student.portalTokenHash;
    if (!storedHash || typeof storedHash !== 'string') {
      return {
        status: 401,
        headers,
        body: { ok: false, code: 'AUTH_INVALID_CREDENTIALS', error: 'Liên kết truy cập không hợp lệ hoặc đã hết hạn.' },
      };
    }

    const isMatch = verifyTokenHashConstantTime(cleanToken, storedHash);
    if (!isMatch) {
      return {
        status: 401,
        headers,
        body: { ok: false, code: 'AUTH_INVALID_CREDENTIALS', error: 'Liên kết truy cập không hợp lệ hoặc đã hết hạn.' },
      };
    }

    // 8. Kiểm tra thời hạn Token (TTL)
    if (student.tokenExpiresAt) {
      const expiresTime = new Date(student.tokenExpiresAt).getTime();
      if (!isNaN(expiresTime) && Date.now() > expiresTime) {
        return {
          status: 401,
          headers,
          body: { ok: false, code: 'AUTH_TOKEN_EXPIRED', error: 'Liên kết truy cập đã hết hạn. Vui lòng liên hệ gia sư để nhận link mới.' },
        };
      }
    }

    // 9. Kiểm tra phiên (Session Revocation)
    const sessionVersion = typeof student.sessionVersion === 'number' ? student.sessionVersion : 1;
    if (sessionVersion < 1) {
      return {
        status: 403,
        headers,
        body: { ok: false, code: 'AUTH_SESSION_REVOKED', error: 'Phiên truy cập đã bị thu hồi.' },
      };
    }

    // 10. Tạo UID và Claims an toàn đã được Backend xác minh
    const uid = buildStudentUid(cleanTutorId, cleanStudentId);
    const claims: StudentClaims = {
      role: 'student',
      tutorId: cleanTutorId,
      studentId: cleanStudentId,
      sessionVersion,
    };

    // Client TUYỆT ĐỐI không được can thiệp vào claims này
    const customToken = await this.tokenSigner.createCustomToken(uid, claims);

    // 11. Chuẩn bị hồ sơ an toàn cho học viên (Loại bỏ triệt để thông tin riêng tư)
    const studentSafeProfile = toStudentSafeProfile(student)!;

    return {
      status: 200,
      headers,
      body: {
        ok: true,
        customToken,
        studentSafeProfile,
      },
    };
  }
}
