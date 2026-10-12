import { DecodedIdToken, IIdTokenVerifier, ApiResponse } from './studentSafeApiController.js';
import {
  StudentSafeClassSession,
  projectStudentSafeClassSession,
  StudentSafeFileMetadata,
} from './studentSafeContracts.js';

export interface DraftPayload {
  text?: string;
  expectedRevision?: number;
}

export interface SubmitPayload {
  text?: string;
  expectedRevision?: number;
  // Legacy file/audio preservation indicators
  preserveExistingFile?: boolean;
  preserveExistingAudio?: boolean;
}

export interface QuizSubmitPayload {
  answers: Record<string, any>;
  isDraft?: boolean;
  expectedRevision?: number;
}

export interface IBackendTransactionStore {
  getStudent(tutorId: string, studentId: string): Promise<Record<string, any> | null>;
  getClassSession(tutorId: string, classId: string): Promise<Record<string, any> | null>;
  // Server-side transaction implementation
  runTransaction<T>(updateFn: (transaction: {
    get: (classId: string) => Promise<Record<string, any> | null>;
    update: (classId: string, updates: Record<string, any>) => void;
  }) => Promise<T>): Promise<T>;
}

export class StudentSubmissionApiController {
  private store: IBackendTransactionStore;
  private tokenVerifier: IIdTokenVerifier;

