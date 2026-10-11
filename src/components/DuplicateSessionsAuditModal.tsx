import React from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { ClassSession, Student, DuplicateSessionCandidateGroup } from '../types';
import { AlertTriangle, BookOpen, CheckCircle, FileText, HelpCircle, Layers, MessageSquare, ShieldAlert } from 'lucide-react';

export type { DuplicateSessionCandidateGroup };

interface DuplicateSessionsAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  groups: DuplicateSessionCandidateGroup[];
  students: Student[];
}

export function DuplicateSessionsAuditModal({
  isOpen,
  onClose,
  groups,
  students
}: DuplicateSessionsAuditModalProps) {
  if (!isOpen) return null;

  const totalHiddenCount = groups.reduce((acc, g) => acc + g.hiddenSessions.length, 0);

  const getStudent = (studentId: string) => {
    return students.find(s => s.id === studentId);
  };

  const getSessionFee = (cls: ClassSession, student?: Student): number => {
    if (cls.type === 'exam_solve') {
      return (cls.examPrice || 0) * (cls.duration || 1);
    }
    return student?.fee || 0;
  };

  const formatCurrency = (val?: number) => {
    if (typeof val !== 'number') return '0 ₫';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="3xl"
      title={
        <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span className="font-bold text-base sm:text-lg">Kiểm tra các buổi học nghi ngờ trùng lặp</span>
        </div>
      }
      description="Các bản ghi dưới đây có cùng mã buổi nhóm (groupSessionId) và cùng học viên. Hệ thống giữ bản ghi đầu tiên trong tính toán học phí và bảo vệ an toàn các bản ghi còn lại trên Firestore mà không xóa."
    >
      <div className="space-y-6 pt-1 select-text">
        {/* Banner thông báo */}
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex items-start gap-3 leading-relaxed">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <div>
            <p className="font-semibold mb-1">
              Phát hiện {groups.length} nhóm ({totalHiddenCount} bản ghi phụ) nghi ngờ trùng lặp
            </p>
            <p className="text-xs opacity-90">
              Tất cả document này <strong>vẫn được bảo toàn nguyên vẹn 100% trên Cloud Firestore</strong>. Chức năng này chỉ hỗ trợ giáo viên đối chiếu dữ liệu (học phí, bài tập, bài nộp) và không thực hiện bất kỳ thao tác xóa nào.
            </p>
          </div>
        </div>

        {groups.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <CheckCircle className="w-12 h-12 mx-auto text-emerald-500 mb-2 opacity-80" />
            <p className="font-medium text-slate-600 dark:text-slate-300">Không có bản ghi trùng lặp nào</p>
            <p className="text-xs text-slate-400 mt-1">Dữ liệu các buổi học nhóm hoàn toàn nhất quán.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {groups.map((group, idx) => {
              const student = getStudent(group.studentId);
              const studentName = student?.name || 'Học viên';
              const allDocsInGroup = [group.activeSession, ...group.hiddenSessions];

              // Kiểm tra xem các document có học phí hoặc bài tập khác nhau không
              const prices = allDocsInGroup.map(d => getSessionFee(d, student));
              const hasPriceDiff = new Set(prices).size > 1;

              const hasHomeworkInAny = allDocsInGroup.some(d => !!d.homework || !!d.homeworkQuiz || !!d.homeworkFile);
              const hasSubmissionInAny = allDocsInGroup.some(d => !!d.studentSubmission || !!d.studentQuizSubmission);

              return (
                <div
                  key={group.sessionKey || idx}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 shadow-sm"
                >
                  {/* Header nhóm */}
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-800 dark:text-slate-100">
                          {studentName}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-mono">
                          Mã nhóm: {group.groupSessionId || 'N/A'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Ngày học: {group.activeSession.date} {group.activeSession.time ? `(${group.activeSession.time})` : ''} • Chủ đề: {group.activeSession.topic || 'Chung'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {hasPriceDiff && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md font-semibold bg-rose-50 text-rose-600 border border-rose-200">
                          Khác học phí
                        </span>
                      )}
                      {hasHomeworkInAny && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md font-semibold bg-sky-50 text-sky-600 border border-sky-200">
                          Có bài tập
                        </span>
                      )}
                      {hasSubmissionInAny && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md font-semibold bg-emerald-50 text-emerald-600 border border-emerald-200">
                          Có bài nộp
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Danh sách các document thuộc nhóm */}
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {allDocsInGroup.map((docItem, dIdx) => {
                      const isActive = docItem.id === group.activeSession.id;
                      const hasHw = !!docItem.homework || !!docItem.homeworkQuiz || !!docItem.homeworkFile;
                      const hasSub = !!docItem.studentSubmission || !!docItem.studentQuizSubmission;
                      const hasFeedback = !!docItem.teacherFeedback;
                      const docFee = getSessionFee(docItem, student);

                      return (
                        <div
                          key={docItem.id || dIdx}
                          className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            isActive
                              ? 'bg-emerald-50/40 dark:bg-emerald-950/20'
                              : 'bg-white dark:bg-slate-900'
                          }`}
                        >
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                isActive
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300'
                              }`}>
                                {isActive ? 'Đang dùng trong công nợ' : 'Bản ghi phụ (Được bảo toàn)'}
                              </span>

                              <span className="font-mono text-[11px] text-slate-400 truncate max-w-[220px]" title={docItem.id}>
                                ID: {docItem.id}
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300 text-xs pt-0.5">
                              <span>Học phí: <strong className="text-slate-800 dark:text-slate-100">{formatCurrency(docFee)}</strong></span>
                              <span>•</span>
                              <span>Thời lượng: {docItem.duration || 60}p</span>
                              <span>•</span>
                              <span>Trạng thái: {docItem.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}</span>
                            </div>

                            {docItem.topic && (
                              <p className="text-[11px] text-slate-500 italic truncate">
                                Nội dung: {docItem.topic}
                              </p>
                            )}
                          </div>

                          {/* Huy hiệu nội dung bài tập / nộp bài */}
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              title={hasHw ? 'Có bài tập' : 'Không có bài tập'}
                              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border ${
                                hasHw
                                  ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:border-sky-800 dark:text-sky-300'
                                  : 'bg-slate-50 text-slate-400 border-slate-200 dark:bg-slate-800 dark:border-slate-700 opacity-60'
                              }`}
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>{hasHw ? 'Bài tập' : 'Không'}</span>
                            </span>

                            <span
                              title={hasSub ? 'Học viên đã nộp bài' : 'Chưa nộp bài'}
                              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border ${
                                hasSub
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300'
                                  : 'bg-slate-50 text-slate-400 border-slate-200 dark:bg-slate-800 dark:border-slate-700 opacity-60'
                              }`}
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>{hasSub ? 'Bài nộp' : 'Chưa'}</span>
                            </span>

                            {hasFeedback && (
                              <span
                                title="Đã có nhận xét giáo viên"
                                className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:border-purple-800 dark:text-purple-300"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>Nhận xét</span>
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex justify-end pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </Modal>
  );
}
