import { getApps, initializeApp, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';

export interface StudentClaims {
  role: 'student';
  tutorId: string;
  studentId: string;
  sessionVersion: number;
}

/**
 * Định dạng UID duy nhất, an toàn, không trùng với UID giáo viên
 * Prefix "student:" đảm bảo không đụng auth.users của giáo viên
 */
export function buildStudentUid(tutorId: string, studentId: string): string {
  return `student:${tutorId}:${studentId}`;
}

export interface ICustomTokenSigner {
  createCustomToken(uid: string, claims: StudentClaims): Promise<string>;
  verifyCustomTokenTestDouble?(token: string): { uid: string; claims: StudentClaims } | null;
}

/**
 * Signer sử dụng Firebase Admin SDK chính thức
 * Hoạt động khi có GOOGLE_APPLICATION_CREDENTIALS hoặc FIREBASE_AUTH_EMULATOR_HOST
 */
export class AdminSdkCustomTokenSigner implements ICustomTokenSigner {
  private auth: Auth;

  constructor(app?: App) {
    if (!getApps().length) {
      initializeApp({
        projectId: process.env.FIREBASE_PROJECT_ID || 'demo-tutorflow-security-testing',
      });
    }
    this.auth = getAuth(app);
  }

  async createCustomToken(uid: string, claims: StudentClaims): Promise<string> {
    return await this.auth.createCustomToken(uid, claims as unknown as Record<string, any>);
  }
}

/**
 * Controlled Test Double Signer
 * Sử dụng khi chạy trong môi trường Unit Test biệt lập không có Admin Service Account thực
 * Tạo định dạng JWT có chữ ký HMAC-SHA256 để kiểm thử giải mã và claims
 */
export class ControlledTestDoubleTokenSigner implements ICustomTokenSigner {
  private secret: string;

  constructor(secret = 'test-double-poc-hmac-secret-32-bytes!') {
    this.secret = secret;
  }

  async createCustomToken(uid: string, claims: StudentClaims): Promise<string> {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const now = Math.floor(Date.now() / 1000);
    const payload = Buffer.from(JSON.stringify({
      uid,
      sub: uid,
      iss: 'firebase-auth-poc-test-double',
      aud: 'https://identitytoolkit.googleapis.com/google.identitytoolkit.v1.IdentityToolkit',
      iat: now,
      exp: now + 3600,
      claims: {
        role: claims.role,
        tutorId: claims.tutorId,
        studentId: claims.studentId,
        sessionVersion: claims.sessionVersion,
      }
    })).toString('base64url');

    const crypto = await import('node:crypto');
    const signature = crypto
      .createHmac('sha256', this.secret)
      .update(`${header}.${payload}`)
      .digest('base64url');

    return `${header}.${payload}.${signature}`;
  }

  verifyCustomTokenTestDouble(token: string): { uid: string; claims: StudentClaims } | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      return {
        uid: payload.uid,
        claims: payload.claims,
      };
    } catch {
      return null;
    }
  }
}
