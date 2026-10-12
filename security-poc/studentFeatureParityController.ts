import { DecodedIdToken, IIdTokenVerifier, ApiResponse } from './studentSafeApiController.js';
import {
  StudentSafeNotification,
  StudentSafeTimeSlot,
  StudentSafeGamificationState,
  projectStudentSafeNotification,
  projectStudentSafeTimeSlot,
  projectStudentSafeGamification,
  projectStudentSafeFile,
  StudentSafeFileMetadata,
} from './studentSafeContracts.js';

export interface IFeatureParityStore {
  getStudent(tutorId: string, studentId: string): Promise<Record<string, any> | null>;
  updateStudent(tutorId: string, studentId: string, updates: Record<string, any>): Promise<void>;
  getClassSession(tutorId: string, classId: string): Promise<Record<string, any> | null>;
  updateClassSession?(tutorId: string, classId: string, updates: Record<string, any>): Promise<void>;
  getTimeSlots(tutorId: string): Promise<Array<Record<string, any>>>;
  getTimeSlotById(tutorId: string, slotId: string): Promise<Record<string, any> | null>;
  updateTimeSlot(tutorId: string, slotId: string, updates: Record<string, any>): Promise<void>;
  bookTimeSlotAtomic?(tutorId: string, slotId: string, studentId: string): Promise<{ success: boolean; slot?: Record<string, any>; error?: string }>;
  getNotifications(tutorId: string, studentId: string): Promise<Array<Record<string, any>>>;
  getNotificationById(tutorId: string, studentId: string, notifId: string): Promise<Record<string, any> | null>;
  updateNotification(tutorId: string, studentId: string, notifId: string, updates: Record<string, any>): Promise<void>;
  markAllNotificationsRead?(tutorId: string, studentId: string): Promise<number>;
}

export class StudentFeatureParityController {
  private store: IFeatureParityStore;
  private tokenVerifier: IIdTokenVerifier;