  constructor(store: IBackendTransactionStore, tokenVerifier: IIdTokenVerifier) {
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

    // Reject custom tokens as bearer
    if (decoded.aud && typeof decoded.aud === 'string' && decoded.aud.includes('identitytoolkit.googleapis.com')) {
      return {
        authenticated: false,
        errorResponse: {
          status: 401,
          headers,
          body: {
            ok: false,
            code: 'AUTH_CUSTOM_TOKEN_NOT_ALLOWED',
            error: 'Custom Token không thể dùng làm Bearer token. Vui lòng sử dụng ID Token.',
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
            error: 'Phiên truy cập đã bị thu hồi hoặc đã đổi mã bảo mật.',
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

  // POST /api/student/portal/classes/:classId/draft
  async saveDraft(authHeader: string | undefined, classId: string, payload: DraftPayload): Promise<ApiResponse> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) {
      return auth.errorResponse!;
    }
    const { tutorId, studentId } = auth;
    const headers = this.getStandardHeaders();

    // Strict Allowlist validation on payload:
    // Only text and expectedRevision are allowed
    const sanitizedText = typeof payload?.text === 'string' ? payload.text : '';
    const clientExpectedRev = typeof payload?.expectedRevision === 'number' ? payload.expectedRevision : undefined;

    return await this.store.runTransaction(async (tx) => {
      const cls = await tx.get(classId);
      if (!cls) {
        return {
          status: 404,
          headers,
          body: { ok: false, code: 'CLASS_NOT_FOUND', error: 'Buổi học không tồn tại.' },
        };
      }

      // Check ownership
      if (cls.studentId !== studentId) {
        return {
          status: 403,
          headers,
          body: { ok: false, code: 'CLASS_ACCESS_DENIED', error: 'Bạn không có quyền truy cập buổi học này.' },
        };
      }

      const serverSub = cls.studentSubmission;

      // Rule H: Check if already officially submitted
      const isOfficiallySubmitted = !!(
        serverSub &&
        (serverSub.isDraft === false || (serverSub.submittedAt && serverSub.isDraft !== true))
      );
      if (isOfficiallySubmitted) {
        return {
          status: 409,
          headers,
          body: {
            ok: false,
            code: 'SUBMISSION_ALREADY_SUBMITTED',
            error: 'Bài tập đã nộp chính thức. Không thể lưu bản nháp đè lên bài chính thức.',
          },
        };
      }

      // Revision check (Revision Protection v1.32.6)
      const currentServerRev = typeof serverSub?.revision === 'number' && serverSub.revision >= 0
        ? serverSub.revision
        : 0;

      if (clientExpectedRev !== undefined && clientExpectedRev !== currentServerRev) {
        return {
          status: 409,
          headers,
          body: {
            ok: false,
            code: 'REVISION_CONFLICT',
            error: `Xung đột phiên bản: Máy chủ đang ở revision ${currentServerRev}, client mong đợi ${clientExpectedRev}.`,
            data: { serverRevision: currentServerRev },
          },
        };
      }

      const nextRev = currentServerRev + 1;

      // Preserve legacy file and audio untouched
      const preservedFile = serverSub?.file || null;
      const preservedAudio = serverSub?.audio || null;

      const newSubmission = {
        text: sanitizedText,
        submittedAt: new Date().toISOString(),
        isDraft: true,
        revision: nextRev,
        file: preservedFile,
        audio: preservedAudio,
      };

      tx.update(classId, {
        studentSubmission: newSubmission,
      });

      return {
        status: 200,
        headers,
        body: {
          ok: true,
          code: 'SUCCESS',
          data: {
            revision: nextRev,
            isDraft: true,
            submittedAt: newSubmission.submittedAt,
          },
        },
      };
    });
  }

  // POST /api/student/portal/classes/:classId/submit
  async submitAnswer(authHeader: string | undefined, classId: string, payload: SubmitPayload): Promise<ApiResponse> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) {
      return auth.errorResponse!;
    }
    const { studentId } = auth;
    const headers = this.getStandardHeaders();

    const sanitizedText = typeof payload?.text === 'string' ? payload.text.trim() : '';
    const clientExpectedRev = typeof payload?.expectedRevision === 'number' ? payload.expectedRevision : undefined;

    return await this.store.runTransaction(async (tx) => {
      const cls = await tx.get(classId);
      if (!cls) {
        return {
          status: 404,
          headers,
          body: { ok: false, code: 'CLASS_NOT_FOUND', error: 'Buổi học không tồn tại.' },
        };
      }

      if (cls.studentId !== studentId) {
        return {
          status: 403,
          headers,
          body: { ok: false, code: 'CLASS_ACCESS_DENIED', error: 'Bạn không có quyền nộp bài cho buổi học này.' },
        };
      }

      const serverSub = cls.studentSubmission;

      const currentServerRev = typeof serverSub?.revision === 'number' && serverSub.revision >= 0
        ? serverSub.revision
        : 0;

      if (clientExpectedRev !== undefined && clientExpectedRev !== currentServerRev) {
        return {
          status: 409,
          headers,
          body: {
            ok: false,
            code: 'REVISION_CONFLICT',
            error: `Xung đột phiên bản khi nộp bài: Máy chủ đang ở revision ${currentServerRev}, client gửi ${clientExpectedRev}.`,
            data: { serverRevision: currentServerRev },
          },
        };
      }

      const nextRev = currentServerRev + 1;

      // Preserve legacy file and audio 100%
      const preservedFile = serverSub?.file || null;
      const preservedAudio = serverSub?.audio || null;

      const newSubmission = {
        text: sanitizedText,
        submittedAt: new Date().toISOString(),
        isDraft: false, // Official submission
        revision: nextRev,
        file: preservedFile,
        audio: preservedAudio,
      };

      tx.update(classId, {
        studentSubmission: newSubmission,
      });

      return {
        status: 200,
        headers,
        body: {
          ok: true,
          code: 'SUCCESS',
          data: {
            revision: nextRev,
            isDraft: false,
            submittedAt: newSubmission.submittedAt,
          },
        },
      };
    });
  }

  // POST /api/student/portal/classes/:classId/withdraw
  async withdrawSubmission(authHeader: string | undefined, classId: string, type: 'file' | 'quiz'): Promise<ApiResponse> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) {
      return auth.errorResponse!;
    }
    const { studentId } = auth;
    const headers = this.getStandardHeaders();

