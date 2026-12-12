import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Archive, Calendar, Edit2, Trash2, X } from 'lucide-react';
import { QueryDocumentSnapshot } from 'firebase/firestore';
import { ClassSession, Student, formatVND } from '../../types';
import { auth } from '../../firebase';
import {
  fetchArchivedClassesCount,
  fetchArchivedClassesPage,
} from '../../services/tutorDetailService';
import {
  getArchiveCutoffDateStr,
  mergeAndSortClasses,
  RequestSequenceGuard,
} from '../../utils/tutorQueryHelpers';
import { calculateSessionFee } from '../../utils/financialCalculations';

interface ClassArchiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  archivedClasses: ClassSession[];
  students: Student[];
  isArchiveLoaded: boolean;
  setIsArchiveLoaded: (loaded: boolean) => void;
  onEditClass: (cls: ClassSession) => void;
  onDeleteClass: (id: string) => void;
}

const ARCHIVE_PAGE_SIZE = 15;

export const ClassArchiveModal: React.FC<ClassArchiveModalProps> = ({
  isOpen,
  onClose,
  archivedClasses,
  students,
  isArchiveLoaded,
  setIsArchiveLoaded,
  onEditClass,
  onDeleteClass,
}) => {
  const requestGuardRef = useRef(new RequestSequenceGuard());
  const [archiveCount, setArchiveCount] = useState<number>(archivedClasses.length);
  const [pagedArchive, setPagedArchive] = useState<ClassSession[]>([]);
  const [archiveCursor, setArchiveCursor] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMoreArchive, setHasMoreArchive] = useState(false);
  const [isLoadingArchive, setIsLoadingArchive] = useState(false);
  const [isLoadingMoreArchive, setIsLoadingMoreArchive] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      requestGuardRef.current.invalidate();
      return;
    }
    const uid = auth.currentUser?.uid;
    if (!uid) {
      setArchiveCount(archivedClasses.length);
      return;
    }
    const seq = requestGuardRef.current.next();
    fetchArchivedClassesCount(uid, getArchiveCutoffDateStr(3))
      .then((count) => {
        if (requestGuardRef.current.isCurrent(seq)) {
          setArchiveCount(Math.max(count, archivedClasses.length));
        }
      })
      .catch(() => {
        if (requestGuardRef.current.isCurrent(seq)) {
          setArchiveCount(archivedClasses.length);
        }
      });

    return () => {
      requestGuardRef.current.invalidate();
    };
  }, [isOpen, archivedClasses.length]);

  const loadFirstArchivePage = useCallback(async () => {
    setIsArchiveLoaded(true);
    const uid = auth.currentUser?.uid;
    if (!uid) {
      setPagedArchive(archivedClasses);
      setHasMoreArchive(false);
      return;
    }

    const seq = requestGuardRef.current.next();
    setIsLoadingArchive(true);
    setArchiveError(null);
    try {
      const page = await fetchArchivedClassesPage(uid, getArchiveCutoffDateStr(3), ARCHIVE_PAGE_SIZE, null);
      if (!requestGuardRef.current.isCurrent(seq)) return;
      setPagedArchive(page.items.length > 0 ? page.items : archivedClasses);
      setArchiveCursor(page.cursor);
      setHasMoreArchive(page.hasMore);
    } catch (err) {
      if (!requestGuardRef.current.isCurrent(seq)) return;
      setArchiveError(err instanceof Error ? err.message : 'Không thể tải danh sách lưu trữ.');
    } finally {
      if (requestGuardRef.current.isCurrent(seq)) {
        setIsLoadingArchive(false);
      }
    }
  }, [archivedClasses, setIsArchiveLoaded]);

  const loadMoreArchive = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (!uid || !archiveCursor || isLoadingMoreArchive) return;
    const seq = requestGuardRef.current.next();
    setIsLoadingMoreArchive(true);
    setArchiveError(null);
    try {
      const page = await fetchArchivedClassesPage(
        uid,
        getArchiveCutoffDateStr(3),
        ARCHIVE_PAGE_SIZE,
        archiveCursor
      );
      if (!requestGuardRef.current.isCurrent(seq)) return;
      setPagedArchive((prev) => mergeAndSortClasses(prev, page.items));
      setArchiveCursor(page.cursor);
      setHasMoreArchive(page.hasMore);
    } catch (err) {
      if (!requestGuardRef.current.isCurrent(seq)) return;
      setArchiveError(err instanceof Error ? err.message : 'Không thể tải thêm lưu trữ.');
    } finally {
      if (requestGuardRef.current.isCurrent(seq)) {
        setIsLoadingMoreArchive(false);
      }
    }
  }, [archiveCursor, isLoadingMoreArchive]);

  if (typeof document === 'undefined') return null;

  const handleClose = () => {
    requestGuardRef.current.invalidate();
    onClose();
    setIsArchiveLoaded(false);
    setPagedArchive([]);
    setArchiveCursor(null);
    setHasMoreArchive(false);
    setArchiveError(null);
  };

  const displayedArchive = pagedArchive.length > 0 ? pagedArchive : archivedClasses;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="archive-modal-wrapper"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={handleClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="relative bg-white rounded-3xl shadow-2xl p-6 w-full max-w-4xl border border-slate-100 flex flex-col max-h-[85vh]"
          >
            <div className="flex justify-between items-center mb-5 shrink-0">
              <h3 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
                <Archive className="w-6 h-6 text-indigo-500" />
                Lưu trữ các lớp cũ (Archive)
              </h3>
              <button
                onClick={handleClose}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer border-none bg-transparent"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto bg-slate-50/50 rounded-xl p-4 border border-slate-100">
              {!isArchiveLoaded ? (
                <div className="flex flex-col items-center justify-center h-full py-12">
                  <Archive className="w-16 h-16 text-slate-300 mb-4" />
                  <p className="text-slate-500 mb-6 font-medium text-center max-w-sm">
                    Bạn đang có <strong className="text-indigo-600">{archiveCount}</strong>{' '}
                    lớp & dịch vụ đã được đưa vào lưu trữ (hơn 3 tháng).
                    <br />
                    <br />
                    Lưu trữ giúp giảm thiểu độ lag. Các số liệu tổng vẫn được tính đầy đủ.
                  </p>
                  <button
                    onClick={() => void loadFirstArchivePage()}
                    className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 transition-all active:scale-95 cursor-pointer border-none"
                  >
                    Tải danh sách lưu trữ
                  </button>
                </div>
              ) : isLoadingArchive && displayedArchive.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-500 gap-2">
                  <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-sm font-semibold">Đang tải danh sách lưu trữ...</p>
                </div>
              ) : archiveError && displayedArchive.length === 0 ? (
                <div className="text-center py-10 space-y-3">
                  <p className="text-rose-600 font-semibold text-sm">{archiveError}</p>
                  <button
                    onClick={() => void loadFirstArchivePage()}
                    className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold cursor-pointer border-none"
                  >
                    Thử lại
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {displayedArchive.length === 0 ? (
                    <div className="text-center py-10 text-slate-500">
                      Không có lớp nào trong lưu trữ.
                    </div>
                  ) : (
                    <>
                      {[...displayedArchive]
                        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                        .map((cls) => {
                        const student = students.find((s) => s.id === cls.studentId);
                        return (
                          <div
                            key={cls.id}
                            className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center gap-4 hover:shadow-md transition-shadow"
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-bold text-slate-800">
                                  {student?.name || 'Unknown'}
                                </span>
                                <span
                                  className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                                    cls.type === 'exam_solve'
                                      ? 'bg-amber-100 text-amber-700'
                                      : 'bg-emerald-100 text-emerald-700'
                                  }`}
                                >
                                  {cls.type === 'exam_solve' ? 'Giải đề' : 'Buổi học'}
                                </span>
                                <span className="text-xs text-slate-500 flex items-center gap-1">
                                  <Calendar className="w-3 h-3" /> {cls.date}
                                </span>
                              </div>
                              <p className="text-sm text-slate-600 font-medium">{cls.topic}</p>
                            </div>
                            <div className="flex items-center gap-4 shrink-0">
                              <div className="text-right">
                                <p className="text-sm font-bold text-slate-700">
                                  {student
                                    ? formatVND(calculateSessionFee(cls, student))
                                    : cls.type === 'exam_solve'
                                      ? formatVND((cls.examPrice || 0) * cls.duration)
                                      : '0'}
                                </p>
                                <p
                                  className={`text-xs font-bold ${
                                    cls.isPaid ? 'text-emerald-600' : 'text-rose-500'
                                  }`}
                                >
                                  {cls.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}
                                </p>
                              </div>
                              <button
                                onClick={() => {
                                  handleClose();
                                  onEditClass(cls);
                                }}
                                className="p-2 bg-sky-50 text-sky-600 hover:bg-sky-100 rounded-lg transition-colors cursor-pointer"
                                title="Chỉnh sửa"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  handleClose();
                                  onDeleteClass(cls.id);
                                }}
                                className="p-2 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                                title="Xoá"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      {hasMoreArchive && (
                        <div className="pt-2 flex justify-center">
                          <button
                            type="button"
                            disabled={isLoadingMoreArchive}
                            onClick={() => void loadMoreArchive()}
                            className="px-5 py-2.5 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold cursor-pointer"
                          >
                            {isLoadingMoreArchive ? 'Đang tải thêm...' : 'Xem thêm buổi lưu trữ'}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