  constructor(store: IFeatureParityStore, tokenVerifier: IIdTokenVerifier) {
    this.store = store;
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

  private async authenticateStudent(authHeader: string | undefined): Promise<{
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
            error: 'Custom Token không thể dùng làm Bearer token.',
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
            error: 'Quyền truy cập không hợp lệ. Yêu cầu quyền học viên.',
          },
        },
      };
    }

    const student = await this.store.getStudent(decoded.tutorId, decoded.studentId);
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
            error: 'Phiên truy cập đã bị thu hồi.',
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

  // =========================================================================
  // 1. LEGACY FILE & AUDIO ACCESS API (READ-ONLY)
  // =========================================================================

  // GET /api/student/portal/classes/:classId/file
  async getLegacyFileMetadata(authHeader: string | undefined, classId: string): Promise<ApiResponse<StudentSafeFileMetadata>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) return auth.errorResponse!;

    const cls = await this.store.getClassSession(auth.tutorId, classId);
    if (!cls) {
      return {
        status: 404,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'CLASS_NOT_FOUND', error: 'Buổi học không tồn tại.' },
      };
    }

    if (cls.studentId !== auth.studentId) {
      return {
        status: 403,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'CLASS_ACCESS_DENIED', error: 'Không có quyền truy cập.' },
      };
    }

    const fileMeta = projectStudentSafeFile(cls.studentSubmission?.file || cls.homeworkFile);
    if (!fileMeta) {
      return {
        status: 404,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'FILE_NOT_FOUND', error: 'Không tìm thấy file đính kèm.' },
      };
    }

    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: { ok: true, code: 'SUCCESS', data: fileMeta },
    };
  }

  // GET /api/student/portal/classes/:classId/file/download
  async downloadLegacyFileContent(
    authHeader: string | undefined,
    classId: string
  ): Promise<ApiResponse<{ fileMetadata: StudentSafeFileMetadata; contentBase64: string; signedDownloadUrl: string }>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) return auth.errorResponse!;

    const cls = await this.store.getClassSession(auth.tutorId, classId);
    if (!cls) {
      return {
        status: 404,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'CLASS_NOT_FOUND', error: 'Buổi học không tồn tại.' },
      };
    }

    if (cls.studentId !== auth.studentId) {
      return {
        status: 403,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'CLASS_ACCESS_DENIED', error: 'Không có quyền truy cập.' },
      };
    }

    const rawFile = cls.studentSubmission?.file || cls.homeworkFile;
    const fileMeta = projectStudentSafeFile(rawFile);
    if (!fileMeta) {
      return {
        status: 404,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'FILE_NOT_FOUND', error: 'Không tìm thấy file đính kèm.' },
      };
    }

    // Mock/Simulated legacy binary base64 content stream and secure signed URL
    const mockContentBase64 = rawFile.contentBase64 || 'JVBERi0xLjQKJSDigJMgS2VuJ3MgVHV0b3JGbG93IExlZ2FjeSBGaWxlIENvbnRlbnQ...';
    const signedDownloadUrl = `https://demo-storage.tutorflow.local/signed-dl/${auth.tutorId}/${classId}/${encodeURIComponent(fileMeta.name)}?token=st_dl_valid_sig`;

    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: {
        ok: true,
        code: 'SUCCESS',
        data: {
          fileMetadata: fileMeta,
          contentBase64: mockContentBase64,
          signedDownloadUrl,
        },
      },
    };
  }

  // POST /api/student/portal/classes/:classId/draft/flush (OFFLINE AUTO-SAVE FLUSH WITH REVISION CHECK)
  async flushOfflineDraft(
    authHeader: string | undefined,
    classId: string,
    payload: { studentSubmissionText: string; expectedRevision: number; offlineTimestamp: string }
  ): Promise<ApiResponse<{ revision: number; status: string }>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) return auth.errorResponse!;

    const cls = await this.store.getClassSession(auth.tutorId, classId);
    if (!cls) {
      return {
        status: 404,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'CLASS_NOT_FOUND', error: 'Buổi học không tồn tại.' },
      };
    }

    if (cls.studentId !== auth.studentId) {
      return {
        status: 403,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'CLASS_ACCESS_DENIED', error: 'Không có quyền truy cập.' },
      };
    }

    const serverRevision = typeof cls.revision === 'number' ? cls.revision : 0;
    if (serverRevision !== payload.expectedRevision) {
      return {
        status: 409,
        headers: this.getStandardHeaders(),
        body: {
          ok: false,
          code: 'REVISION_CONFLICT',
          error: `Dữ liệu nháp ngoại tuyến bị lỗi thời (Server revision: ${serverRevision}, Expected revision: ${payload.expectedRevision}). Bản nháp local đã được bảo lưu.`,
        },
      };
    }

    const newRevision = serverRevision + 1;
    if (this.store.updateClassSession) {
      await this.store.updateClassSession(auth.tutorId, classId, {
        studentSubmission: {
          text: payload.studentSubmissionText,
          isDraft: true,
          submittedAt: payload.offlineTimestamp,
          revision: newRevision,
        },
        revision: newRevision,
      });
    }

    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: {
        ok: true,
        code: 'SUCCESS',
        data: { revision: newRevision, status: 'FLUSHED' },
      },
    };
  }

  // POST /api/student/portal/classes/:classId/file/upload (STRICTLY PROHIBITED)
  async uploadNewFileAttempt(authHeader: string | undefined): Promise<ApiResponse> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated) return auth.errorResponse!;

    return {
      status: 403,
      headers: this.getStandardHeaders(),
      body: {
        ok: false,
        code: 'UPLOAD_PROHIBITED',
        error: 'Tính năng tải file mới lên máy chủ hiện chưa được bật. Chỉ hỗ trợ xem file lịch sử.',
      },
    };
  }

  // =========================================================================
  // 2. BOOKING SYSTEM API
  // =========================================================================

  // GET /api/student/portal/slots
  async getTimeSlots(authHeader: string | undefined): Promise<ApiResponse<StudentSafeTimeSlot[]>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) return auth.errorResponse!;

    const rawSlots = await this.store.getTimeSlots(auth.tutorId);
    const projectedSlots = rawSlots
      .map(s => projectStudentSafeTimeSlot(s, auth.studentId!))
      .filter((s): s is StudentSafeTimeSlot => s !== null);

    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: { ok: true, code: 'SUCCESS', data: projectedSlots },
    };
  }

  // POST /api/student/portal/slots/:slotId/book
  async bookSlot(authHeader: string | undefined, slotId: string): Promise<ApiResponse<StudentSafeTimeSlot>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) return auth.errorResponse!;

    if (this.store.bookTimeSlotAtomic) {
      const result = await this.store.bookTimeSlotAtomic(auth.tutorId, slotId, auth.studentId);
      if (!result.success) {
        return {
          status: result.error === 'SLOT_NOT_FOUND' ? 404 : 409,
          headers: this.getStandardHeaders(),
          body: {
            ok: false,
            code: result.error || 'SLOT_ALREADY_BOOKED',
            error: result.error === 'SLOT_NOT_FOUND' ? 'Khung giờ không tồn tại.' : 'Khung giờ này đã được đặt bởi học viên khác.',
          },
        };
      }
      return {
        status: 200,
        headers: this.getStandardHeaders(),
        body: {
          ok: true,
          code: 'SUCCESS',
          data: projectStudentSafeTimeSlot(result.slot, auth.studentId)!,
        },
      };
    }

    const slot = await this.store.getTimeSlotById(auth.tutorId, slotId);
    if (!slot) {
      return {
        status: 404,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'SLOT_NOT_FOUND', error: 'Khung giờ không tồn tại.' },
      };
    }

    if (slot.status === 'booked') {
      return {
        status: 409,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'SLOT_ALREADY_BOOKED', error: 'Khung giờ này đã được đặt bởi học viên khác.' },
      };
    }

    const nowIso = new Date().toISOString();
    await this.store.updateTimeSlot(auth.tutorId, slotId, {
      status: 'booked',
      bookedByStudentId: auth.studentId,
      bookedAt: nowIso,
    });

    const updatedSlot = await this.store.getTimeSlotById(auth.tutorId, slotId);
    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: {
        ok: true,
        code: 'SUCCESS',
        data: projectStudentSafeTimeSlot(updatedSlot, auth.studentId)!,
      },
    };
  }

  // POST /api/student/portal/slots/:slotId/cancel
  async cancelSlot(authHeader: string | undefined, slotId: string): Promise<ApiResponse<StudentSafeTimeSlot>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) return auth.errorResponse!;

    const slot = await this.store.getTimeSlotById(auth.tutorId, slotId);
    if (!slot) {
      return {
        status: 404,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'SLOT_NOT_FOUND', error: 'Khung giờ không tồn tại.' },
      };
    }

    if (slot.status !== 'booked' || slot.bookedByStudentId !== auth.studentId) {
      return {
        status: 403,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'SLOT_CANCEL_DENIED', error: 'Bạn chỉ được hủy khung giờ do chính mình đặt.' },
      };
    }

    await this.store.updateTimeSlot(auth.tutorId, slotId, {
      status: 'available',
      bookedByStudentId: null,
      cancelledAt: new Date().toISOString(),
    });

    const updatedSlot = await this.store.getTimeSlotById(auth.tutorId, slotId);
    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: {
        ok: true,
        code: 'SUCCESS',
        data: projectStudentSafeTimeSlot(updatedSlot, auth.studentId)!,
      },
    };
  }

  // =========================================================================
  // 3. NOTIFICATIONS API
  // =========================================================================

  // GET /api/student/portal/notifications
  async getNotifications(authHeader: string | undefined): Promise<ApiResponse<StudentSafeNotification[]>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) return auth.errorResponse!;

    const rawNotifs = await this.store.getNotifications(auth.tutorId, auth.studentId);
    const projected = rawNotifs
      .map(n => projectStudentSafeNotification(n))
      .filter((n): n is StudentSafeNotification => n !== null);

    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: { ok: true, code: 'SUCCESS', data: projected },
    };
  }

  // POST /api/student/portal/notifications/mark-all-read
  async markAllNotificationsRead(authHeader: string | undefined): Promise<ApiResponse<{ unreadCount: number; updatedCount: number }>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) return auth.errorResponse!;

    let count = 0;
    if (this.store.markAllNotificationsRead) {
      count = await this.store.markAllNotificationsRead(auth.tutorId, auth.studentId);
    } else {
      const notifs = await this.store.getNotifications(auth.tutorId, auth.studentId);
      for (const n of notifs) {
        if (!n.read) {
          await this.store.updateNotification(auth.tutorId, auth.studentId, n.id, {
            read: true,
            readAt: new Date().toISOString(),
          });
          count++;
        }
      }
    }

    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: {
        ok: true,
        code: 'SUCCESS',
        data: { unreadCount: 0, updatedCount: count },
      },
    };
  }

  // POST /api/student/portal/notifications/:notifId/read
  async markNotificationRead(authHeader: string | undefined, notifId: string): Promise<ApiResponse<StudentSafeNotification>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) return auth.errorResponse!;

    const notif = await this.store.getNotificationById(auth.tutorId, auth.studentId, notifId);
    if (!notif) {
      return {
        status: 404,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'NOTIFICATION_NOT_FOUND', error: 'Thông báo không tồn tại.' },
      };
    }

    const nowIso = new Date().toISOString();
    await this.store.updateNotification(auth.tutorId, auth.studentId, notifId, {
      read: true,
      readAt: nowIso,
    });

    const updated = await this.store.getNotificationById(auth.tutorId, auth.studentId, notifId);
    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: {
        ok: true,
        code: 'SUCCESS',
        data: projectStudentSafeNotification(updated)!,
      },
    };
  }

  // =========================================================================
  // 4. GAMIFICATION API (SERVER-SIDE AUTHORITATIVE REWARDS)
  // =========================================================================

  // GET /api/student/portal/gamification
  async getGamificationState(authHeader: string | undefined): Promise<ApiResponse<StudentSafeGamificationState>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) return auth.errorResponse!;

    const student = await this.store.getStudent(auth.tutorId, auth.studentId);
    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: {
        ok: true,
        code: 'SUCCESS',
        data: projectStudentSafeGamification(student)!,
      },
    };
  }

  // POST /api/student/portal/gamification/claim-reward
  async claimReward(authHeader: string | undefined, questId: string): Promise<ApiResponse<StudentSafeGamificationState>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) return auth.errorResponse!;

    const student = await this.store.getStudent(auth.tutorId, auth.studentId);
    if (!student) {
      return {
        status: 404,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'STUDENT_NOT_FOUND', error: 'Không tìm thấy học viên.' },
      };
    }

    const claimedQuests: string[] = Array.isArray(student.claimedQuests) ? [...student.claimedQuests] : [];
    if (claimedQuests.includes(questId)) {
      return {
        status: 409,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'REWARD_ALREADY_CLAIMED', error: 'Phần thưởng nhiệm vụ này đã được nhận trước đó.' },
      };
    }

    // Authoritative Server Reward Catalog
    const rewardCatalog: Record<string, { gems: number; xp: number }> = {
      daily_checkin: { gems: 10, xp: 20 },
      first_homework: { gems: 30, xp: 50 },
      quiz_master: { gems: 50, xp: 100 },
    };

    const reward = rewardCatalog[questId];
    if (!reward) {
      return {
        status: 400,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'INVALID_QUEST_ID', error: 'Mã nhiệm vụ không hợp lệ.' },
      };
    }

    const currentGems = typeof student.gems === 'number' ? student.gems : 0;
    const currentXp = typeof student.xp === 'number' ? student.xp : 0;

    claimedQuests.push(questId);
    await this.store.updateStudent(auth.tutorId, auth.studentId, {
      gems: currentGems + reward.gems,
      xp: currentXp + reward.xp,
      claimedQuests,
    });

    const updatedStudent = await this.store.getStudent(auth.tutorId, auth.studentId);
    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: {
        ok: true,
        code: 'SUCCESS',
        data: projectStudentSafeGamification(updatedStudent)!,
      },
    };
  }

  // POST /api/student/portal/gamification/equip
  async equipAccessory(authHeader: string | undefined, accessoryId: string): Promise<ApiResponse<StudentSafeGamificationState>> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) return auth.errorResponse!;

    const student = await this.store.getStudent(auth.tutorId, auth.studentId);
    if (!student) {
      return {
        status: 404,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'STUDENT_NOT_FOUND', error: 'Không tìm thấy học viên.' },
      };
    }

    const unlocked: string[] = Array.isArray(student.unlockedAccessories) ? student.unlockedAccessories : [];
    if (accessoryId !== 'none' && !unlocked.includes(accessoryId)) {
      return {
        status: 400,
        headers: this.getStandardHeaders(),
        body: { ok: false, code: 'ACCESSORY_LOCKED', error: 'Trang phục này chưa được mở khóa.' },
      };
    }

    await this.store.updateStudent(auth.tutorId, auth.studentId, {
      activeAccessory: accessoryId,
    });

    const updatedStudent = await this.store.getStudent(auth.tutorId, auth.studentId);
    return {
      status: 200,
      headers: this.getStandardHeaders(),
      body: {
        ok: true,
        code: 'SUCCESS',
        data: projectStudentSafeGamification(updatedStudent)!,
      },
    };
  }
}
