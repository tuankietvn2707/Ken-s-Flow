import React, { useState } from 'react';
import { Student, StudentGroup, formatVND } from '../../types';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { Users, Plus, Edit2, Trash2, Check, Search, AlertCircle, Info, Sparkles, UserCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

interface GroupManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  groups: StudentGroup[];
  students: Student[];
  onAddGroup: (group: StudentGroup) => Promise<void> | void;
  onUpdateGroup: (group: StudentGroup) => Promise<void> | void;
  onDeleteGroup: (groupId: string) => Promise<void> | void;
  isNationalDayTheme?: boolean;
}

const PASTEL_COLORS = [
  { name: 'Sky Blue', value: 'bg-sky-50 text-sky-700 border-sky-200' },
  { name: 'Emerald', value: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { name: 'Purple', value: 'bg-purple-50 text-purple-700 border-purple-200' },
  { name: 'Amber', value: 'bg-amber-50 text-amber-700 border-amber-200' },
  { name: 'Rose', value: 'bg-rose-50 text-rose-700 border-rose-200' },
  { name: 'Indigo', value: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
];

export const GroupManagementModal: React.FC<GroupManagementModalProps> = ({
  isOpen,
  onClose,
  groups,
  students,
  onAddGroup,
  onUpdateGroup,
  onDeleteGroup,
  isNationalDayTheme = false,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupNotes, setGroupNotes] = useState('');
  const [groupColor, setGroupColor] = useState(PASTEL_COLORS[0].value);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [searchStudent, setSearchStudent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const activeStudents = students.filter(s => s.status !== 'inactive');

  const startCreate = () => {
    setIsEditing(true);
    setEditingGroupId(null);
    setGroupName('');
    setGroupNotes('');
    setGroupColor(PASTEL_COLORS[0].value);
    setSelectedStudentIds([]);
    setSearchStudent('');
  };

  const startEdit = (g: StudentGroup) => {
    setIsEditing(true);
    setEditingGroupId(g.id);
    setGroupName(g.name);
    setGroupNotes(g.notes || '');
    setGroupColor(g.color || PASTEL_COLORS[0].value);
    setSelectedStudentIds(g.studentIds || []);
    setSearchStudent('');
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setEditingGroupId(null);
  };

  const toggleStudentSelection = (studentId: string) => {
    setSelectedStudentIds(prev => {
      const set = new Set(prev);
      if (set.has(studentId)) {
        set.delete(studentId);
      } else {
        set.add(studentId);
      }
      return Array.from(set);
    });
  };

  // Tính tổng học phí 1 buổi của các thành viên đang được chọn
  const calculatedTotalFee = selectedStudentIds.reduce((sum, sId) => {
    const s = students.find(x => x.id === sId);
    return sum + (s?.fee || 0);
  }, 0);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) {
      toast.error('Vui lòng nhập tên nhóm học');
      return;
    }
    if (selectedStudentIds.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 học viên cho nhóm');
      return;
    }

    setIsSubmitting(true);
    try {
      const now = new Date().toISOString();
      const sanitizedStudentIds = Array.from(new Set(selectedStudentIds.filter(Boolean))) as string[];
      if (editingGroupId) {
        const updated: StudentGroup = {
          id: editingGroupId,
          name: groupName.trim(),
          studentIds: sanitizedStudentIds,
          color: groupColor,
          notes: groupNotes.trim(),
          createdAt: groups.find(g => g.id === editingGroupId)?.createdAt || now,
          updatedAt: now,
        };
        await onUpdateGroup(updated);
        toast.success(`Đã cập nhật nhóm "${updated.name}" thành công!`);
      } else {
        const newGroup: StudentGroup = {
          id: `group_${Date.now()}`,
          name: groupName.trim(),
          studentIds: sanitizedStudentIds,
          color: groupColor,
          notes: groupNotes.trim(),
          createdAt: now,
          updatedAt: now,
        };
        await onAddGroup(newGroup);
        toast.success(`Đã tạo nhóm "${newGroup.name}" thành công!`);
      }
      setIsEditing(false);
      setEditingGroupId(null);
    } catch (err: any) {
      console.error('Error saving group:', err);
      toast.error('Có lỗi xảy ra khi lưu nhóm.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await onDeleteGroup(id);
      setDeleteConfirmId(null);
      toast.success('Đã xóa nhóm học thành công.');
    } catch (err) {
      toast.error('Có lỗi khi xóa nhóm.');
    }
  };

  const filteredStudentsForSelection = activeStudents.filter(s =>
    s.name.toLowerCase().includes(searchStudent.toLowerCase()) ||
    (s.phone && s.phone.includes(searchStudent)) ||
    (s.classCode && s.classCode.toLowerCase().includes(searchStudent.toLowerCase()))
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isSubmitting) {
          setIsEditing(false);
          setEditingGroupId(null);
          onClose();
        }
      }}
      title=""
      maxWidth="3xl"
    >
      <div className="space-y-6">
        {/* Header Banner */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl border-2 ${
              isNationalDayTheme 
                ? 'bg-red-500/10 text-red-600 border-red-200' 
                : 'bg-sky-50 text-sky-600 border-sky-200'
            }`}>
              <Users className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                Quản lý Lớp Học Nhóm
              </h2>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                Tạo nhóm, gom học viên và tự động tổng hợp học phí buổi học
              </p>
            </div>
          </div>

          {!isEditing && (
            <Button
              onClick={startCreate}
              className="flex items-center gap-2 text-white bg-sky-500 hover:bg-sky-400 border-2 border-sky-600 border-b-4 border-b-sky-700 shadow-md font-black rounded-xl px-4 py-2 text-xs cursor-pointer active:scale-95 transition-all shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Tạo nhóm mới</span>
            </Button>
          )}
        </div>

        {/* Edit or Create Form */}
        {isEditing ? (
          <form onSubmit={handleSave} className="space-y-5 bg-slate-50/70 p-5 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-500" />
                {editingGroupId ? 'Chỉnh sửa thông tin nhóm' : 'Thêm nhóm học mới'}
              </span>
              <button
                type="button"
                onClick={cancelEdit}
                className="text-xs font-bold text-slate-500 hover:text-slate-700 hover:underline cursor-pointer"
              >
                Hủy bỏ
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-black text-slate-700 uppercase tracking-wide">
                  Tên nhóm học <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="text"
                  required
                  placeholder="Ví dụ: Nhóm IELTS 6.5, Nhóm Toán 10A, Nhóm Giao Tiếp Sáng T7..."
                  value={groupName}
                  onChange={e => setGroupName(e.target.value)}
                  className="rounded-xl bg-white border-slate-200 font-bold text-slate-800"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-black text-slate-700 uppercase tracking-wide">
                  Màu sắc đại diện nhóm
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {PASTEL_COLORS.map(c => (
                    <button
                      type="button"
                      key={c.name}
                      onClick={() => setGroupColor(c.value)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${c.value} ${
                        groupColor === c.value ? 'ring-2 ring-sky-500 ring-offset-2 scale-105' : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      {groupColor === c.value && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-black text-slate-700 uppercase tracking-wide">
                  Ghi chú nhóm (tùy chọn)
                </label>
                <Textarea
                  placeholder="Lịch học cố định, tài liệu học tập, mục tiêu chung của nhóm..."
                  value={groupNotes}
                  onChange={e => setGroupNotes(e.target.value)}
                  rows={2}
                  className="rounded-xl bg-white border-slate-200 text-xs font-semibold text-slate-800"
                />
              </div>
            </div>

            {/* Select Members Section */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="block text-xs font-black text-slate-700 uppercase tracking-wide">
                  Chọn học viên vào nhóm ({selectedStudentIds.length} đã chọn) <span className="text-rose-500">*</span>
                </label>
                {/* Search in selection */}
                <div className="relative w-full sm:w-60">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Tìm theo tên học viên..."
                    value={searchStudent}
                    onChange={e => setSearchStudent(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>

              {/* Real-time Group Fee preview banner */}
              <div className="p-3.5 bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border border-amber-200/80 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black text-xs shadow-xs">
                    ₫
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 block">
                      Học phí 1 buổi của nhóm (Tự động cộng dồn)
                    </span>
                    <span className="text-xs text-slate-600 font-semibold">
                      Tính bằng tổng học phí/buổi của {selectedStudentIds.length} thành viên đã chọn
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-base sm:text-lg font-black font-mono text-amber-700 block">
                    {formatVND(calculatedTotalFee)}
                  </span>
                  <span className="text-[10px] font-bold text-amber-800/80">/ buổi học</span>
                </div>
              </div>

              {/* Student checkboxes */}
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1 bg-white p-3 rounded-2xl border border-slate-200">
                {filteredStudentsForSelection.length === 0 ? (
                  <p className="text-xs text-slate-400 italic text-center py-4">Không tìm thấy học viên phù hợp.</p>
                ) : (
                  filteredStudentsForSelection.map(s => {
                    const isSelected = selectedStudentIds.includes(s.id);
                    // Check if student belongs to another group already
                    const otherGroup = groups.find(g => g.id !== editingGroupId && g.studentIds.includes(s.id));
                    return (
                      <div
                        key={s.id}
                        onClick={() => toggleStudentSelection(s.id)}
                        className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer select-none ${
                          isSelected
                            ? 'bg-sky-50/80 border-sky-300 text-sky-900 shadow-xs'
                            : 'bg-white border-slate-100 hover:border-slate-200 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              e.stopPropagation();
                              toggleStudentSelection(s.id);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">
                              {s.name}
                              {otherGroup && (
                                <span className="ml-2 text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-black">
                                  Đang ở {otherGroup.name}
                                </span>
                              )}
                            </p>
                            <p className="text-[10px] text-slate-400 font-semibold">
                              {s.role === 'client' ? 'Khách giải đề' : (s.currentLevel || 'Học viên 1-1')}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-xs font-black font-mono text-emerald-600 block">
                            {formatVND(s.fee)}
                          </span>
                          <span className="text-[9px] text-slate-400 font-medium">/ buổi</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Form Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={cancelEdit}
                disabled={isSubmitting}
                className="rounded-xl font-bold text-xs"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="text-white bg-sky-500 hover:bg-sky-400 border-2 border-sky-600 border-b-4 border-b-sky-700 shadow-md font-black rounded-xl px-5 text-xs active:scale-95 transition-all"
              >
                {isSubmitting ? 'Đang lưu...' : (editingGroupId ? 'Lưu cập nhật' : 'Tạo nhóm học')}
              </Button>
            </div>
          </form>
        ) : (
          /* Group Cards List */
          <div className="space-y-4">
            {groups.length === 0 ? (
              <div className="text-center py-12 px-4 bg-slate-50/80 rounded-3xl border-2 border-dashed border-slate-200">
                <div className="w-14 h-14 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center mx-auto mb-3">
                  <Users className="w-7 h-7" />
                </div>
                <h3 className="text-base font-black text-slate-700">Chưa có lớp học nhóm nào</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-5">
                  Tạo lớp nhóm để ghi nhận giờ dạy một lần cho nhiều bạn, hệ thống sẽ tự động phân bổ học phí và quản lý công nợ độc lập.
                </p>
                <Button
                  onClick={startCreate}
                  className="text-white bg-sky-500 hover:bg-sky-400 border-2 border-sky-600 border-b-4 border-b-sky-700 shadow-md font-black rounded-xl px-5 py-2.5 text-xs cursor-pointer active:scale-95 transition-all"
                >
                  <Plus className="w-4 h-4 mr-1.5 stroke-[3]" />
                  <span>Tạo nhóm học viên đầu tiên</span>
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {groups.map(g => {
                  const memberStudents = (g.studentIds || [])
                    .map(id => students.find(s => s.id === id))
                    .filter(Boolean) as Student[];

                  const groupFee = memberStudents.reduce((sum, s) => sum + (s.fee || 0), 0);

                  return (
                    <motion.div
                      key={g.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white rounded-2xl border-2 border-slate-200/80 border-b-4 border-b-slate-300 p-4.5 space-y-4 shadow-xs hover:border-sky-300 transition-all"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2.5 py-0.5 rounded-lg border text-xs font-black ${g.color || PASTEL_COLORS[0].value}`}>
                              {g.name}
                            </span>
                          </div>
                          {g.notes && (
                            <p className="text-[11px] text-slate-500 font-medium mt-1 line-clamp-2">
                              {g.notes}
                            </p>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(g)}
                            className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                            title="Chỉnh sửa nhóm"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(g.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Xóa nhóm"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Fee Badge */}
                      <div className="p-3 bg-amber-50/70 border border-amber-200/60 rounded-xl flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-black text-amber-800 uppercase tracking-wider block">
                            Học phí 1 buổi của nhóm
                          </span>
                          <span className="text-[11px] text-slate-500 font-semibold">
                            {memberStudents.length} học viên tham gia
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-base font-black font-mono text-amber-700 block">
                            {formatVND(groupFee)}
                          </span>
                          <span className="text-[9px] text-slate-400 font-bold">/ buổi</span>
                        </div>
                      </div>

                      {/* Member Avatars & List */}
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Thành viên trong nhóm:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {memberStudents.map(m => (
                            <span
                              key={m.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 text-slate-700 text-xs font-bold border border-slate-200/60"
                            >
                              <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                              {m.name}
                              <span className="text-[10px] font-normal text-slate-400 font-mono">
                                ({formatVND(m.fee)})
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Delete Confirmation prompt */}
                      {deleteConfirmId === g.id && (
                        <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-rose-700">Xác nhận xóa nhóm này?</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDelete(g.id)}
                              className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-xs font-black hover:bg-rose-700 cursor-pointer"
                            >
                              Xóa
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(null)}
                              className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold hover:bg-slate-50 cursor-pointer"
                            >
                              Hủy
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Informative Note */}
        <div className="p-3.5 bg-blue-50/60 rounded-2xl border border-blue-100 flex items-start gap-2.5 text-xs text-blue-800">
          <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold">Cơ chế quản lý độc lập:</span> Mỗi học viên vẫn giữ nguyên đường dẫn cá nhân (Portal) riêng. Khi ghi nhận buổi dạy cho nhóm, học phí và lịch sử buổi học sẽ tự động phân bổ về trang của từng học viên để thu học phí độc lập.
          </div>
        </div>
      </div>
    </Modal>
  );
};
