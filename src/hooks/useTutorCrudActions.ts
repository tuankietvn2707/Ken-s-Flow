import {attemptKey,isTimed} from '../lib/assessment';
import React, { useCallback } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  runTransaction,
} from 'firebase/firestore';
import { isQuizMarker, stageFile, stageQuiz } from '../lib/homeworkStorage';
import {
  clearTutorDetailMemoryCaches,
  invalidateChartHistoryCache,
  invalidateStudentDetailCache,
  primeStudentDetailCache,
} from '../services/tutorDetailService';
import { toast } from 'sonner';
import { db } from '../firebase';
import { ensureLearningAccess } from '../utils/learningAccess';
import { FAST_CACHE_KEYS, writeFastCache, deepClean } from '../utils/appCache';
import {
  createStudentNotification,
} from '../utils/classFirestoreHelpers';
import { sanitizeClassesForCache } from '../utils/appDataLoader';
import { triggerSuccessToast } from '../components/ui/WaterDropletToast';
import {
  Student,
  StudentGroup,
  ClassSession,
  FinanceHistoryRecord,
  SalarySlip,
  formatVND,
} from '../types';

interface UseTutorCrudActionsParams {
  user: User | null;
  students: Student[];
  classes: ClassSession[];
  notifications: any[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  setClasses: React.Dispatch<React.SetStateAction<ClassSession[]>>;
  setGroups: React.Dispatch<React.SetStateAction<StudentGroup[]>>;
  setFinanceHistory: React.Dispatch<React.SetStateAction<FinanceHistoryRecord[]>>;
  setSalarySlips: React.Dispatch<React.SetStateAction<SalarySlip[]>>;
  setIsProcessing: React.Dispatch<React.SetStateAction<boolean>>;
}

export function useTutorCrudActions({
  user,
  students,
  classes,
  notifications,
  setStudents,
  setClasses,
  setGroups,
  setFinanceHistory,
  setSalarySlips,
  setIsProcessing,
}: UseTutorCrudActionsParams) {
  const showLoading = useCallback(() => setIsProcessing(true), [setIsProcessing]);
  const hideLoading = useCallback(() => setIsProcessing(false), [setIsProcessing]);

  const sendImmediateExpenseReminder = useCallback(async () => {
    if (!user) return;
    try {
      await setDoc(
        doc(db, `users/${user.uid}/notifications`, `expense_remind_immediate_${Date.now()}`),
        {
          type: 'expense_reminder',
          studentName: 'Hệ thống',
          message: 'Đã đến giờ cập nhật chi tiêu của bạn! Nhấn vào đây để mở trang Quản lý chi tiêu.',
          timestamp: new Date().toISOString(),
          read: false,
          route: 'personal_finance',
        }
      );
    } catch (err) {
      console.error('Error sending immediate expense reminder:', err);
    }
  }, [user]);

  const markClassesAsPaid = useCallback(
    async (
      studentId: string,
      classIds: string[] | undefined,
      studentName: string,
      amount: number,
      unpaidSessions: number
    ) => {
      if (!user) return;
      let targetClassIds = classIds || [];
      if (targetClassIds.length === 0) {
        targetClassIds = classes
          .filter((c) => c.studentId === studentId && !c.isPaid)
          .map((c) => c.id);
      }
      if (targetClassIds.length === 0) return;

      const batchId = Date.now();
      try {
        const batch = writeBatch(db);
        targetClassIds.forEach((id) => {
          batch.update(doc(db, `users/${user.uid}/classes`, id), {
            isPaid: true,
            paymentBatchId: batchId,
          });
        });

        const newHistoryRecord: FinanceHistoryRecord = {
          id: batchId.toString(),
          timestamp: new Date().toISOString(),
          studentId,
          studentName,
          amount,
          unpaidSessions,
          classIds: targetClassIds,
        };
        batch.set(doc(db, `users/${user.uid}/financeHistory`, newHistoryRecord.id), newHistoryRecord);
        await batch.commit();

        invalidateStudentDetailCache(user.uid, studentId);
        setClasses((prev) =>
          prev.map((c) =>
            targetClassIds.includes(c.id) ? { ...c, isPaid: true, paymentBatchId: batchId } : c
          )
        );
        setFinanceHistory((prev) =>
          [newHistoryRecord, ...prev].sort(
            (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          )
        );
        triggerSuccessToast(`Đã xác nhận thu học phí thành công cho ${studentName}!`, {
          title: 'Thanh toán hoàn tất',
          subText: `${studentName} • ${unpaidSessions} buổi học`,
        });
      } catch (error) {
        console.error('Error marking classes as paid:', error);
        toast.error('An error occurred while confirming payment');
      }
    },
    [user, classes, setClasses, setFinanceHistory]
  );

  const confirmNotificationPayment = useCallback(
    async (notification: any) => {
      if (!user) return;
      try {
        setIsProcessing(true);
        await markClassesAsPaid(
          notification.studentId,
          notification.classIds,
          notification.studentName,
          notification.amount,
          notification.classesCount
        );
        await setDoc(
          doc(db, `users/${user.uid}/notifications`, notification.id),
          { status: 'approved' },
          { merge: true }
        );
        await createStudentNotification(
          user.uid,
          notification.studentId,
          'Học phí đã được xác nhận ✅',
          `TutorFlow đã xác nhận bạn đóng thành công học phí ${new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
          }).format(notification.amount)} cho ${notification.classesCount} buổi học.`,
          'payment'
        );
        toast.success('Đã xác nhận đóng học phí thành công!');
      } catch (error) {
        console.error('Error confirming notification payment:', error);
        toast.error('Có lỗi xảy ra khi xác nhận thanh toán');
      } finally {
        setIsProcessing(false);
      }
    },
    [user, markClassesAsPaid, setIsProcessing]
  );

  const deleteNotification = useCallback(
    async (notification: any) => {
      if (!user) return;
      try {
        await setDoc(
          doc(db, `users/${user.uid}/notifications`, notification.id),
          { status: 'rejected' },
          { merge: true }
        );
        await createStudentNotification(
          user.uid,
          notification.studentId,
          'Yêu cầu học phí bị từ chối ❌',
          `TutorFlow từ chối xác nhận thanh toán số tiền ${new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
          }).format(notification.amount)}. Vui lòng kiểm tra lại nội dung chuyển khoản hoặc liên hệ TutorFlow.`,
          'payment'
        );
        toast.success('Đã từ chối/hủy yêu cầu thanh toán');
      } catch (error) {
        console.error('Error rejecting notification:', error);
        toast.error('Có lỗi xảy ra khi hủy yêu cầu');
      }
    },
    [user]
  );

  const markNotificationAsRead = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        await setDoc(doc(db, `users/${user.uid}/notifications`, id), { read: true }, { merge: true });
      } catch (e) {
        console.error('Error marking notification read:', e);
      }
    },
    [user]
  );

  const markAllNotificationsAsRead = useCallback(async () => {
    if (!user) return;
    try {
      const batch = writeBatch(db);
      notifications.forEach((n) => {
        if (!n.read) batch.update(doc(db, `users/${user.uid}/notifications`, n.id), { read: true });
      });
      await batch.commit();
      toast.success('Đã đánh dấu tất cả là đã đọc!');
    } catch (e) {
      console.error('Error marking all read:', e);
    }
  }, [user, notifications]);

  const deleteNotificationDoc = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        await deleteDoc(doc(db, `users/${user.uid}/notifications`, id));
        toast.success('Đã xóa thông báo khỏi danh sách');
      } catch (e) {
        console.error('Error deleting notification doc:', e);
        toast.error('Có lỗi xảy ra khi xóa thông báo');
      }
    },
    [user]
  );

  const addStudent = useCallback(
    async (student: Student) => {
      if (!user) return;
      try {
        await setDoc(doc(db, `users/${user.uid}/students`, student.id), deepClean(student));
        primeStudentDetailCache(user.uid, student);
        void ensureLearningAccess(student).catch(() => undefined);
        setStudents((prev) => {
          const next = [...prev, student];
          writeFastCache(FAST_CACHE_KEYS.students(user.uid), next);
          return next;
        });
        toast.success('Student added successfully');
      } catch (error) {
        console.error('Error adding student:', error);
        toast.error('Không thể thêm học viên.');
        throw error;
      }
    },
    [user, setStudents]
  );

  const updateStudent = useCallback(
    async (student: Student, quiet = false, reportFailure = false) => {
      if (!user) return;
      try {
        const prevStudent = students.find((s) => s.id === student.id);
        const oldFee = Number(prevStudent?.fee || 0);
        const newFee = Number(student.fee || 0);
        const feeChanged = Boolean(
          prevStudent && prevStudent.role !== 'client' && oldFee > 0 && oldFee !== newFee
        );

        let frozenCount = 0;
        const frozenIds = new Set<string>();

        if (feeChanged) {
          // Freeze the previous unit fee onto all existing legacy sessions of this student
          // before overwriting student.fee so past paid & unpaid sessions retain their original rate.
          const studentClassesSnap = await getDocs(
            query(collection(db, `users/${user.uid}/classes`), where('studentId', '==', student.id))
          );
          const docsToFreeze = studentClassesSnap.docs.filter((d) => {
            const data = d.data() as ClassSession;
            return (
              !data.isSupplementary &&
              data.type !== 'exam_solve' &&
              (data.unitFee === undefined || data.unitFee === null)
            );
          });

          const BATCH_LIMIT = 450;
          for (let i = 0; i < docsToFreeze.length; i += BATCH_LIMIT) {
            const chunk = docsToFreeze.slice(i, i + BATCH_LIMIT);
            const batch = writeBatch(db);
            chunk.forEach((docSnap) => {
              batch.update(docSnap.ref, { unitFee: oldFee });
              frozenIds.add(docSnap.id);
            });
            await batch.commit();
          }
          frozenCount = docsToFreeze.length;

          if (frozenCount > 0) {
            setClasses((prev) => {
              const next = prev.map((c) => {
                const shouldFreeze =
                  frozenIds.has(c.id) ||
                  (c.studentId === student.id &&
                    !c.isSupplementary &&
                    c.type !== 'exam_solve' &&
                    (c.unitFee === undefined || c.unitFee === null));
                return shouldFreeze ? { ...c, unitFee: oldFee } : c;
              });
              writeFastCache(FAST_CACHE_KEYS.classes(user.uid), sanitizeClassesForCache(next));
              return next;
            });
            invalidateChartHistoryCache(user.uid);
          }
        }

        // The edit form contains profile fields only. Preserve learning progress and other portal data.
        const savedStudent = {...prevStudent, ...student};
        await updateDoc(doc(db, 'users', user.uid, 'students', student.id), deepClean(student));
        primeStudentDetailCache(user.uid, savedStudent);
        void ensureLearningAccess(savedStudent).catch(() => undefined);
        setStudents((prev) => {
          const next = prev.map((s) => (s.id === student.id ? {...s, ...student} : s));
          writeFastCache(FAST_CACHE_KEYS.students(user.uid), next);
          return next;
        });

        if (!quiet) {
          if (feeChanged) {
            toast.success(
              frozenCount > 0
                ? `Đã cập nhật học phí mới ${formatVND(newFee)}/buổi. Đã giữ nguyên đơn giá cũ ${formatVND(oldFee)}/buổi cho ${frozenCount} buổi học trước đó.`
                : `Đã cập nhật học phí mới ${formatVND(newFee)}/buổi (chỉ áp dụng cho các buổi học mới).`
            );
          } else {
            toast.success('Student updated successfully');
          }
        }
      } catch (error) {
        console.error('Error updating student:', error);
        if (!quiet) toast.error('Không thể cập nhật học viên.');
        if (reportFailure) throw error;
      }
    },
    [user, students, setStudents, setClasses]
  );

  const deleteStudent = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        await deleteDoc(doc(db, `users/${user.uid}/students`, id));
        setStudents((prev) => {
          const next = prev.filter((s) => s.id !== id);
          writeFastCache(FAST_CACHE_KEYS.students(user.uid), next);
          return next;
        });
        toast.success('Student deleted');
      } catch (error) {
        console.error('Error deleting student:', error);
        toast.error('An error occurred while deleting student');
      }
    },
    [user, setStudents]
  );

  const addGroup = useCallback(
    async (group: StudentGroup) => {
      if (!user) {
        setGroups((prev) => {
          const next = [...prev, group];
          try {
            localStorage.setItem('tutorflow_groups', JSON.stringify(next));
          } catch {}
          return next;
        });
        return;
      }
      try {
        await setDoc(doc(db, `users/${user.uid}/groups`, group.id), deepClean(group));
        setGroups((prev) => {
          const next = [...prev, group];
          try {
            localStorage.setItem('tutorflow_groups', JSON.stringify(next));
          } catch {}
          return next;
        });
      } catch (error) {
        console.error('Error adding group:', error);
        toast.error('Có lỗi xảy ra khi thêm nhóm');
      }
    },
    [user, setGroups]
  );

  const updateGroup = useCallback(
    async (group: StudentGroup) => {
      if (!user) {
        setGroups((prev) => {
          const next = prev.map((g) => (g.id === group.id ? group : g));
          try {
            localStorage.setItem('tutorflow_groups', JSON.stringify(next));
          } catch {}
          return next;
        });
        return;
      }
      try {
        await setDoc(doc(db, `users/${user.uid}/groups`, group.id), deepClean(group));
        setGroups((prev) => {
          const next = prev.map((g) => (g.id === group.id ? group : g));
          try {
            localStorage.setItem('tutorflow_groups', JSON.stringify(next));
          } catch {}
          return next;
        });
      } catch (error) {
        console.error('Error updating group:', error);
        toast.error('Có lỗi xảy ra khi cập nhật nhóm');
      }
    },
    [user, setGroups]
  );

  const deleteGroup = useCallback(
    async (groupId: string) => {
      if (!user) {
        setGroups((prev) => {
          const next = prev.filter((g) => g.id !== groupId);
          try {
            localStorage.setItem('tutorflow_groups', JSON.stringify(next));
          } catch {}
          return next;
        });
        return;
      }
      try {
        await deleteDoc(doc(db, `users/${user.uid}/groups`, groupId));
        setGroups((prev) => {
          const next = prev.filter((g) => g.id !== groupId);
          try {
            localStorage.setItem('tutorflow_groups', JSON.stringify(next));
          } catch {}
          return next;
        });
      } catch (error) {
        console.error('Error deleting group:', error);
        toast.error('Có lỗi xảy ra khi xóa nhóm');
      }
    },
    [user, setGroups]
  );

  const addClass = useCallback(
    async (cls: ClassSession, onUploadProgress?: (progress: number) => void) => {
      if (!user) return;
      try {
        let clsToSave: ClassSession = cls;
        if (
          cls.type !== 'exam_solve' &&
          !cls.isSupplementary &&
          (cls.unitFee === undefined || cls.unitFee === null)
        ) {
          const targetStudent = students.find((s) => s.id === cls.studentId);
          if (targetStudent && targetStudent.role !== 'client') {
            clsToSave = { ...cls, unitFee: Number(targetStudent.fee) || 0 };
          }
        }

        const cleanCls = deepClean(clsToSave);
        if (cleanCls.homeworkFile?.data?.startsWith('data:')) {
          cleanCls.homeworkFile = await stageFile(db,user.uid,cls.id,'chunks',cleanCls.homeworkFile,onUploadProgress);
        }
        if (cleanCls.homeworkQuiz?.length) {
          cleanCls.homeworkQuiz = await stageQuiz(db,user.uid,cls.id,cleanCls.homeworkQuiz);
        }
        const ref = doc(db,'users',user.uid,'classes',cls.id);
        await runTransaction(db,async tx => {
          if ((await tx.get(ref)).exists()) throw new Error('Buổi học đã tồn tại.');
          tx.set(ref,cleanCls);
        });
        const memoryCls = {
          ...cleanCls,
          homeworkQuiz: clsToSave.homeworkQuiz,
          homeworkFile: cleanCls.homeworkFile,
        };
        setClasses((prev) => {
          const next = [memoryCls, ...prev];
          writeFastCache(FAST_CACHE_KEYS.classes(user.uid), sanitizeClassesForCache(next));
          return next;
        });
      } catch (error) {
        console.error('Error adding class:', error);
        toast.error('An error occurred while adding class');
        throw error;
      }
    },
    [user, students, setClasses]
  );

  const updateClass = useCallback(
    async (cls: ClassSession, onUploadProgress?: (progress: number) => void) => {
      if (!user) return;
      try {
        const prevCls = classes.find((c) => c.id === cls.id);
        const ref = doc(db,'users',user.uid,'classes',cls.id);
        const feedbackOnly = cls.teacherFeedback &&
          cls.teacherFeedback.feedbackAt !== prevCls?.teacherFeedback?.feedbackAt;
        const patch = deepClean(cls);
        delete patch.__detailsDeferred;
        // A summary is never a source for the contents of a quiz, file or answer.
        if (
          cls.assessment?.version &&
          cls.assessment.version === prevCls?.assessment?.version &&
          cls.assessment.retake === prevCls?.assessment?.retake
        )
          delete patch.assessment;
        if (
          (cls.assessment?.version && cls.assessment.version === prevCls?.assessment?.version) ||
          (feedbackOnly && cls.homeworkQuiz) ||
          isQuizMarker(cls.homeworkQuiz) ||
          cls.homeworkQuiz === prevCls?.homeworkQuiz
        ) {
          delete patch.homeworkQuiz;
        } else if (cls.homeworkQuiz?.length) {
          patch.homeworkQuiz = await stageQuiz(db, user.uid, cls.id, cls.homeworkQuiz);
        }
        if ((feedbackOnly && cls.homeworkFile) || cls.homeworkFile?.data === 'deferred' || cls.homeworkFile?.data === 'chunked' ||
            cls.homeworkFile === prevCls?.homeworkFile) {
          delete patch.homeworkFile;
        } else if (cls.homeworkFile?.data?.startsWith('data:')) {
          patch.homeworkFile = await stageFile(db,user.uid,cls.id,'chunks',cls.homeworkFile,onUploadProgress);
        }
        if (cls.teacherFeedback === prevCls?.teacherFeedback) delete patch.teacherFeedback;
        if (cls.isHomeworkArchived === prevCls?.isHomeworkArchived) delete patch.isHomeworkArchived;
        if (cls.isHomeworkActive === prevCls?.isHomeworkActive) delete patch.isHomeworkActive;
        const memoryCls = await runTransaction(db,async tx => {
          const snap = await tx.get(ref);
          if (!snap.exists()) throw new Error('Không tìm thấy buổi học.');
          const saved = snap.data() as ClassSession;
          const changes = {...patch};
          if (cls.assessment?.version && saved.assessment?.version === cls.assessment.version)
            delete changes.homeworkQuiz;
          if (
            changes.assessment &&
            changes.assessment.version !== saved.assessment?.version &&
            saved.studentQuizSubmission
          )
            throw new Error('Đã có bài làm. Hãy tạo đề mới.');
          if (
            changes.homeworkQuiz &&
            isTimed(cls) &&
            cls.homeworkQuiz?.some((q) => !(q as { serverVaultToken?: string }).serverVaultToken)
          )
            throw new Error('Hãy mở lại đề để cập nhật đáp án.');
          for (const key of ['studentSubmission','studentQuizSubmission'] as const) {
            const incoming = patch[key], stored = saved[key];
            if (incoming === null) continue;
            delete changes[key];
            if (!incoming || incoming.__isSummary || cls[key] === prevCls?.[key]) continue;
            if (!stored) {
              if (incoming.isForceSubmitted) changes[key] = {...incoming,revision:1};
              continue;
            }
            // Editing grades never replaces the pupil's submitted content or version references.
            const metadata = Object.fromEntries(['isDraft','score','essayGrades','isForceSubmitted','submittedAt']
              .filter(k => k in incoming).map(k => [k,incoming[k]]));
            if (!Object.entries(metadata).some(([k,v]) => JSON.stringify(stored[k]) !== JSON.stringify(v))) continue;
            if ((incoming.revision ?? 0) !== (stored.revision ?? 0) ||
                (!incoming.isForceSubmitted && incoming.submittedAt !== stored.submittedAt))
              throw new Error('Bài nộp đã thay đổi. Hãy mở lại bài trước khi chấm.');
            changes[key] = {...stored,...metadata,revision:(stored.revision ?? 0)+1};
            if (key === 'studentQuizSubmission' && incoming.isDraft && !stored.isDraft && isTimed(cls)) {
              changes[key].answers = { ...saved.studentQuizSubmission.answers };
              delete changes[key].answers[attemptKey];
            }
          }
          tx.update(ref,changes);
          return {...saved,...changes} as ClassSession;
        });
        clearTutorDetailMemoryCaches();
        setClasses((prev) => {
          const next = prev.map((c) => (c.id === cls.id ? memoryCls : c));
          writeFastCache(FAST_CACHE_KEYS.classes(user.uid), sanitizeClassesForCache(next));
          return next;
        });

        if (prevCls) {
          const hasNewHomework =
            (cls.homeworkFile || (cls.homeworkQuiz && cls.homeworkQuiz.length > 0)) &&
            !prevCls.homeworkFile &&
            (!prevCls.homeworkQuiz || prevCls.homeworkQuiz.length === 0);
          const hasNewFeedback =
            cls.teacherFeedback &&
            (!prevCls.teacherFeedback ||
              prevCls.teacherFeedback.feedbackAt !== cls.teacherFeedback.feedbackAt);

          if (hasNewHomework) {
            const isFile = !!cls.homeworkFile;
            const title = isFile ? 'Tệp đính kèm mới 📎' : 'Thông tin môn học vừa hoàn thành 📝';
            const message = isFile
              ? `Tuấn Kiệt vừa gởi tệp đính kèm với môn "${cls.topic || 'Không xác định'}"`
              : `Tuấn Kiệt vừa gởi thông tin môn học vừa hoàn thành "${cls.topic || 'Không xác định'}"`;
            await createStudentNotification(user.uid, cls.studentId, title, message, 'homework', cls.id);
          }

          if (hasNewFeedback) {
            await createStudentNotification(
              user.uid,
              cls.studentId,
              'Môn học đã được phản hồi ⭐',
              `Môn học ngày ${new Date(cls.date).toLocaleDateString('vi-VN')} đã được phản hồi. Đánh giá: ${cls.teacherFeedback?.grade || 'Đã đánh giá'}. Nhận xét: ${cls.teacherFeedback?.comment || 'Không có'}`,
              'grade',
              cls.id
            );
          }
        }
      } catch (error) {
        console.error('Error updating class:', error);
        toast.error('An error occurred while updating class');
        throw error;
      }
    },
    [user, classes, setClasses]
  );

  const deleteClass = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        await deleteDoc(doc(db, `users/${user.uid}/classes`, id));
        setClasses((prev) => {
          const next = prev.filter((c) => c.id !== id);
          writeFastCache(FAST_CACHE_KEYS.classes(user.uid), next);
          return next;
        });
        triggerSuccessToast('Đã xóa buổi học thành công', { title: 'Xóa buổi học' });
      } catch (error) {
        console.error('Error deleting class:', error);
        toast.error('An error occurred while deleting class');
      }
    },
    [user, setClasses]
  );

  const deleteFinanceHistory = useCallback(
    async (batchIdStr: string) => {
      if (!user) return;
      showLoading();
      try {
        const batchId = Number(batchIdStr);
        const batchSnap = await getDocs(
          query(collection(db, `users/${user.uid}/classes`), where('paymentBatchId', '==', batchId))
        ).catch(() => null);
        const remoteIds = batchSnap ? batchSnap.docs.map((d) => d.id) : [];
        const localIds = classes.filter((c) => c.paymentBatchId === batchId).map((c) => c.id);
        const allIds = Array.from(new Set([...localIds, ...remoteIds]));

        const batch = writeBatch(db);
        allIds.forEach((clsId) => {
          batch.update(doc(db, `users/${user.uid}/classes`, clsId), {
            isPaid: false,
            paymentBatchId: deleteField(),
          });
        });
        batch.delete(doc(db, `users/${user.uid}/financeHistory`, batchIdStr));
        await batch.commit();

        clearTutorDetailMemoryCaches();
        setClasses((prev) =>
          prev.map((c) =>
            c.paymentBatchId === batchId ? { ...c, isPaid: false, paymentBatchId: undefined } : c
          )
        );
        setFinanceHistory((prev) => prev.filter((h) => h.id !== batchIdStr));
        triggerSuccessToast('Đã xóa bản ghi thanh toán và hoàn tác trạng thái buổi học!', {
          title: 'Hoàn tác thanh toán',
        });
      } catch (error) {
        console.error('Error deleting finance history:', error);
        toast.error('An error occurred while deleting transaction history');
      } finally {
        hideLoading();
      }
    },
    [user, classes, setClasses, setFinanceHistory, showLoading, hideLoading]
  );

  const undoLastPayment = useCallback(
    async (studentId: string) => {
      if (!user) return;
      showLoading();
      try {
        let studentPaidClasses = classes.filter(
          (c) => c.studentId === studentId && c.isPaid && c.paymentBatchId
        );
        if (studentPaidClasses.length === 0) {
          const allStudentSnap = await getDocs(
            query(collection(db, `users/${user.uid}/classes`), where('studentId', '==', studentId))
          );
          studentPaidClasses = allStudentSnap.docs
            .map((d) => ({ ...(d.data() as ClassSession), id: d.id }))
            .filter((c) => c.isPaid && c.paymentBatchId);
        }
        if (studentPaidClasses.length === 0) return;

        const latestBatchId = Math.max(...studentPaidClasses.map((c) => c.paymentBatchId!));
        const classesToUndo = studentPaidClasses.filter((c) => c.paymentBatchId === latestBatchId);

        const batch = writeBatch(db);
        classesToUndo.forEach((c) => {
          batch.update(doc(db, `users/${user.uid}/classes`, c.id), {
            isPaid: false,
            paymentBatchId: deleteField(),
          });
        });
        batch.delete(doc(db, `users/${user.uid}/financeHistory`, latestBatchId.toString()));
        await batch.commit();

        invalidateStudentDetailCache(user.uid, studentId);
        setClasses((prev) =>
          prev.map((c) =>
            c.paymentBatchId === latestBatchId
              ? { ...c, isPaid: false, paymentBatchId: undefined }
              : c
          )
        );
        setFinanceHistory((prev) => prev.filter((h) => h.id !== latestBatchId.toString()));
        triggerSuccessToast('Đã hoàn tác khoản thanh toán gần nhất thành công!', {
          title: 'Hoàn tác học phí',
        });
      } catch (error) {
        console.error('Error undoing payment:', error);
        toast.error('An error occurred while reversing payment');
      } finally {
        hideLoading();
      }
    },
    [user, classes, setClasses, setFinanceHistory, showLoading, hideLoading]
  );

  const addSalarySlip = useCallback(
    async (slip: SalarySlip) => {
      if (!user) return;
      try {
        await setDoc(doc(db, `users/${user.uid}/salarySlips`, slip.id), slip);
        setSalarySlips((prev) => [...prev, slip]);
        toast.success('Salary slip added successfully');
      } catch (error) {
        console.error('Error adding salary slip:', error);
        toast.error('An error occurred while adding salary slip');
      }
    },
    [user, setSalarySlips]
  );

  const updateSalarySlip = useCallback(
    async (slip: SalarySlip) => {
      if (!user) return;
      try {
        await setDoc(doc(db, `users/${user.uid}/salarySlips`, slip.id), slip);
        setSalarySlips((prev) => prev.map((s) => (s.id === slip.id ? slip : s)));
        toast.success('Salary slip updated successfully');
      } catch (error) {
        console.error('Error updating salary slip:', error);
        toast.error('An error occurred while updating salary slip');
      }
    },
    [user, setSalarySlips]
  );

  const deleteSalarySlip = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        await deleteDoc(doc(db, `users/${user.uid}/salarySlips`, id));
        setSalarySlips((prev) => prev.filter((s) => s.id !== id));
        toast.success('Salary slip deleted');
      } catch (error) {
        console.error('Error deleting salary slip:', error);
        toast.error('An error occurred while deleting salary slip');
      }
    },
    [user, setSalarySlips]
  );

  return {
    sendImmediateExpenseReminder,
    markClassesAsPaid,
    confirmNotificationPayment,
    deleteNotification,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotificationDoc,
    addStudent,
    updateStudent,
    deleteStudent,
    addGroup,
    updateGroup,
    deleteGroup,
    addClass,
    updateClass,
    deleteClass,
    deleteFinanceHistory,
    undoLastPayment,
    addSalarySlip,
    updateSalarySlip,
    deleteSalarySlip,
  };
}
