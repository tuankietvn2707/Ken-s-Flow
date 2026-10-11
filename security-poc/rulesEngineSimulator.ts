// security-poc/rulesEngineSimulator.ts
// Công cụ giả lập công cụ đánh giá Rules theo đúng đặc tả của Firestore Security Rules v2

export interface AuthContext {
  uid: string | null;
  token?: {
    role?: string;
    tutorId?: string;
    studentId?: string;
    sessionVersion?: number;
    [key: string]: any;
  };
}

export interface SecurityRequest {
  auth: AuthContext | null;
  resource?: { data: any };
  resourceData?: any;
  resource_data?: any;
  method: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  queryFilters?: Array<{ field: string; op: string; value: any }>;
  updateData?: any;
}

export class RulesEvaluator {
  private db: Map<string, any> = new Map();

  constructor(initialData: Record<string, any>) {
    for (const [path, data] of Object.entries(initialData)) {
      this.db.set(path, JSON.parse(JSON.stringify(data)));
    }
  }

  getDoc(path: string): any {
    return this.db.get(path) || null;
  }

  evaluate(req: SecurityRequest): { allowed: boolean; reason?: string } {
    const { auth, method, path, queryFilters, updateData } = req;
    const currentDoc = this.db.get(path);

    // Helpers
    const isAuthenticated = auth !== null && auth.uid !== null;
    const isTutor = (userId: string) => isAuthenticated && auth?.uid === userId;
    const isStudent = (userId: string, sId: string) =>
      isAuthenticated &&
      auth?.token?.role === 'student' &&
      auth?.token?.tutorId === userId &&
      auth?.token?.studentId === sId;

    const isClassOwner = (userId: string, classData: any) =>
      isAuthenticated &&
      auth?.token?.role === 'student' &&
      auth?.token?.tutorId === userId &&
      classData &&
      classData.studentId === auth?.token?.studentId;

    const isSessionActive = (userId: string, sId: string) => {
      const student = this.getDoc(`users/${userId}/students/${sId}`);
      if (!student) return false;
      return (
        student.sessionVersion === auth?.token?.sessionVersion &&
        student.status === 'active'
      );
    };

    // 1. System collections
    if (path.startsWith('system/')) {
      if (method === 'get' || method === 'list') return { allowed: true };
      return { allowed: false, reason: 'System collection is read-only' };
    }

    // 2. Time Slots
    if (path.startsWith('time_slots/')) {
      if (method === 'get' || method === 'list') return { allowed: true };
      if (method === 'create') {
        if (isAuthenticated && updateData?.tutorId === auth?.uid) return { allowed: true };
        return { allowed: false, reason: 'Only tutor can create their own slot' };
      }
      if (method === 'delete') {
        if (isAuthenticated && currentDoc?.tutorId === auth?.uid) return { allowed: true };
        return { allowed: false, reason: 'Only tutor can delete their slot' };
      }
      if (method === 'update') {
        if (isAuthenticated && currentDoc?.tutorId === auth?.uid) return { allowed: true };
        // Student booking
        if (
          isAuthenticated &&
          auth?.token?.role === 'student' &&
          currentDoc?.tutorId === auth?.token?.tutorId
        ) {
          // Check slot steal: if current is booked and booking student != current student
          if (
            currentDoc.status === 'available' &&
            updateData.status === 'booked' &&
            updateData.bookedByStudentId === auth?.token?.studentId
          ) {
            return { allowed: true };
          }
          // Student cancel own slot
          if (
            currentDoc.status === 'booked' &&
            currentDoc.bookedByStudentId === auth?.token?.studentId &&
            updateData.status === 'available'
          ) {
            return { allowed: true };
          }
          return { allowed: false, reason: 'Invalid slot update or slot already taken' };
        }
        return { allowed: false, reason: 'Unauthorized slot update' };
      }
    }

    // 3. User subcollections (/users/{userId}/...)
    const userMatch = path.match(/^users\/([^\/]+)(?:\/(.*))?$/);
    if (!userMatch) {
      return { allowed: false, reason: 'Default deny' };
    }

    const userId = userMatch[1];
    const subpath = userMatch[2] || '';

    // Tutor full permissions on their own space
    if (isTutor(userId)) {
      return { allowed: true };
    }

    // Subpath: students/{studentId}
    const studentMatch = subpath.match(/^students\/([^\/]+)(?:\/(.*))?$/);
    if (studentMatch) {
      const studentId = studentMatch[1];
      const nested = studentMatch[2];

      // Nested notifications: students/{studentId}/notifications/{notifId}
      if (nested && nested.startsWith('notifications/')) {
        if (method === 'get' || method === 'list') {
          return { allowed: isStudent(userId, studentId) };
        }
        if (method === 'update') {
          if (!isStudent(userId, studentId)) return { allowed: false };
          const allowedFields = ['read', 'readAt'];
          const changedKeys = Object.keys(updateData || {});
          const isAllowed = changedKeys.every(k => allowedFields.includes(k));
          return { allowed: isAllowed, reason: isAllowed ? undefined : 'Modifying restricted notification fields' };
        }
        return { allowed: false, reason: 'Student cannot create/delete personal notifications' };
      }

      // Root student doc
      if (method === 'get') {
        return { allowed: isStudent(userId, studentId) };
      }
      if (method === 'list') {
        return { allowed: false, reason: 'Student cannot list students' };
      }
      if (method === 'update') {
        if (!isStudent(userId, studentId)) return { allowed: false, reason: 'Not student' };
        if (!isSessionActive(userId, studentId)) return { allowed: false, reason: 'Session revoked' };

        const allowedFields = [
          'selectedMascot', 'activeAccessory', 'unlockedAccessories', 'claimedQuests', 'avatar', 'syncedEvents'
        ];
        const changedKeys = Object.keys(updateData || {});
        const isAllowed = changedKeys.every(k => allowedFields.includes(k));
        if (!isAllowed) return { allowed: false, reason: 'Updating fields outside allowlist' };

        // Ensure immutable fields were not tampered with
        if (updateData.fee !== undefined && updateData.fee !== currentDoc.fee) return { allowed: false, reason: 'Cannot change fee' };
        if (updateData.status !== undefined && updateData.status !== currentDoc.status) return { allowed: false, reason: 'Cannot change status' };
        return { allowed: true };
      }
      return { allowed: false, reason: 'Student cannot create/delete student profile' };
    }

    // Subpath: classes or classes/{classId}
    if (subpath === 'classes' || subpath.startsWith('classes/')) {
      if (subpath === 'classes' && method === 'list') {
        if (!isAuthenticated || auth?.token?.role !== 'student' || auth?.token?.tutorId !== userId) {
          return { allowed: false, reason: 'Unauthorized list' };
        }
        // Firestore rules check: query MUST filter by studentId == auth.token.studentId
        const hasMatchingStudentFilter = queryFilters?.some(
          f => f.field === 'studentId' && f.op === '==' && f.value === auth?.token?.studentId
        );
        return {
          allowed: !!hasMatchingStudentFilter,
          reason: hasMatchingStudentFilter ? undefined : 'Missing where studentId clause'
        };
      }

      const classMatch = subpath.match(/^classes\/([^\/]+)(?:\/(.*))?$/);
      if (classMatch) {
        const classId = classMatch[1];
        const nested = classMatch[2];

      // Nested subcollections
      if (nested) {
        const parentClass = this.getDoc(`users/${userId}/classes/${classId}`);
        const hasParentAccess = isClassOwner(userId, parentClass);

        if (nested.startsWith('chunks/') || nested.startsWith('quizChunks/')) {
          if (method === 'get' || method === 'list') {
            return { allowed: hasParentAccess };
          }
          return { allowed: false, reason: 'Chunks are read-only for students' };
        }

        if (nested.startsWith('studentChunks/')) {
          if (method === 'get' || method === 'list') {
            return { allowed: hasParentAccess };
          }
          // LOCKED: Students can NEVER write/update/delete studentChunks
          return { allowed: false, reason: 'Legacy studentChunks are locked for writing' };
        }
      }

      // Root class doc
      if (method === 'get') {
        return { allowed: isClassOwner(userId, currentDoc) };
      }
      if (method === 'list') {
        if (!isAuthenticated || auth?.token?.role !== 'student' || auth?.token?.tutorId !== userId) {
          return { allowed: false, reason: 'Unauthorized list' };
        }
        // Firestore rules check: query MUST filter by studentId == auth.token.studentId
        const hasMatchingStudentFilter = queryFilters?.some(
          f => f.field === 'studentId' && f.op === '==' && f.value === auth?.token?.studentId
        );
        return {
          allowed: !!hasMatchingStudentFilter,
          reason: hasMatchingStudentFilter ? undefined : 'Missing where studentId clause'
        };
      }
      if (method === 'update') {
        if (!isClassOwner(userId, currentDoc)) return { allowed: false, reason: 'Not class owner' };
        if (!isSessionActive(userId, currentDoc.studentId)) return { allowed: false, reason: 'Session revoked' };

        const allowedKeys = ['studentSubmission', 'studentQuizSubmission', 'homeworkDownloaded', 'homeworkDownloadedAt'];
        const keys = Object.keys(updateData || {});
        const isAllowlisted = keys.every(k => allowedKeys.includes(k));
        if (!isAllowlisted) return { allowed: false, reason: 'Updating fields outside allowed keys' };

        // Immutable fields guard
        if (updateData.isPaid !== undefined && updateData.isPaid !== currentDoc.isPaid) return { allowed: false, reason: 'Cannot change isPaid' };
        if (updateData.teacherFeedback !== undefined && JSON.stringify(updateData.teacherFeedback) !== JSON.stringify(currentDoc.teacherFeedback)) {
          return { allowed: false, reason: 'Cannot modify teacherFeedback' };
        }

        // Revision integrity guard
        if (updateData.studentSubmission) {
          const rev = updateData.studentSubmission.revision;
          if (typeof rev !== 'number' || rev < 0) return { allowed: false, reason: 'Invalid revision' };
          const curRev = currentDoc?.studentSubmission?.revision || 0;
          if (rev < curRev) return { allowed: false, reason: 'Revision cannot decrease' };
        }

        // Quiz score tamper guard
        if (updateData.studentQuizSubmission) {
          if (currentDoc?.studentQuizSubmission && !currentDoc.studentQuizSubmission.isDraft) {
            if (updateData.studentQuizSubmission.score !== currentDoc.studentQuizSubmission.score) {
              return { allowed: false, reason: 'Cannot tamper with existing score' };
            }
          }
        }

        return { allowed: true };
      }
      return { allowed: false, reason: 'Student cannot create/delete classes' };
    }
  }

    // Subpath: notifications/{notifId} (Tutor notifications)
    if (subpath.startsWith('notifications/')) {
      if (method === 'create') {
        const isAuthStudent =
          isAuthenticated &&
          auth?.token?.role === 'student' &&
          auth?.token?.tutorId === userId &&
          updateData?.studentId === auth?.token?.studentId;
        const allowedTypes = ['homework_submit', 'homework_draft', 'booking_created', 'booking_cancelled'];
        const isValidType = allowedTypes.includes(updateData?.type);
        return { allowed: isAuthStudent && isValidType, reason: 'Invalid tutor notification creation' };
      }
      return { allowed: false, reason: 'Only tutor can read/update/delete notifications' };
    }

    // Subpath: settings
    if (subpath.startsWith('settings/')) {
      if (method === 'get') {
        const isAuthStudent = isAuthenticated && auth?.token?.role === 'student' && auth?.token?.tutorId === userId;
        return { allowed: isAuthStudent };
      }
      return { allowed: false, reason: 'Settings are read-only' };
    }

    // Finance collections: groups, transactions, financeHistory, salarySlips, goals
    const restrictedCollections = ['groups', 'transactions', 'financeHistory', 'salarySlips', 'goals'];
    if (restrictedCollections.some(c => subpath.startsWith(`${c}/`))) {
      return { allowed: false, reason: 'Restricted tutor internal collection' };
    }

    return { allowed: false, reason: 'Default deny' };
  }
}
