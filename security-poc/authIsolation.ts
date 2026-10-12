/**
 * Kiến trúc Cô lập Firebase Auth Instance cho StudentPortal
 * 
 * VẤN ĐỀ TRÊN CLIENT:
 * Nếu dùng chung default Firebase App (getAuth()), khi học viên đăng nhập bằng
 * signInWithCustomToken, phiên đăng nhập của GIÁO VIÊN trên cùng trình duyệt/PWA
 * sẽ bị ghi đè (logout gia sư).
 * 
 * GIẢI PHÁP KIẾN TRÚC:
 * 1. Khởi tạo một Firebase App phụ (Secondary Firebase App): 'student-portal-app'.
 * 2. Cấu hình browserSessionPersistence hoặc inMemoryPersistence cho Student App
 *    để phiên của học viên:
 *    - Không lưu vào localStorage dùng chung của Gia sư.
 *    - Không làm thay đổi auth state của default Firebase App (giữ nguyên phiên gia sư).
 *    - Khi đóng tab học viên, phiên gia sư không bị ảnh hưởng.
 *    - Khi học viên refresh hoặc logout, phiên gia sư độc lập hoàn toàn.
 */

export interface FirebaseClientAppConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

export const STUDENT_APP_NAME = 'student-portal-auth-isolated';

/**
 * Mô phỏng logic khởi tạo Secondary App và Auth cho StudentPortal
 * (Dùng cho POC và áp dụng ở StudentPortal sau khi nghiệm thu)
 */
export function createIsolatedStudentAuthClient(
  config: FirebaseClientAppConfig,
  getAppFn: (name: string) => any,
  initializeAppFn: (config: any, name: string) => any,
  getAuthFn: (app: any) => any,
  setPersistenceFn?: (auth: any, persistence: any) => Promise<void>,
  browserSessionPersistence?: any
) {
  let studentApp: any;
  try {
    studentApp = getAppFn(STUDENT_APP_NAME);
  } catch {
    studentApp = initializeAppFn(config, STUDENT_APP_NAME);
  }

  const studentAuth = getAuthFn(studentApp);

  return {
    studentApp,
    studentAuth,
    async ensureSessionPersistence() {
      if (setPersistenceFn && browserSessionPersistence) {
        await setPersistenceFn(studentAuth, browserSessionPersistence);
      }
    },
  };
}
