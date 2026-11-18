import React, { useState, useRef } from 'react';
import { Student, StudentCurriculum, CurriculumUnit, CurriculumSubUnit } from '../../types';
import { AddCurriculumModal } from './AddCurriculumModal';
import { BookOpen, Plus, Percent, Download } from 'lucide-react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import { compressImageFileToDataUrl, recalculateCurriculumProgress } from './curriculumHelpers';
import { CurriculumCard } from './CurriculumCard';

interface CurriculumTrackerProps {
  student: Student;
  onUpdateStudent?: (student: Student) => void;
  readOnly?: boolean;
  isNationalDayTheme?: boolean;
}

export const CurriculumTracker: React.FC<CurriculumTrackerProps> = ({
  student,
  onUpdateStudent,
  readOnly = false,
}) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [expandedCurriculums, setExpandedCurriculums] = useState<Record<string, boolean>>({});
  const [expandedUnits, setExpandedUnits] = useState<Record<string, boolean>>({});
  const [editingCurriculumId, setEditingCurriculumId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [zoomedCoverImage, setZoomedCoverImage] = useState<{ url: string; title: string } | null>(null);

  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const [activeCoverUploadCurrId, setActiveCoverUploadCurrId] = useState<string | null>(null);

  const [addingUnitForCurrId, setAddingUnitForCurrId] = useState<string | null>(null);
  const [newUnitTitle, setNewUnitTitle] = useState('');
  const [newUnitDesc, setNewUnitDesc] = useState('');

  const [generatingSubUnitsForUnitId, setGeneratingSubUnitsForUnitId] = useState<string | null>(null);
  const [addingSubUnitForUnitId, setAddingSubUnitForUnitId] = useState<string | null>(null);
  const [newSubUnitTitle, setNewSubUnitTitle] = useState('');
  const [newSubUnitDesc, setNewSubUnitDesc] = useState('');

  const curriculums = student.curriculums || [];

  const updateCurriculumsList = (nextList: StudentCurriculum[]) => {
    if (onUpdateStudent) {
      onUpdateStudent({ ...student, curriculums: nextList });
    }
  };

  const handleTriggerCoverUpload = (currId: string) => {
    setActiveCoverUploadCurrId(currId);
    if (coverFileInputRef.current) {
      coverFileInputRef.current.value = '';
      coverFileInputRef.current.click();
    }
  };

  const handleUpdateCurriculumCover = (currId: string, imageBase64: string | null) => {
    const currIndex = curriculums.findIndex((c) => c.id === currId);
    if (currIndex === -1) return;
    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = {
      ...curriculums[currIndex],
      coverImage: imageBase64 || undefined,
      updatedAt: new Date().toISOString(),
    };
    updateCurriculumsList(updatedCurriculums);
    toast.success(imageBase64 ? 'Đã cập nhật ảnh bìa sách!' : 'Đã xóa ảnh bìa sách.');
  };

  const handleCoverFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeCoverUploadCurrId) return;
    if (!file.type.startsWith('image/') && !file.name.match(/\.(jpg|jpeg|png|webp|gif|heic)$/i)) {
      toast.error('Vui lòng chọn tệp hình ảnh (.jpg, .jpeg, .png, .webp).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      toast.error('Kích thước ảnh quá lớn (>15MB). Vui lòng chọn ảnh nhỏ hơn.');
      return;
    }
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1200, 0.85);
      handleUpdateCurriculumCover(activeCoverUploadCurrId, dataUrl);
    } catch {
      toast.error('Không thể đọc ảnh bìa.');
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedCurriculums((prev) => ({
      ...prev,
      [id]: prev[id] === undefined ? false : !prev[id],
    }));
  };

  const isExpanded = (id: string) => (expandedCurriculums[id] !== undefined ? expandedCurriculums[id] : true);

  const toggleUnitExpand = (unitId: string) => {
    setExpandedUnits((prev) => ({
      ...prev,
      [unitId]: prev[unitId] === undefined ? true : !prev[unitId],
    }));
  };

  const isUnitExpanded = (unitId: string) => (expandedUnits[unitId] !== undefined ? expandedUnits[unitId] : true);

  const handleAddCurriculum = (newCurr: StudentCurriculum) => {
    updateCurriculumsList([...curriculums, newCurr]);
  };

  const handleDeleteCurriculum = (currId: string, currTitle: string) => {
    if (readOnly) return;
    if (!window.confirm(`Bạn có chắc muốn xóa giáo trình "${currTitle}" không?`)) return;
    updateCurriculumsList(curriculums.filter((c) => c.id !== currId));
    toast.success('Đã xóa giáo trình.');
  };

  const celebrateIfDone = (justCompletedAll: boolean, title: string) => {
    if (justCompletedAll) {
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      toast.success(`🎉 Chúc mừng! Đã hoàn thành 100% giáo trình "${title}"!`);
    }
  };

  const handleToggleUnit = (currId: string, unitId: string) => {
    if (readOnly) return;
    const currIndex = curriculums.findIndex((c) => c.id === currId);
    if (currIndex === -1) return;
    const currentCurr = curriculums[currIndex];
    const today = new Date().toLocaleDateString('vi-VN');

    const updatedUnits: CurriculumUnit[] = currentCurr.units.map((u) => {
      if (u.id !== unitId) return u;
      const nextCompleted = !u.completed;
      return {
        ...u,
        completed: nextCompleted,
        completedAt: nextCompleted ? today : undefined,
        subUnits: (u.subUnits || []).map((s) => ({
          ...s,
          completed: nextCompleted,
          completedAt: nextCompleted ? today : undefined,
        })),
      };
    });

    const { updatedCurr, justCompletedAll } = recalculateCurriculumProgress(currentCurr, updatedUnits);
    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = updatedCurr;
    updateCurriculumsList(updatedCurriculums);
    celebrateIfDone(justCompletedAll, currentCurr.title);
  };

  const handleToggleSubUnit = (currId: string, unitId: string, subUnitId: string) => {
    if (readOnly) return;
    const currIndex = curriculums.findIndex((c) => c.id === currId);
    if (currIndex === -1) return;
    const currentCurr = curriculums[currIndex];
    const today = new Date().toLocaleDateString('vi-VN');

    const updatedUnits: CurriculumUnit[] = currentCurr.units.map((u) => {
      if (u.id !== unitId) return u;
      const updatedSubUnits = (u.subUnits || []).map((s) => {
        if (s.id !== subUnitId) return s;
        const nextVal = !s.completed;
        return { ...s, completed: nextVal, completedAt: nextVal ? today : undefined };
      });
      const allSubDone = updatedSubUnits.length > 0 && updatedSubUnits.every((s) => s.completed);
      return {
        ...u,
        subUnits: updatedSubUnits,
        completed: allSubDone,
        completedAt: allSubDone ? u.completedAt || today : undefined,
      };
    });

    const { updatedCurr, justCompletedAll } = recalculateCurriculumProgress(currentCurr, updatedUnits);
    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = updatedCurr;
    updateCurriculumsList(updatedCurriculums);
    celebrateIfDone(justCompletedAll, currentCurr.title);
  };

  const handleMarkAllUnits = (currId: string, markComplete: boolean) => {
    if (readOnly) return;
    const currIndex = curriculums.findIndex((c) => c.id === currId);
    if (currIndex === -1) return;
    const currentCurr = curriculums[currIndex];
    const today = new Date().toLocaleDateString('vi-VN');

    const updatedUnits = currentCurr.units.map((u) => ({
      ...u,
      completed: markComplete,
      completedAt: markComplete ? today : undefined,
      subUnits: (u.subUnits || []).map((s) => ({
        ...s,
        completed: markComplete,
        completedAt: markComplete ? today : undefined,
      })),
    }));

    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = {
      ...currentCurr,
      units: updatedUnits,
      completedUnits: markComplete ? updatedUnits.length : 0,
      status: markComplete ? 'completed' : 'in_progress',
      updatedAt: new Date().toISOString(),
    };
    updateCurriculumsList(updatedCurriculums);

    if (markComplete) {
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
      toast.success('Đã đánh dấu hoàn thành tất cả các Units!');
    } else {
      toast.info('Đã bỏ chọn tất cả các Units.');
    }
  };

  const handleSaveEditCurriculum = (currId: string) => {
    if (!editTitle.trim()) {
      toast.error('Tên giáo trình không được để trống.');
      return;
    }
    const currIndex = curriculums.findIndex((c) => c.id === currId);
    if (currIndex === -1) return;

    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = {
      ...curriculums[currIndex],
      title: editTitle.trim(),
      levelOrCategory: editCategory.trim() || curriculums[currIndex].levelOrCategory,
      updatedAt: new Date().toISOString(),
    };
    updateCurriculumsList(updatedCurriculums);
    toast.success('Đã cập nhật thông tin giáo trình.');
    setEditingCurriculumId(null);
  };

  const handleAddUnitToCurriculum = (currId: string) => {
    if (!newUnitTitle.trim()) {
      toast.error('Vui lòng nhập tên Unit / bài học.');
      return;
    }
    const currIndex = curriculums.findIndex((c) => c.id === currId);
    if (currIndex === -1) return;
    const currentCurr = curriculums[currIndex];

    const newUnit: CurriculumUnit = {
      id: 'unit_' + Math.random().toString(36).substring(2, 9) + '_' + (currentCurr.units.length + 1),
      unitNumber: currentCurr.units.length + 1,
      title: newUnitTitle.trim(),
      description: newUnitDesc.trim() || undefined,
      completed: false,
    };

    const updatedUnits = [...currentCurr.units, newUnit];
    const { updatedCurr } = recalculateCurriculumProgress(currentCurr, updatedUnits);
    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = updatedCurr;
    updateCurriculumsList(updatedCurriculums);

    toast.success(`Đã thêm ${newUnitTitle}`);
    setAddingUnitForCurrId(null);
    setNewUnitTitle('');
    setNewUnitDesc('');
  };

  const handleDeleteUnit = (currId: string, unitId: string) => {
    if (readOnly) return;
    const currIndex = curriculums.findIndex((c) => c.id === currId);
    if (currIndex === -1) return;
    const currentCurr = curriculums[currIndex];
    const updatedUnits = currentCurr.units.filter((u) => u.id !== unitId);
    const { updatedCurr } = recalculateCurriculumProgress(currentCurr, updatedUnits);
    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = updatedCurr;
    updateCurriculumsList(updatedCurriculums);
    toast.success('Đã xóa bài học.');
  };

  const handleGenerateSubUnitsForUnit = async (currId: string, unit: CurriculumUnit) => {
    if (readOnly) return;
    const currentCurr = curriculums.find((c) => c.id === currId);
    if (!currentCurr) return;

    try {
      setGeneratingSubUnitsForUnitId(unit.id);
      toast.loading(`AI đang chia nhỏ các mục bài học (1.1, 1.2...) cho "${unit.title}"...`, {
        id: `gen-sub-${unit.id}`,
      });

      const res = await fetch('/api/generate-unit-subunits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unitTitle: unit.title,
          unitDescription: unit.description,
          curriculumTitle: currentCurr.title,
          levelOrCategory: currentCurr.levelOrCategory,
          count: 4,
        }),
      });
      if (!res.ok) throw new Error('Không thể tạo mục con bằng AI');

      const data = await res.json();
      const generated: { title: string; description?: string }[] = data.subUnits || [];
      if (generated.length === 0) {
        toast.error('AI không tạo được mục con nào. Vui lòng thử lại.', { id: `gen-sub-${unit.id}` });
        return;
      }

      const newSubUnits: CurriculumSubUnit[] = generated.map((g, idx) => ({
        id: 'sub_' + Math.random().toString(36).substring(2, 9) + '_' + (idx + 1),
        title: g.title,
        description: g.description,
        completed: false,
      }));

      const currIndex = curriculums.findIndex((c) => c.id === currId);
      const updatedUnits = currentCurr.units.map((u) =>
        u.id === unit.id ? { ...u, subUnits: [...(u.subUnits || []), ...newSubUnits] } : u
      );
      const updatedCurriculums = [...curriculums];
      updatedCurriculums[currIndex] = { ...currentCurr, units: updatedUnits, updatedAt: new Date().toISOString() };
      updateCurriculumsList(updatedCurriculums);

      setExpandedUnits((prev) => ({ ...prev, [unit.id]: true }));
      toast.success(`✨ AI đã thêm ${newSubUnits.length} mục con cho ${unit.title}!`, { id: `gen-sub-${unit.id}` });
    } catch (err: any) {
      toast.error(`Lỗi: ${err.message}`, { id: `gen-sub-${unit.id}` });
    } finally {
      setGeneratingSubUnitsForUnitId(null);
    }
  };

  const handleAddManualSubUnit = (currId: string, unitId: string) => {
    if (!newSubUnitTitle.trim()) {
      toast.error('Vui lòng nhập tên mục con.');
      return;
    }
    const currIndex = curriculums.findIndex((c) => c.id === currId);
    if (currIndex === -1) return;
    const currentCurr = curriculums[currIndex];

    const newSub: CurriculumSubUnit = {
      id: 'sub_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36),
      title: newSubUnitTitle.trim(),
      description: newSubUnitDesc.trim() || undefined,
      completed: false,
    };

    const updatedUnits = currentCurr.units.map((u) =>
      u.id === unitId ? { ...u, subUnits: [...(u.subUnits || []), newSub] } : u
    );
    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = { ...currentCurr, units: updatedUnits, updatedAt: new Date().toISOString() };
    updateCurriculumsList(updatedCurriculums);

    setNewSubUnitTitle('');
    setNewSubUnitDesc('');
    setAddingSubUnitForUnitId(null);
    setExpandedUnits((prev) => ({ ...prev, [unitId]: true }));
    toast.success('Đã thêm mục con mới!');
  };

  const handleDeleteSubUnit = (currId: string, unitId: string, subUnitId: string) => {
    if (readOnly) return;
    const currIndex = curriculums.findIndex((c) => c.id === currId);
    if (currIndex === -1) return;
    const currentCurr = curriculums[currIndex];

    const updatedUnits = currentCurr.units.map((u) => {
      if (u.id !== unitId) return u;
      const filtered = (u.subUnits || []).filter((s) => s.id !== subUnitId);
      const allSubDone = filtered.length > 0 && filtered.every((s) => s.completed);
      return { ...u, subUnits: filtered, completed: filtered.length > 0 ? allSubDone : u.completed };
    });

    const completedCount = updatedUnits.filter((u) => u.completed).length;
    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = {
      ...currentCurr,
      units: updatedUnits,
      completedUnits: completedCount,
      status: (completedCount === updatedUnits.length && updatedUnits.length > 0
        ? 'completed'
        : 'in_progress') as 'completed' | 'in_progress',
      updatedAt: new Date().toISOString(),
    };
    updateCurriculumsList(updatedCurriculums);
    toast.success('Đã xóa mục con.');
  };

  const totalCurriculums = curriculums.length;
  const totalAllUnits = curriculums.reduce((sum, c) => sum + (c.units?.length || c.totalUnits || 0), 0);
  const totalCompletedUnits = curriculums.reduce((sum, c) => sum + (c.completedUnits || 0), 0);
  const overallPercentage = totalAllUnits > 0 ? Math.round((totalCompletedUnits / totalAllUnits) * 100) : 0;

  const totalSubUnitsCount = curriculums.reduce(
    (sum, c) => sum + (c.units?.reduce((uSum, u) => uSum + (u.subUnits?.length || 0), 0) || 0),
    0
  );
  const completedSubUnitsCount = curriculums.reduce(
    (sum, c) =>
      sum + (c.units?.reduce((uSum, u) => uSum + (u.subUnits?.filter((s) => s.completed).length || 0), 0) || 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[14px] bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-100 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-lg font-black text-slate-800 tracking-tight">Tiến Độ Giáo Trình & Sách Học</h4>
              {totalCurriculums > 0 && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-slate-100 text-slate-600 border border-slate-200">
                  {totalCurriculums} giáo trình
                </span>
              )}
            </div>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              Theo dõi lộ trình các chương / Units, mục nhỏ (1.1, 1.2...) và tỷ lệ hoàn thành
            </p>
          </div>
        </div>

        {!readOnly && (
          <Button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="bg-sky-500 hover:bg-sky-600 text-white rounded-xl px-4 py-2 text-xs font-bold shadow-sm flex items-center gap-2 shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm Giáo Trình</span>
          </Button>
        )}
      </div>

      {totalCurriculums > 0 && (
        <div className="bg-slate-50/50 rounded-[20px] p-4 sm:p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <div className="w-12 h-12 rounded-[16px] bg-white border border-slate-200 flex items-center justify-center text-sky-600 font-black text-sm shrink-0 shadow-xs">
              <Percent className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tổng tiến độ học tập</p>
              <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
                <span className="text-2xl font-black text-slate-800">{overallPercentage}%</span>
                <span className="text-xs font-bold text-slate-500">
                  ({totalCompletedUnits}/{totalAllUnits} Units hoàn thành
                  {totalSubUnitsCount > 0 && ` • ${completedSubUnitsCount}/${totalSubUnitsCount} mục con`})
                </span>
              </div>
            </div>
          </div>

          <div className="w-full sm:flex-1 sm:max-w-xs">
            <div className="w-full h-3 bg-slate-200/80 rounded-full overflow-hidden p-0.5 shadow-inner">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${overallPercentage}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-sky-600"
              />
            </div>
          </div>
        </div>
      )}

      {totalCurriculums === 0 && (
        <div className="text-center py-10 px-6 bg-slate-50/50 rounded-[24px] border border-slate-200 space-y-4">
          <div className="w-14 h-14 rounded-[20px] bg-white text-sky-500 border border-slate-100 shadow-xs mx-auto flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto">
            <h5 className="text-[15px] font-extrabold text-slate-800">Chưa có giáo trình nào</h5>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Thêm giáo trình (English File, Destination, IELTS, hoặc sách tự chọn) để tích chọn bài học, mục nhỏ
              (1.1, 1.2...) và tự động tính phần trăm (%) hoàn thành lộ trình.
            </p>
          </div>
          {!readOnly && (
            <Button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="bg-white hover:bg-slate-50 text-sky-600 border border-slate-200 rounded-xl text-xs font-bold px-4 py-2 shadow-xs inline-flex items-center gap-2 mt-2"
            >
              <Plus className="w-4 h-4" />
              Thêm Giáo Trình Mới
            </Button>
          )}
        </div>
      )}

      <div className="space-y-5">
        {curriculums.map((curr) => (
          <CurriculumCard
            key={curr.id}
            curr={curr}
            readOnly={readOnly}
            isCurrExpanded={isExpanded(curr.id)}
            isEditing={editingCurriculumId === curr.id}
            editTitle={editTitle}
            setEditTitle={setEditTitle}
            editCategory={editCategory}
            setEditCategory={setEditCategory}
            onStartEdit={(c) => {
              setEditingCurriculumId(c.id);
              setEditTitle(c.title);
              setEditCategory(c.levelOrCategory || '');
            }}
            onCancelEdit={() => setEditingCurriculumId(null)}
            onSaveEdit={handleSaveEditCurriculum}
            onDeleteCurriculum={handleDeleteCurriculum}
            onToggleExpand={toggleExpand}
            onTriggerCoverUpload={handleTriggerCoverUpload}
            onZoomCover={setZoomedCoverImage}
            onMarkAllUnits={handleMarkAllUnits}
            addingUnitForCurrId={addingUnitForCurrId}
            setAddingUnitForCurrId={setAddingUnitForCurrId}
            newUnitTitle={newUnitTitle}
            setNewUnitTitle={setNewUnitTitle}
            newUnitDesc={newUnitDesc}
            setNewUnitDesc={setNewUnitDesc}
            onAddUnit={handleAddUnitToCurriculum}
            isUnitExpanded={isUnitExpanded}
            onToggleUnitExpand={toggleUnitExpand}
            onToggleUnit={handleToggleUnit}
            onDeleteUnit={handleDeleteUnit}
            onToggleSubUnit={handleToggleSubUnit}
            onDeleteSubUnit={handleDeleteSubUnit}
            onGenerateSubUnits={handleGenerateSubUnitsForUnit}
            generatingSubUnitsForUnitId={generatingSubUnitsForUnitId}
            addingSubUnitForUnitId={addingSubUnitForUnitId}
            setAddingSubUnitForUnitId={setAddingSubUnitForUnitId}
            newSubUnitTitle={newSubUnitTitle}
            setNewSubUnitTitle={setNewSubUnitTitle}
            newSubUnitDesc={newSubUnitDesc}
            setNewSubUnitDesc={setNewSubUnitDesc}
            onAddManualSubUnit={handleAddManualSubUnit}
          />
        ))}
      </div>

      {isAddModalOpen && (
        <AddCurriculumModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onAdd={handleAddCurriculum}
        />
      )}

      <input
        type="file"
        ref={coverFileInputRef}
        onChange={handleCoverFileSelected}
        accept="image/*,.jpg,.jpeg,.png,.webp,.heic"
        className="hidden"
      />

      {zoomedCoverImage && (
        <Modal
          isOpen={!!zoomedCoverImage}
          onClose={() => setZoomedCoverImage(null)}
          title={`Bìa sách: ${zoomedCoverImage.title}`}
          maxWidth="lg"
        >
          <div className="space-y-4">
            <div className="max-h-[70vh] flex items-center justify-center bg-slate-900/5 rounded-2xl overflow-hidden p-2">
              <img
                src={zoomedCoverImage.url}
                alt={zoomedCoverImage.title}
                className="max-h-[60vh] w-auto max-w-full object-contain rounded-xl shadow-lg"
              />
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-slate-100">
              <a
                href={zoomedCoverImage.url}
                download={`${zoomedCoverImage.title}-cover.jpg`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Tải ảnh về máy
              </a>
              <Button
                type="button"
                onClick={() => setZoomedCoverImage(null)}
                className="text-xs px-4 py-1.5 rounded-xl bg-sky-600 text-white font-bold cursor-pointer"
              >
                Đóng
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
