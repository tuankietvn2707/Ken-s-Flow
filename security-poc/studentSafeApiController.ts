import {
  projectStudentSafeProfile,
  projectStudentSafeClassSession,
  StudentSafeProfile,
  StudentSafeClassSession,
} from './studentSafeContracts.js';

export interface DecodedIdToken {
  uid: string;
  role?: string;
  tutorId?: string;
  studentId?: string;
  sessionVersion?: number;
  [key: string]: any;
}

export interface IBackendDataProvider {
  getStudent(tutorId: string, studentId: string): Promise<Record<string, any> | null>;
  getClasses(tutorId: string, studentId: string): Promise<Array<Record<string, any>>>;
  getClassById(tutorId: string, classId: string): Promise<Record<string, any> | null>;
}

export interface IIdTokenVerifier {
  verifyIdToken(idToken: string): Promise<DecodedIdToken>;
}

export interface ApiResponse<T = any> {
  status: number;
  headers: Record<string, string>;
  body: {
    ok: boolean;
    data?: T;
    error?: string;
    code: string;
  };
}

export class StudentSafeApiController {
  private dataProvider: IBackendDataProvider;
  private tokenVerifier: IIdTokenVerifier;

  constructor(dataProvider: IBackendDataProvider, tokenVerifier: IIdTokenVerifier) {
    this.dataProvider = dataProvider;
    this.tokenVerifier = tokenVerifier;
  }

  private getStandardHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      'Pragma': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    };
  }

  async authenticateStudent(authHeader: string | undefined): Promise<{
    authenticated: boolean;
    tutorId?: string;
    studentId?: string;
    sessionVersion?: number;
    errorResponse?: ApiResponse;
  }> {
    const headers = this.getStandardHeaders();

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return {
        authenticated: false,
        errorResponse: {
          status: 401,
          headers,
          body: {
            ok: false,
            code: 'AUTH_REQUIRED',
            error: 'Thiếu hoặc sai tiêu đề xác thực Authorization: Bearer.',
          },
        },
      };
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return {
        authenticated: false,
        errorResponse: {
          status: 401,
          headers,
          body: {
            ok: false,
            code: 'AUTH_TOKEN_EMPTY',
            error: 'Token xác thực không được để trống.',
          },
        },
      };
    }

    let decoded: DecodedIdToken;
    try {
      decoded = await this.tokenVerifier.verifyIdToken(token);
    } catch {
      return {
        authenticated: false,
        errorResponse: {
          status: 401,
          headers,
          body: {
            ok: false,
            code: 'AUTH_INVALID_TOKEN',
            error: 'Phiên xác thực không hợp lệ hoặc đã hết hạn.',
          },
        },
      };
    }

    if (decoded.aud && typeof decoded.aud === 'string' && decoded.aud.includes('identitytoolkit.googleapis.com')) {
      return {
        authenticated: false,
        errorResponse: {
          status: 401,
          headers,
          body: {
            ok: false,
            code: 'AUTH_CUSTOM_TOKEN_NOT_ALLOWED',
            error: 'Custom Token không thể dùng làm Bearer token. Vui lòng đăng nhập để nhận ID Token.',
          },
        },
      };
    }

    if (decoded.role !== 'student' || !decoded.tutorId || !decoded.studentId) {
      return {
        authenticated: false,
        errorResponse: {
          status: 403,
          headers,
          body: {
            ok: false,
            code: 'AUTH_FORBIDDEN_ROLE',
            error: 'Quyền truy cập không hợp lệ.',
          },
        },
      };
    }

    const student = await this.dataProvider.getStudent(decoded.tutorId, decoded.studentId);
    if (!student) {
      return {
        authenticated: false,
        errorResponse: {
          status: 404,
          headers,
          body: {
            ok: false,
            code: 'STUDENT_NOT_FOUND',
            error: 'Hồ sơ học viên không tồn tại.',
          },
        },
      };
    }

    if (student.status !== 'active') {
      return {
        authenticated: false,
        errorResponse: {
          status: 403,
          headers,
          body: {
            ok: false,
            code: 'STUDENT_INACTIVE',
            error: 'Tài khoản học viên hiện đang tạm khóa.',
          },
        },
      };
    }

    const currentSessionVersion = typeof student.sessionVersion === 'number' ? student.sessionVersion : 1;
    if (decoded.sessionVersion !== currentSessionVersion || currentSessionVersion < 1) {
      return {
        authenticated: false,
        errorResponse: {
          status: 401,
          headers,
          body: {
            ok: false,
            code: 'AUTH_SESSION_REVOKED',
            error: 'Phiên truy cập đã bị thu hồi hoặc đã đổi mật mã truy cập.',
          },
        },
      };
    }

    return {
      authenticated: true,
      tutorId: decoded.tutorId,
      studentId: decoded.studentId,
      sessionVersion: currentSessionVersion,
    };
  }

  async getProfile(authHeader: string | undefined): Promise<ApiResponse<StudentSafeProfile>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) {
      return auth.errorResponse!;
    }

    const student = await this.dataProvider.getStudent(auth.tutorId, auth.studentId);
    const safeProfile = projectStudentSafeProfile(student);

    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: {
        ok: true,
        code: 'SUCCESS',
        data: safeProfile!,
      },
    };
  }

  async getClasses(authHeader: string | undefined): Promise<ApiResponse<StudentSafeClassSession[]>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) {
      return auth.errorResponse!;
    }

    const rawClasses = await this.dataProvider.getClasses(auth.tutorId, auth.studentId);
    const safeClasses = rawClasses
      .map(c => projectStudentSafeClassSession(c))
      .filter((c): c is StudentSafeClassSession => c !== null);

    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: {
        ok: true,
        code: 'SUCCESS',
        data: safeClasses,
      },
    };
  }

  async getClassById(authHeader: string | undefined, classId: string): Promise<ApiResponse<StudentSafeClassSession>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) {
      return auth.errorResponse!;
    }

    const rawClass = await this.dataProvider.getClassById(auth.tutorId, classId);
    if (!rawClass) {
      return {
        status: 404,
        headers: this.getStandardHeaders(),
        body: {
          ok: false,
          code: 'CLASS_NOT_FOUND',
          error: 'Buổi học không tồn tại.',
        },
      };
    }

    if (rawClass.studentId !== auth.studentId) {
      return {
        status: 403,
        headers: this.getStandardHeaders(),
        body: {
          ok: false,
          code: 'CLASS_ACCESS_DENIED',
          error: 'Bạn không có quyền truy cập buổi học này.',
        },
      };
    }

    const safeClass = projectStudentSafeClassSession(rawClass);

    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: {
        ok: true,
        code: 'SUCCESS',
        data: safeClass!,
      },
    };
  }
}
