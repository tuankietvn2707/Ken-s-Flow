import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, X, Users, Search, ChevronDown, RotateCcw } from 'lucide-react';
import { Button } from '../../ui/Button';
import { Student, StudentGroup, formatVND } from '../../../types';
import { soundEffects } from '../../../utils/soundEffects';
import { ClassFormData, getStudentColor } from '../classTrackerUtils';

interface ClassStudentPickerFieldProps {
  isModalOpen: boolean;
  formData: ClassFormData;
  setFormData: React.Dispatch<React.SetStateAction<ClassFormData>>;
  students: Student[];
  groups: StudentGroup[];
}

export const ClassStudentPickerField: React.FC<ClassStudentPickerFieldProps> = ({
  isModalOpen,
  formData,
  setFormData,
  students,
  groups,
}) => {
  const [isStudentPickerOpen, setIsStudentPickerOpen] = useState(false);
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [studentCategoryFilter, setStudentCategoryFilter] = useState<
    'all' | 'group' | 'individual' | 'client'
  >('all');
  const studentPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isModalOpen) {
      setIsStudentPickerOpen(false);
      setStudentSearchQuery('');
      setStudentCategoryFilter('all');
    }
  }, [isModalOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (studentPickerRef.current && !studentPickerRef.current.contains(e.target as Node)) {
        setIsStudentPickerOpen(false);
      }
    };
    if (isStudentPickerOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isStudentPickerOpen]);

  const groupedStudentIds = new Set((groups || []).flatMap((g) => g.studentIds || []));
  const indStudents = students.filter(
    (s) => s.status !== 'inactive' && !groupedStudentIds.has(s.id) && s.role !== 'client'
  );
  const clientStuds = students.filter((s) => s.status !== 'inactive' && s.role === 'client');

  const q = studentSearchQuery.toLowerCase().trim();
  const showGroups = studentCategoryFilter === 'all' || studentCategoryFilter === 'group';
  const filteredGroups = (groups || []).filter((g) => {
    if (!showGroups) return false;
    if (!q) return true;
    return g.name.toLowerCase().includes(q);
  });

  const showIndividual =
    studentCategoryFilter === 'all' || studentCategoryFilter === 'individual';
  const filteredIndividual = indStudents.filter((s) => {
    if (!showIndividual) return false;
    if (!q) return true;
    return s.name.toLowerCase().includes(q);
  });

  const showClients = studentCategoryFilter === 'all' || studentCategoryFilter === 'client';
  const filteredClients = clientStuds.filter((s) => {
    if (!showClients) return false;
    if (!q) return true;
    return s.name.toLowerCase().includes(q);
  });

  const hasAny =
    filteredGroups.length > 0 || filteredIndividual.length > 0 || filteredClients.length > 0;

  return (
    <div className="sm:col-span-2 space-y-1.5" ref={studentPickerRef}>
      <div className="flex items-center justify-between">
        <label className="block text-sm font-bold text-sky-950 tracking-wide flex items-center gap-1.5">
          <Users className="w-4 h-4 text-sky-600" />
          Học viên / Lớp nhóm / Khách hàng <span className="text-rose-500">*</span>
        </label>
        {formData.studentId && (
          <button
            type="button"
            onClick={() => setIsStudentPickerOpen(!isStudentPickerOpen)}
            className="text-xs font-bold text-sky-600 hover:text-sky-800 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Đổi đối tượng khác
          </button>
        )}
      </div>

      <input type="hidden" name="studentId" value={formData.studentId} />

      {formData.studentId ? (
        (() => {
          if (formData.studentId.startsWith('group_')) {
            const gId = formData.studentId.replace('group_', '');
            const selectedGroup = (groups || []).find((g) => g.id === gId);
            const memberStudents = (selectedGroup?.studentIds || [])
              .map((id) => students.find((s) => s.id === id))
              .filter(Boolean) as Student[];
            const totalGroupFee = memberStudents.reduce((sum, s) => sum + (s.fee || 0), 0);
            return (
              <div className="p-4 bg-gradient-to-r from-amber-50/90 via-orange-50/80 to-amber-50/90 border-2 border-amber-200/90 rounded-[22px] shadow-xs transition-all relative overflow-hidden group">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-sm shadow-amber-300 shrink-0">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 uppercase tracking-wider">
                          LỚP NHÓM
                        </span>
                        <h4 className="text-base font-extrabold text-slate-900">
                          {selectedGroup?.name || 'Lớp nhóm'}
                        </h4>
                      </div>
                      <p className="text-xs font-medium text-slate-500 mt-0.5">
                        {memberStudents.length} học viên trong nhóm
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 pt-2 sm:pt-0 border-amber-100">
                    <div className="text-left sm:text-right">
                      <span className="text-[10px] font-bold text-amber-700/80 uppercase tracking-wider block">
                        Tổng học phí nhóm
                      </span>
                      <span className="text-base font-black text-amber-900 font-mono">
                        {formatVND(totalGroupFee)}/buổi
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsStudentPickerOpen(!isStudentPickerOpen)}
                      className="rounded-xl border-amber-300 text-amber-800 hover:bg-amber-100/60 font-bold text-xs h-9"
                    >
                      Thay đổi
                    </Button>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-amber-200/70 flex flex-wrap gap-1.5 items-center">
                  <span className="text-[11px] font-bold text-amber-900/70">Thành viên:</span>
                  {memberStudents.map((m) => (
                    <span
                      key={m.id}
                      className="text-xs font-bold px-2.5 py-1 rounded-xl bg-white text-slate-700 border border-amber-200 shadow-2xs flex items-center gap-1.5"
                    >
                      <span>{m.name}</span>
                      <span className="font-mono text-emerald-600 font-extrabold text-[11px]">
                        ({formatVND(m.fee)})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            );
          }

          const student = students.find((s) => s.id === formData.studentId);
          const isClient = student?.role === 'client';
          return (
            <div className="p-3.5 sm:p-4 bg-gradient-to-r from-sky-50/80 via-white to-sky-50/40 border-2 border-sky-200/90 rounded-[22px] shadow-xs transition-all flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm shadow-xs shrink-0 ${getStudentColor(
                    formData.studentId
                  )}`}
                >
                  {student?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-base font-extrabold text-slate-900 truncate">
                      {student?.name || 'Học viên'}
                    </h4>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        isClient ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'
                      }`}
                    >
                      {isClient ? '✍️ Khách giải đề' : '👤 Kèm 1-1'}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">
                    {isClient
                      ? 'Dịch vụ giải bài / hỗ trợ đề thi'
                      : `Học phí niêm yết: ${formatVND(student?.fee || 0)}/buổi`}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsStudentPickerOpen(!isStudentPickerOpen)}
                className="rounded-xl border-sky-200 text-sky-700 hover:bg-sky-50 font-bold text-xs h-9 shrink-0"
              >
                Thay đổi
              </Button>
            </div>
          );
        })()
      ) : (
        <button
          type="button"
          onClick={() => setIsStudentPickerOpen(true)}
          className="w-full text-left p-4 rounded-[22px] bg-sky-50/60 hover:bg-sky-50 border-2 border-dashed border-sky-300 hover:border-sky-400 transition-all flex items-center justify-between gap-3 cursor-pointer group shadow-2xs"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-500 text-white flex items-center justify-center font-bold shadow-sm shadow-sky-200 group-hover:scale-105 transition-transform">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-extrabold text-sky-950 block">
                Chọn Học viên hoặc Lớp học nhóm
              </span>
              <span className="text-xs font-medium text-slate-500">
                Bấm để tìm kiếm nhanh theo tên hoặc nhóm
              </span>
            </div>
          </div>
          <ChevronDown className="w-5 h-5 text-sky-600 group-hover:translate-y-0.5 transition-transform" />
        </button>
      )}

      <AnimatePresence>
        {isStudentPickerOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="mt-2 p-3 bg-white/95 backdrop-blur-xl border-2 border-sky-200 rounded-[24px] shadow-xl space-y-3 z-30 relative"
          >
            <div className="relative">
              <Search className="w-4 h-4 text-sky-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={studentSearchQuery}
                onChange={(e) => setStudentSearchQuery(e.target.value)}
                placeholder="Tìm nhanh học viên, lớp nhóm..."
                className="w-full pl-10 pr-9 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                autoFocus
              />
              {studentSearchQuery && (
                <button
                  type="button"
                  onClick={() => setStudentSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <button
                type="button"
                onClick={() => setStudentCategoryFilter('all')}
                className={`text-xs font-bold px-3 py-1 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                  studentCategoryFilter === 'all'
                    ? 'bg-sky-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Tất cả
              </button>
              {groups && groups.length > 0 && (
                <button
                  type="button"
                  onClick={() => setStudentCategoryFilter('group')}
                  className={`text-xs font-bold px-3 py-1 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                    studentCategoryFilter === 'group'
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                  }`}
                >
                  👥 Nhóm ({groups.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setStudentCategoryFilter('individual')}
                className={`text-xs font-bold px-3 py-1 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                  studentCategoryFilter === 'individual'
                    ? 'bg-sky-600 text-white shadow-2xs'
                    : 'bg-sky-50 text-sky-800 hover:bg-sky-100'
                }`}
              >
                👤 Kèm 1-1 ({indStudents.length})
              </button>
              {clientStuds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setStudentCategoryFilter('client')}
                  className={`text-xs font-bold px-3 py-1 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                    studentCategoryFilter === 'client'
                      ? 'bg-violet-600 text-white shadow-2xs'
                      : 'bg-violet-50 text-violet-800 hover:bg-violet-100'
                  }`}
                >
                  ✍️ Giải đề ({clientStuds.length})
                </button>
              )}
            </div>

            <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
              {!hasAny ? (
                <div className="py-8 text-center text-xs font-bold text-slate-400">
                  Không tìm thấy học viên hoặc nhóm phù hợp
                </div>
              ) : (
                <>
                  {filteredGroups.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-black text-amber-700/80 uppercase tracking-wider px-2 block pt-1">
                        👥 Lớp học nhóm
                      </span>
                      {filteredGroups.map((g) => {
                        const groupFee = (g.studentIds || []).reduce((sum, sId) => {
                          const s = students.find((x) => x.id === sId);
                          return sum + (s?.fee || 0);
                        }, 0);
                        const isSelected = formData.studentId === `group_${g.id}`;
                        return (
                          <button
                            key={`group_${g.id}`}
                            type="button"
                            onClick={() => {
                              setFormData({
                                ...formData,
                                studentId: `group_${g.id}`,
                                topic: formData.topic || `Lớp ${g.name}`,
                                type: 'class',
                              });
                              setIsStudentPickerOpen(false);
                              soundEffects.playClick();
                            }}
                            className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                              isSelected
                                ? 'bg-amber-100/90 border-amber-400 font-extrabold'
                                : 'bg-amber-50/50 hover:bg-amber-50 border-amber-200/60'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center text-xs shrink-0 font-bold">
                                👥
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-slate-800 truncate">
                                  {g.name}
                                </p>
                                <p className="text-[11px] text-amber-700 font-medium">
                                  {g.studentIds.length} học viên
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-mono font-black text-amber-900 bg-white/90 px-2 py-0.5 rounded-md border border-amber-200 shrink-0">
                              {formatVND(groupFee)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {filteredIndividual.length > 0 && (
                    <div className="space-y-1 pt-1.5">
                      <span className="text-[10px] font-black text-sky-700/80 uppercase tracking-wider px-2 block">
                        👤 Học viên kèm 1-1
                      </span>
                      {filteredIndividual.map((s) => {
                        const isSelected = formData.studentId === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setFormData({
                                ...formData,
                                studentId: s.id,
                                type: 'class',
                              });
                              setIsStudentPickerOpen(false);
                              soundEffects.playClick();
                            }}
                            className={`w-full text-left p-2 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                              isSelected
                                ? 'bg-sky-100/80 border-sky-400 font-extrabold'
                                : 'bg-white hover:bg-sky-50/50 border-slate-100 hover:border-sky-200'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${getStudentColor(
                                  s.id
                                )}`}
                              >
                                {s.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-800 truncate">{s.name}</p>
                                <p className="text-[10.5px] text-slate-400 font-medium">
                                  Dạy kèm 1-1
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-mono font-bold text-emerald-600 shrink-0">
                              {formatVND(s.fee)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {filteredClients.length > 0 && (
                    <div className="space-y-1 pt-1.5">
                      <span className="text-[10px] font-black text-purple-700/80 uppercase tracking-wider px-2 block">
                        ✍️ Khách giải đề
                      </span>
                      {filteredClients.map((s) => {
                        const isSelected = formData.studentId === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setFormData({
                                ...formData,
                                studentId: s.id,
                                type: 'exam_solve',
                              });
                              setIsStudentPickerOpen(false);
                              soundEffects.playClick();
                            }}
                            className={`w-full text-left p-2 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                              isSelected
                                ? 'bg-purple-100/80 border-purple-400 font-extrabold'
                                : 'bg-white hover:bg-purple-50/50 border-slate-100 hover:border-purple-200'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${getStudentColor(
                                  s.id
                                )}`}
                              >
                                {s.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-800 truncate">{s.name}</p>
                                <p className="text-[10.5px] text-purple-600 font-medium">
                                  Khách giải bài
                                </p>
                              </div>
                            </div>
                            <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-100 shrink-0">
                              Giải đề
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