    return await this.store.runTransaction(async (tx) => {
      const cls = await tx.get(classId);
      if (!cls) {
        return {
          status: 404,
          headers,
          body: { ok: false, code: 'CLASS_NOT_FOUND', error: 'Buổi học không tồn tại.' },
        };
      }

      if (cls.studentId !== studentId) {
        return {
          status: 403,
          headers,
          body: { ok: false, code: 'CLASS_ACCESS_DENIED', error: 'Bạn không có quyền rút bài này.' },
        };
      }

      if (type === 'quiz') {
        const serverQuiz = cls.studentQuizSubmission;
        if (!serverQuiz) {
          return {
            status: 400,
            headers,
            body: { ok: false, code: 'SUBMISSION_NOT_FOUND', error: 'Chưa có bài nộp trắc nghiệm để rút.' },
          };
        }

        const currentRev = typeof serverQuiz.revision === 'number' && serverQuiz.revision >= 0
          ? serverQuiz.revision
          : 0;
        const nextRev = currentRev + 1;

        const updatedQuizSub = {
          ...serverQuiz,
          isDraft: true,
          score: 'Bản nháp',
          revision: nextRev,
        };

        tx.update(classId, {
          studentQuizSubmission: updatedQuizSub,
        });

        return {
          status: 200,
          headers,
          body: {
            ok: true,
            code: 'SUCCESS',
            data: { revision: nextRev, isDraft: true },
          },
        };
      } else {
        const serverSub = cls.studentSubmission;
        if (!serverSub) {
          return {
            status: 400,
            headers,
            body: { ok: false, code: 'SUBMISSION_NOT_FOUND', error: 'Chưa có bài nộp để rút.' },
          };
        }

        const currentRev = typeof serverSub.revision === 'number' && serverSub.revision >= 0
          ? serverSub.revision
          : 0;
        const nextRev = currentRev + 1;

        const updatedSub = {
          ...serverSub,
          isDraft: true,
          revision: nextRev,
        };

        tx.update(classId, {
          studentSubmission: updatedSub,
        });

        return {
          status: 200,
          headers,
          body: {
            ok: true,
            code: 'SUCCESS',
            data: { revision: nextRev, isDraft: true },
          },
        };
      }
    });
  }

  // POST /api/student/portal/classes/:classId/quiz/submit
  async submitQuiz(authHeader: string | undefined, classId: string, payload: QuizSubmitPayload): Promise<ApiResponse> {
    const auth = await this.authenticateStudent(authHeader);
    if (!auth.authenticated || !auth.tutorId || !auth.studentId) {
      return auth.errorResponse!;
    }
    const { studentId } = auth;
    const headers = this.getStandardHeaders();

    const isDraft = Boolean(payload?.isDraft);
    const answers = payload?.answers && typeof payload.answers === 'object' ? payload.answers : {};
    const clientExpectedRev = typeof payload?.expectedRevision === 'number' ? payload.expectedRevision : undefined;

    return await this.store.runTransaction(async (tx) => {
      const cls = await tx.get(classId);
      if (!cls) {
        return {
          status: 404,
          headers,
          body: { ok: false, code: 'CLASS_NOT_FOUND', error: 'Buổi học không tồn tại.' },
        };
      }

      if (cls.studentId !== studentId) {
        return {
          status: 403,
          headers,
          body: { ok: false, code: 'CLASS_ACCESS_DENIED', error: 'Bạn không có quyền nộp quiz cho buổi học này.' },
        };
      }

      const homeworkQuiz = cls.homeworkQuiz;
      if (!homeworkQuiz) {
        return {
          status: 400,
          headers,
          body: { ok: false, code: 'QUIZ_NOT_CONFIGURED', error: 'Buổi học không có bài tập trắc nghiệm.' },
        };
      }

      const serverQuiz = cls.studentQuizSubmission;

      // If draft, prevent overwriting official submission
      if (isDraft) {
        const isQuizOfficiallySubmitted = !!(
          serverQuiz &&
          (serverQuiz.isDraft === false || (serverQuiz.submittedAt && serverQuiz.isDraft !== true))
        );
        if (isQuizOfficiallySubmitted) {
          return {
            status: 409,
            headers,
            body: {
              ok: false,
              code: 'SUBMISSION_ALREADY_SUBMITTED',
              error: 'Bài quiz đã nộp chính thức. Không thể lưu bản nháp đè lên bài chính thức.',
            },
          };
        }
      }

      const currentServerRev = typeof serverQuiz?.revision === 'number' && serverQuiz.revision >= 0
        ? serverQuiz.revision
        : 0;

      if (clientExpectedRev !== undefined && clientExpectedRev !== currentServerRev) {
        return {
          status: 409,
          headers,
          body: {
            ok: false,
            code: 'REVISION_CONFLICT',
            error: `Xung đột phiên bản quiz: Máy chủ đang ở revision ${currentServerRev}, client gửi ${clientExpectedRev}.`,
            data: { serverRevision: currentServerRev },
          },
        };
      }

      const nextRev = currentServerRev + 1;

      // Server-side authoritative grading algorithm (READ-ONLY from teacher source)
      let scoreStr = 'Bản nháp';
      let autoFeedback: any = null;

      if (!isDraft) {
        // Run grading
        let correctCount = 0;
        let gradableCount = 0;
        let hasEssay = false;

        const questions: any[] = homeworkQuiz.questions || [];
        for (const q of questions) {
          const qType = q.type || 'multiple-choice';
          if (qType === 'multiple-choice') {
            gradableCount++;
            // Note: HomeworkQuiz in raw class has correctOption (or correctOptionIndex)
            const correctOpt = q.correctOption !== undefined ? q.correctOption : q.correctOptionIndex;
            if (answers[q.id] === correctOpt) {
              correctCount++;
            }
          } else if (qType === 'fill-blank' || qType === 'ordering' || qType === 'listen-fill') {
            gradableCount++;
            const studentAns = String(answers[q.id] || '').trim();
            const correctAns = String(q.correctText || '').trim();
            const normalize = (s: string) => s.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_~()?]/g, "").replace(/\s+/g, " ").trim();
            if (normalize(studentAns) === normalize(correctAns)) {
              correctCount++;
            }
          } else if (qType === 'cloze') {
            const val = answers[q.id];
            try {
              const obj = typeof val === 'object' ? val : JSON.parse(String(val || '{}'));
              const clozeAns: string[] = q.clozeAnswers || [];
              clozeAns.forEach((cWord, idx) => {
                gradableCount++;
                const studentWord = String(obj[idx] || '').trim();
                const normalize = (s: string) => s.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_~()?]/g, "").replace(/\s+/g, " ").trim();
                if (normalize(studentWord) === normalize(cWord)) {
                  correctCount++;
                }
              });
            } catch {
              gradableCount += (q.clozeAnswers || []).length;
            }
          } else if (qType === 'essay') {
            hasEssay = true;
          }
        }

        if (gradableCount > 0) {
          scoreStr = `${correctCount}/${gradableCount}`;
          autoFeedback = {
            comment: hasEssay
              ? `Hệ thống tự động chấm: Đúng ${correctCount}/${gradableCount} câu (trắc nghiệm & điền từ). Phần tự luận đang chờ giáo viên chấm.`
              : `Hệ thống tự động chấm: Đúng ${correctCount}/${gradableCount} câu.`,
            grade: scoreStr,
            feedbackAt: new Date().toISOString(),
            isAutoGraded: true,
          };
        } else {
          scoreStr = 'Đã nộp tự luận';
          autoFeedback = {
            comment: 'Bài làm tự luận đã được ghi nhận và đang chờ giáo viên đánh giá.',
            grade: scoreStr,
            feedbackAt: new Date().toISOString(),
            isAutoGraded: true,
          };
        }
      }

      const committedQuiz = {
        answers,
        submittedAt: new Date().toISOString(),
        score: scoreStr,
        isDraft,
        revision: nextRev,
      };

      const updateData: Record<string, any> = {
        studentQuizSubmission: committedQuiz,
      };

      if (autoFeedback && !isDraft) {
        updateData.teacherFeedback = autoFeedback;
      }

      tx.update(classId, updateData);

      return {
        status: 200,
        headers,
        body: {
          ok: true,
          code: 'SUCCESS',
          data: {
            revision: nextRev,
            isDraft,
            score: isDraft ? undefined : scoreStr,
            feedback: autoFeedback || undefined,
          },
        },
      };
    });
  }
}
