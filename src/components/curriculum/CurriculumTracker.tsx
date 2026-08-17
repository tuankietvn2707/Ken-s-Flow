import React, { useState, useRef } from 'react';
import { Student, StudentCurriculum, CurriculumUnit, CurriculumSubUnit } from '../../types';
import { AddCurriculumModal } from './AddCurriculumModal';
import { saveCurriculumTemplate, CurriculumPreset } from './CurriculumPresets';
import {
  BookOpen,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Edit2,
  FileText,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Award,
  Sparkles,
  Download,
  Check,
  Percent,
  Layers,
  Calendar,
  X,
  Camera,
  Image as ImageIcon,
  Maximize2,
  BookmarkPlus
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import { downloadBase64File } from '../../lib/utils';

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
  isNationalDayTheme = false,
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
  
  // Quick Add Unit state
  const [addingUnitForCurrId, setAddingUnitForCurrId] = useState<string | null>(null);
  const [newUnitTitle, setNewUnitTitle] = useState('');
  const [newUnitDesc, setNewUnitDesc] = useState('');

  // Sub-unit generation & management states
  const [generatingSubUnitsForUnitId, setGeneratingSubUnitsForUnitId] = useState<string | null>(null);
  const [generatingAllSubUnitsForCurrId, setGeneratingAllSubUnitsForCurrId] = useState<string | null>(null);
  const [addingSubUnitForUnitId, setAddingSubUnitForUnitId] = useState<string | null>(null);
  const [newSubUnitTitle, setNewSubUnitTitle] = useState('');
  const [newSubUnitDesc, setNewSubUnitDesc] = useState('');

  const curriculums = student.curriculums || [];

  const handleTriggerCoverUpload = (currId: string) => {
    setActiveCoverUploadCurrId(currId);
    if (coverFileInputRef.current) {
      coverFileInputRef.current.value = '';
      coverFileInputRef.current.click();
    }
  };

  const handleCoverFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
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

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDim = 1200;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          handleUpdateCurriculumCover(activeCoverUploadCurrId, dataUrl);
        } else {
          handleUpdateCurriculumCover(activeCoverUploadCurrId, reader.result as string);
        }
      };
      img.onerror = () => {
        handleUpdateCurriculumCover(activeCoverUploadCurrId, reader.result as string);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateCurriculumCover = (currId: string, imageBase64: string | null) => {
    const currIndex = curriculums.findIndex((c) => c.id === currId);
    if (currIndex === -1) return;

    const updatedCurr: StudentCurriculum = {
      ...curriculums[currIndex],
      coverImage: imageBase64 || undefined,
      updatedAt: new Date().toISOString(),
    };

    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = updatedCurr;

    const updatedStudent: Student = {
      ...student,
      curriculums: updatedCurriculums,
    };

    if (onUpdateStudent) {
      onUpdateStudent(updatedStudent);
      toast.success(imageBase64 ? 'Đã cập nhật ảnh bìa sách!' : 'Đã xóa ảnh bìa sách.');
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedCurriculums((prev) => ({
      ...prev,
      [id]: prev[id] === undefined ? false : !prev[id],
    }));
  };

  const isExpanded = (id: string) => {
    return expandedCurriculums[id] !== undefined ? expandedCurriculums[id] : true;
  };

  const toggleUnitExpand = (unitId: string) => {
    setExpandedUnits((prev) => ({
      ...prev,
      [unitId]: prev[unitId] === undefined ? true : !prev[unitId],
    }));
  };

  const isUnitExpanded = (unitId: string) => {
    return expandedUnits[unitId] !== undefined ? expandedUnits[unitId] : true;
  };

  const handleAddCurriculum = (newCurr: StudentCurriculum) => {
    const updatedCurriculums = [...curriculums, newCurr];
    const updatedStudent: Student = {
      ...student,
      curriculums: updatedCurriculums,
    };
    if (onUpdateStudent) {
      onUpdateStudent(updatedStudent);
    }
  };

  const handleDeleteCurriculum = (currId: string, currTitle: string) => {
    if (readOnly) return;
    if (!window.confirm(`Bạn có chắc muốn xóa giáo trình "${currTitle}" không?`)) {
      return;
    }
    const updatedCurriculums = curriculums.filter((c) => c.id !== currId);
    const updatedStudent: Student = {
      ...student,
      curriculums: updatedCurriculums,
    };
    if (onUpdateStudent) {
      onUpdateStudent(updatedStudent);
      toast.success('Đã xóa giáo trình.');
    }
  };

  // Toggle single unit (and all its sub-units)
  const handleToggleUnit = (currId: string, unitId: string) => {
    if (readOnly) return;

    const currIndex = curriculums.findIndex((c) => c.id === currId);
    if (currIndex === -1) return;

    const currentCurr = curriculums[currIndex];
    let justCompletedAll = false;
    const today = new Date().toLocaleDateString('vi-VN');

    const updatedUnits: CurriculumUnit[] = currentCurr.units.map((u) => {
      if (u.id === unitId) {
        const nextCompleted = !u.completed;
        const updatedSubUnits = (u.subUnits || []).map((s) => ({
          ...s,
          completed: nextCompleted,
          completedAt: nextCompleted ? today : undefined,
        }));
        return {
          ...u,
          completed: nextCompleted,
          completedAt: nextCompleted ? today : undefined,
          subUnits: updatedSubUnits,
        };
      }
      return u;
    });

    const completedCount = updatedUnits.filter((u) => u.completed).length;
    const totalCount = updatedUnits.length;

    if (completedCount === totalCount && totalCount > 0 && currentCurr.completedUnits < totalCount) {
      justCompletedAll = true;
    }

    const updatedCurr: StudentCurriculum = {
      ...currentCurr,
      units: updatedUnits,
      completedUnits: completedCount,
      totalUnits: totalCount,
      status: completedCount === totalCount ? 'completed' : 'in_progress',
      updatedAt: new Date().toISOString(),
    };

    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = updatedCurr;

    const updatedStudent: Student = {
      ...student,
      curriculums: updatedCurriculums,
    };

    if (onUpdateStudent) {
      onUpdateStudent(updatedStudent);
    }

    if (justCompletedAll) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
      toast.success(`🎉 Chúc mừng! Đã hoàn thành 100% giáo trình "${currentCurr.title}"!`);
    }
  };

  // Toggle single sub-unit (1.1, 1.2...)
  const handleToggleSubUnit = (currId: string, unitId: string, subUnitId: string) => {
    if (readOnly) return;

    const currIndex = curriculums.findIndex((c) => c.id === currId);
    if (currIndex === -1) return;

    const currentCurr = curriculums[currIndex];
    const today = new Date().toLocaleDateString('vi-VN');
    let justCompletedAll = false;

    const updatedUnits: CurriculumUnit[] = currentCurr.units.map((u) => {
      if (u.id === unitId) {
        const currentSubUnits = u.subUnits || [];
        const updatedSubUnits = currentSubUnits.map((s) => {
          if (s.id === subUnitId) {
            const nextVal = !s.completed;
            return {
              ...s,
              completed: nextVal,
              completedAt: nextVal ? today : undefined,
            };
          }
          return s;
        });

        const allSubDone = updatedSubUnits.length > 0 && updatedSubUnits.every((s) => s.completed);
        return {
          ...u,
          subUnits: updatedSubUnits,
          completed: allSubDone,
          completedAt: allSubDone ? (u.completedAt || today) : undefined,
        };
      }
      return u;
    });

    const completedCount = updatedUnits.filter((u) => u.completed).length;
    const totalCount = updatedUnits.length;

    if (completedCount === totalCount && totalCount > 0 && currentCurr.completedUnits < totalCount) {
      justCompletedAll = true;
    }

    const updatedCurr: StudentCurriculum = {
      ...currentCurr,
      units: updatedUnits,
      completedUnits: completedCount,
      totalUnits: totalCount,
      status: completedCount === totalCount ? 'completed' : 'in_progress',
      updatedAt: new Date().toISOString(),
    };

    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = updatedCurr;

    const updatedStudent: Student = {
      ...student,
      curriculums: updatedCurriculums,
    };

    if (onUpdateStudent) {
      onUpdateStudent(updatedStudent);
    }

    if (justCompletedAll) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
      toast.success(`🎉 Chúc mừng! Đã hoàn thành 100% giáo trình "${currentCurr.title}"!`);
    }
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

    const completedCount = markComplete ? updatedUnits.length : 0;

    const updatedCurr: StudentCurriculum = {
      ...currentCurr,
      units: updatedUnits,
      completedUnits: completedCount,
      status: markComplete ? 'completed' : 'in_progress',
      updatedAt: new Date().toISOString(),
    };

    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = updatedCurr;

    const updatedStudent: Student = {
      ...student,
      curriculums: updatedCurriculums,
    };

    if (onUpdateStudent) {
      onUpdateStudent(updatedStudent);
    }

    if (markComplete) {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
      });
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

    const updatedCurr: StudentCurriculum = {
      ...curriculums[currIndex],
      title: editTitle.trim(),
      levelOrCategory: editCategory.trim() || curriculums[currIndex].levelOrCategory,
      updatedAt: new Date().toISOString(),
    };

    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = updatedCurr;

    const updatedStudent: Student = {
      ...student,
      curriculums: updatedCurriculums,
    };

    if (onUpdateStudent) {
      onUpdateStudent(updatedStudent);
      toast.success('Đã cập nhật thông tin giáo trình.');
    }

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
    const completedCount = updatedUnits.filter((u) => u.completed).length;

    const updatedCurr: StudentCurriculum = {
      ...currentCurr,
      units: updatedUnits,
      totalUnits: updatedUnits.length,
      completedUnits: completedCount,
      updatedAt: new Date().toISOString(),
    };

    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = updatedCurr;

    const updatedStudent: Student = {
      ...student,
      curriculums: updatedCurriculums,
    };

    if (onUpdateStudent) {
      onUpdateStudent(updatedStudent);
      toast.success(`Đã thêm ${newUnitTitle}`);
    }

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
    const completedCount = updatedUnits.filter((u) => u.completed).length;

    const updatedCurr: StudentCurriculum = {
      ...currentCurr,
      units: updatedUnits,
      totalUnits: updatedUnits.length,
      completedUnits: completedCount,
      updatedAt: new Date().toISOString(),
    };

    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = updatedCurr;

    const updatedStudent: Student = {
      ...student,
      curriculums: updatedCurriculums,
    };

    if (onUpdateStudent) {
      onUpdateStudent(updatedStudent);
      toast.success('Đã xóa bài học.');
    }
  };

  // AI Generate Sub-units for a single Unit
  const handleGenerateSubUnitsForUnit = async (currId: string, unit: CurriculumUnit) => {
    if (readOnly) return;
    const currentCurr = curriculums.find((c) => c.id === currId);
    if (!currentCurr) return;

    try {
      setGeneratingSubUnitsForUnitId(unit.id);
      toast.loading(`AI đang chia nhỏ các mục bài học (1.1, 1.2...) cho "${unit.title}"...`, { id: `gen-sub-${unit.id}` });
      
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

      if (!res.ok) {
        throw new Error('Không thể tạo mục con bằng AI');
      }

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
      const updatedUnits = currentCurr.units.map((u) => {
        if (u.id === unit.id) {
          return {
            ...u,
            subUnits: [...(u.subUnits || []), ...newSubUnits],
          };
        }
        return u;
      });

      const updatedCurr = {
        ...currentCurr,
        units: updatedUnits,
        updatedAt: new Date().toISOString(),
      };
      const updatedCurriculums = [...curriculums];
      updatedCurriculums[currIndex] = updatedCurr;

      if (onUpdateStudent) {
        onUpdateStudent({ ...student, curriculums: updatedCurriculums });
      }

      setExpandedUnits((prev) => ({ ...prev, [unit.id]: true }));
      toast.success(`✨ AI đã thêm ${newSubUnits.length} mục con cho ${unit.title}!`, { id: `gen-sub-${unit.id}` });
    } catch (err: any) {
      toast.error(`Lỗi: ${err.message}`, { id: `gen-sub-${unit.id}` });
    } finally {
      setGeneratingSubUnitsForUnitId(null);
    }
  };

  // AI Generate Sub-units for ALL units in the curriculum
  const handleGenerateAllSubUnits = async (currId: string) => {
    if (readOnly) return;
    const currentCurr = curriculums.find((c) => c.id === currId);
    if (!currentCurr || !currentCurr.units.length) {
      toast.error('Giáo trình chưa có bài học nào để tạo mục con.');
      return;
    }

    try {
      setGeneratingAllSubUnitsForCurrId(currId);
      toast.loading(`AI đang tự động tạo các mục con (1.1, 1.2...) cho toàn bộ ${currentCurr.units.length} Unit...`, { id: `gen-all-${currId}` });

      const res = await fetch('/api/generate-all-curriculum-subunits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          curriculumTitle: currentCurr.title,
          levelOrCategory: currentCurr.levelOrCategory,
          units: currentCurr.units.map((u) => ({ id: u.id, title: u.title, description: u.description })),
        }),
      });

      if (!res.ok) throw new Error('Không thể tạo mục con');
      const data = await res.json();
      const unitsWithSubUnits = data.unitsWithSubUnits || [];

      const subUnitsMap = new Map<string, CurriculumSubUnit[]>();
      unitsWithSubUnits.forEach((item: any) => {
        if (item.id && Array.isArray(item.subUnits)) {
          subUnitsMap.set(
            item.id,
            item.subUnits.map((s: any, idx: number) => ({
              id: 'sub_' + Math.random().toString(36).substring(2, 9) + '_' + (idx + 1),
              title: s.title,
              description: s.description,
              completed: false,
            }))
          );
        }
      });

      const updatedUnits = currentCurr.units.map((u) => {
        const generated = subUnitsMap.get(u.id);
        if (generated && generated.length > 0) {
          return {
            ...u,
            subUnits: generated,
          };
        }
        return u;
      });

      const currIndex = curriculums.findIndex((c) => c.id === currId);
      const updatedCurr = {
        ...currentCurr,
        units: updatedUnits,
        updatedAt: new Date().toISOString(),
      };
      const updatedCurriculums = [...curriculums];
      updatedCurriculums[currIndex] = updatedCurr;

      if (onUpdateStudent) {
        onUpdateStudent({ ...student, curriculums: updatedCurriculums });
      }

      // Expand all units
      const allExp: Record<string, boolean> = {};
      updatedUnits.forEach((u) => {
        allExp[u.id] = true;
      });
      setExpandedUnits((prev) => ({ ...prev, ...allExp }));

      toast.success('✨ AI đã tự động tạo mục con cho toàn bộ các Unit thành công!', { id: `gen-all-${currId}` });
    } catch (err: any) {
      toast.error(`Lỗi: ${err.message}`, { id: `gen-all-${currId}` });
    } finally {
      setGeneratingAllSubUnitsForCurrId(null);
    }
  };

  // Add a manual sub-unit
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

    const updatedUnits = currentCurr.units.map((u) => {
      if (u.id === unitId) {
        return {
          ...u,
          subUnits: [...(u.subUnits || []), newSub],
        };
      }
      return u;
    });

    const updatedCurr = {
      ...currentCurr,
      units: updatedUnits,
      updatedAt: new Date().toISOString(),
    };
    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = updatedCurr;

    if (onUpdateStudent) {
      onUpdateStudent({ ...student, curriculums: updatedCurriculums });
    }

    setNewSubUnitTitle('');
    setNewSubUnitDesc('');
    setAddingSubUnitForUnitId(null);
    setExpandedUnits((prev) => ({ ...prev, [unitId]: true }));
    toast.success('Đã thêm mục con mới!');
  };

  // Delete a sub-unit
  const handleDeleteSubUnit = (currId: string, unitId: string, subUnitId: string) => {
    if (readOnly) return;
    const currIndex = curriculums.findIndex((c) => c.id === currId);
    if (currIndex === -1) return;
    const currentCurr = curriculums[currIndex];

    const updatedUnits = currentCurr.units.map((u) => {
      if (u.id === unitId) {
        const filtered = (u.subUnits || []).filter((s) => s.id !== subUnitId);
        const allSubDone = filtered.length > 0 && filtered.every((s) => s.completed);
        return {
          ...u,
          subUnits: filtered,
          completed: filtered.length > 0 ? allSubDone : u.completed,
        };
      }
      return u;
    });

    const completedCount = updatedUnits.filter((u) => u.completed).length;
    const updatedCurr: StudentCurriculum = {
      ...currentCurr,
      units: updatedUnits,
      completedUnits: completedCount,
      status: (completedCount === updatedUnits.length && updatedUnits.length > 0 ? 'completed' : 'in_progress') as 'completed' | 'in_progress',
      updatedAt: new Date().toISOString(),
    };
    const updatedCurriculums = [...curriculums];
    updatedCurriculums[currIndex] = updatedCurr;

    if (onUpdateStudent) {
      onUpdateStudent({ ...student, curriculums: updatedCurriculums });
    }
    toast.success('Đã xóa mục con.');
  };

  // Overall statistics
  const totalCurriculums = curriculums.length;
  const totalAllUnits = curriculums.reduce((sum, c) => sum + (c.units?.length || c.totalUnits || 0), 0);
  const totalCompletedUnits = curriculums.reduce((sum, c) => sum + (c.completedUnits || 0), 0);
  const overallPercentage = totalAllUnits > 0 ? Math.round((totalCompletedUnits / totalAllUnits) * 100) : 0;

  // Total sub-units across all curriculums
  const totalSubUnitsCount = curriculums.reduce(
    (sum, c) => sum + (c.units?.reduce((uSum, u) => uSum + (u.subUnits?.length || 0), 0) || 0),
    0
  );
  const completedSubUnitsCount = curriculums.reduce(
    (sum, c) =>
      sum +
      (c.units?.reduce(
        (uSum, u) => uSum + (u.subUnits?.filter((s) => s.completed).length || 0),
        0
      ) || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[14px] bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-100 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-lg font-black text-slate-800 tracking-tight">
                Tiến Độ Giáo Trình & Sách Học
              </h4>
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

      {/* Overview Progress Card (if has curriculums) */}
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
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-sky-600"
              />
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {totalCurriculums === 0 && (
        <div className="text-center py-10 px-6 bg-slate-50/50 rounded-[24px] border border-slate-200 space-y-4">
          <div className="w-14 h-14 rounded-[20px] bg-white text-sky-500 border border-slate-100 shadow-xs mx-auto flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto">
            <h5 className="text-[15px] font-extrabold text-slate-800">Chưa có giáo trình nào</h5>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Thêm giáo trình (English File, Destination, IELTS, hoặc sách tự chọn) để tích chọn bài học, mục nhỏ (1.1, 1.2...) và tự động tính phần trăm (%) hoàn thành lộ trình.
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

      {/* Curriculum List */}
      <div className="space-y-5">
        {curriculums.map((curr) => {
          const totalUnits = curr.units?.length || curr.totalUnits || 0;
          const completedUnits = curr.units ? curr.units.filter((u) => u.completed).length : curr.completedUnits || 0;
          const percentage = totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;
          const isCurrExpanded = isExpanded(curr.id);
          const isDone = percentage === 100 && totalUnits > 0;
          const isEditing = editingCurriculumId === curr.id;

          const currTotalSubUnits = curr.units?.reduce((sum, u) => sum + (u.subUnits?.length || 0), 0) || 0;
          const currCompletedSubUnits = curr.units?.reduce((sum, u) => sum + (u.subUnits?.filter((s) => s.completed).length || 0), 0) || 0;

          return (
            <motion.div
              key={curr.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden hover:border-sky-300 transition-all duration-200"
            >
              {/* Card Header & Controls */}
              <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    {/* Book Cover Image or Color Block */}
                    <div className="relative group/cover shrink-0">
                      {curr.coverImage ? (
                        <div
                          className="w-13 h-18 sm:w-16 sm:h-22 rounded-xl overflow-hidden shadow-md border border-slate-200/90 bg-slate-100 relative cursor-pointer group-hover/cover:shadow-lg transition-all"
                          onClick={() => setZoomedCoverImage({ url: curr.coverImage!, title: curr.title })}
                          title="Bấm để xem ảnh phóng to"
                        >
                          <img
                            src={curr.coverImage}
                            alt={curr.title}
                            className="w-full h-full object-cover group-hover/cover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-black/35 opacity-0 group-hover/cover:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <Maximize2 className="w-4 h-4" />
                          </div>
                        </div>
                      ) : (
                        <div
                          className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm font-black transition-transform"
                          style={{ backgroundColor: curr.coverColor || '#0284c7' }}
                        >
                          <BookOpen className="w-6 h-6" />
                        </div>
                      )}

                      {!readOnly && (
                        <div className="absolute -bottom-1 -right-1 opacity-0 group-hover/cover:opacity-100 transition-opacity z-10">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTriggerCoverUpload(curr.id);
                            }}
                            className="p-1 bg-white hover:bg-sky-50 text-slate-700 hover:text-sky-600 rounded-full shadow-md border border-slate-200 transition-transform hover:scale-110 cursor-pointer"
                            title={curr.coverImage ? 'Đổi ảnh bìa sách' : 'Tải lên ảnh bìa sách'}
                          >
                            <Camera className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full text-base font-extrabold text-slate-900 border border-sky-300 rounded-xl px-3 py-1.5 outline-none focus:ring-2 focus:ring-sky-400"
                            placeholder="Tên giáo trình"
                          />
                          <input
                            type="text"
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value)}
                            className="w-full text-xs text-slate-600 border border-slate-200 rounded-lg px-2.5 py-1 outline-none focus:ring-2 focus:ring-sky-400"
                            placeholder="Phân loại / Trình độ"
                          />
                          <div className="flex items-center gap-2 pt-1">
                            <Button
                              type="button"
                              onClick={() => handleSaveEditCurriculum(curr.id)}
                              className="text-xs h-7 px-3 bg-sky-600 text-white rounded-lg"
                            >
                              Lưu
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setEditingCurriculumId(null)}
                              className="text-xs h-7 px-3 rounded-lg"
                            >
                              Hủy
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h5 className="text-base font-black text-slate-900 leading-snug">
                              {curr.title}
                            </h5>
                            {isDone && (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                                <Award className="w-3.5 h-3.5 text-emerald-600" />
                                Đã Hoàn Thành
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-slate-500 mt-0.5">
                            {curr.levelOrCategory || 'Giáo trình học tập'}
                          </p>

                          {/* Quick cover button if none exists */}
                          {!curr.coverImage && !readOnly && (
                            <button
                              type="button"
                              onClick={() => handleTriggerCoverUpload(curr.id)}
                              className="inline-flex items-center gap-1 text-[11px] text-sky-600 hover:text-sky-800 font-bold mt-1.5 hover:underline cursor-pointer"
                            >
                              <Camera className="w-3 h-3" /> Thêm ảnh bìa sách
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions & Buttons */}
                  <div className="flex items-center gap-1.5 self-end sm:self-start flex-wrap">
                    {curr.file && (
                      <button
                        type="button"
                        onClick={() => {
                          if (curr.file?.data) {
                            downloadBase64File(curr.file.data, curr.file.name);
                            toast.success(`Đang tải file ${curr.file.name}`);
                          }
                        }}
                        className="px-2.5 py-1.5 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
                        title="Tải tệp đính kèm"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Tải sách</span>
                      </button>
                    )}

                    {curr.linkUrl && (
                      <a
                        href={curr.linkUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
                        title="Mở liên kết trực tuyến"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Tài liệu</span>
                      </a>
                    )}

                    {!readOnly && !isEditing && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const templateToSave: CurriculumPreset = {
                              id: 'saved_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7),
                              title: curr.title,
                              category: curr.levelOrCategory || 'Tự soạn',
                              level: 'Tùy chỉnh',
                              coverColor: curr.coverColor || '#0284c7',
                              units: (curr.units || []).map((u) => ({
                                title: u.title,
                                description: u.description || '',
                                subUnits: u.subUnits?.map((s) => ({
                                  title: s.title,
                                  description: s.description || '',
                                })),
                              })),
                            };
                            saveCurriculumTemplate(templateToSave);
                            toast.success(`Đã lưu "${curr.title}" vào Thư viện mẫu! Bạn có thể áp dụng ngay cho các học viên khác.`);
                          }}
                          className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-colors cursor-pointer"
                          title="Lưu giáo trình này thành mẫu dùng cho các học viên khác"
                        >
                          <BookmarkPlus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCurriculumId(curr.id);
                            setEditTitle(curr.title);
                            setEditCategory(curr.levelOrCategory || '');
                          }}
                          className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-xl transition-colors cursor-pointer"
                          title="Sửa tên giáo trình"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCurriculum(curr.id, curr.title)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                          title="Xóa giáo trình"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleExpand(curr.id)}
                      className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                      title={isCurrExpanded ? 'Thu gọn danh sách' : 'Mở rộng danh sách'}
                    >
                      {isCurrExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Progress Bar & Percentage display */}
                <div className="space-y-1.5 bg-slate-50/80 p-3 rounded-2xl border border-slate-100">
                  <div className="flex justify-between items-center text-xs font-bold flex-wrap gap-1">
                    <span className="text-slate-600 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-sky-600" />
                      Tiến độ: <strong className="text-slate-900">{completedUnits}/{totalUnits}</strong> Units đã học
                      {currTotalSubUnits > 0 && (
                        <span className="text-slate-500 font-normal">
                          ({currCompletedSubUnits}/{currTotalSubUnits} mục nhỏ)
                        </span>
                      )}
                    </span>
                    <span
                      className={`font-black text-sm px-2.5 py-0.5 rounded-full ${
                        isDone
                          ? 'bg-emerald-100 text-emerald-800'
                          : percentage > 0
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {percentage}%
                    </span>
                  </div>

                  <div className="w-full h-3 bg-slate-200/80 rounded-full overflow-hidden p-0.5">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className={`h-full rounded-full ${
                        isDone
                          ? 'bg-gradient-to-r from-emerald-400 to-emerald-600'
                          : 'bg-gradient-to-r from-sky-400 to-blue-600'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Collapsible Unit List */}
              <AnimatePresence>
                {isCurrExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="p-5 sm:p-6 bg-slate-50/40 space-y-4"
                  >
                    {/* Unit List Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Danh sách các Units / Chương ({totalUnits} bài)
                      </span>

                      {!readOnly && (
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleMarkAllUnits(curr.id, true)}
                            className="text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 px-2.5 py-1 rounded-lg transition-colors border border-emerald-200/60 cursor-pointer"
                          >
                            ✓ Tích xong tất cả
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMarkAllUnits(curr.id, false)}
                            className="text-[11px] font-bold text-slate-600 hover:bg-slate-100 px-2.5 py-1 rounded-lg transition-colors border border-slate-200 cursor-pointer"
                          >
                            Bỏ chọn tất cả
                          </button>
                          <button
                            type="button"
                            onClick={() => handleGenerateAllSubUnits(curr.id)}
                            disabled={generatingAllSubUnitsForCurrId === curr.id}
                            className="text-[11px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                            title="AI tự động phân tích và tạo mục nhỏ (1.1, 1.2...) cho toàn bộ các Unit"
                          >
                            {generatingAllSubUnitsForCurrId === curr.id ? (
                              <span className="w-3 h-3 border-2 border-amber-600 border-t-transparent rounded-full animate-spin"></span>
                            ) : (
                              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                            )}
                            <span>AI tạo mục con (1.1, 1.2...)</span>
                          </button>
                          <Button
                            type="button"
                            variant="outline"
                            className="text-[11px] h-7 px-2.5 rounded-lg bg-white cursor-pointer"
                            onClick={() => {
                              setAddingUnitForCurrId(curr.id);
                              setNewUnitTitle(`Unit ${totalUnits + 1}: `);
                            }}
                          >
                            <Plus className="w-3.5 h-3.5 mr-1" /> Thêm Unit
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Quick Add Unit Box */}
                    {addingUnitForCurrId === curr.id && (
                      <div className="bg-white p-3 rounded-2xl border border-sky-200 shadow-sm space-y-2.5">
                        <p className="text-xs font-black text-sky-900">Thêm bài học mới vào giáo trình:</p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={newUnitTitle}
                            onChange={(e) => setNewUnitTitle(e.target.value)}
                            placeholder="Tên Unit (ví dụ: Unit 13: Past Perfect...)"
                            className="flex-1 text-xs border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 font-bold"
                          />
                          <input
                            type="text"
                            value={newUnitDesc}
                            onChange={(e) => setNewUnitDesc(e.target.value)}
                            placeholder="Mô tả ngắn ngữ pháp/từ vựng (tùy chọn)"
                            className="sm:w-1/3 text-xs border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            className="text-xs h-7 px-3 rounded-lg"
                            onClick={() => setAddingUnitForCurrId(null)}
                          >
                            Hủy
                          </Button>
                          <Button
                            type="button"
                            className="text-xs h-7 px-4 rounded-lg bg-sky-600 text-white font-bold"
                            onClick={() => handleAddUnitToCurriculum(curr.id)}
                          >
                            Lưu bài học
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Units Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {curr.units?.map((unit, uIdx) => {
                        const isUnitDone = !!unit.completed;
                        const subUnits = unit.subUnits || [];
                        const hasSubUnits = subUnits.length > 0;
                        const completedSubCount = subUnits.filter((s) => s.completed).length;
                        const totalSubCount = subUnits.length;
                        const isUnitOpen = isUnitExpanded(unit.id);

                        return (
                          <div
                            key={unit.id || uIdx}
                            className={`rounded-2xl border transition-all select-none overflow-hidden ${
                              isUnitDone
                                ? 'bg-emerald-50/40 border-emerald-200/90 text-emerald-950 shadow-2xs'
                                : 'bg-white border-slate-200/90 hover:border-sky-300 text-slate-800 shadow-2xs'
                            }`}
                          >
                            {/* Unit Header Row */}
                            <div className="p-3.5 flex items-start gap-3">
                              {/* Interactive Checkbox Button */}
                              <button
                                type="button"
                                disabled={readOnly}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleUnit(curr.id, unit.id);
                                }}
                                className={`w-6 h-6 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-all cursor-pointer ${
                                  isUnitDone
                                    ? 'bg-emerald-500 text-white shadow-xs'
                                    : 'border-2 border-slate-300 hover:border-sky-500 bg-white hover:bg-sky-50/50'
                                }`}
                              >
                                {isUnitDone ? (
                                  <Check className="w-4 h-4 stroke-[3]" />
                                ) : (
                                  <Circle className="w-3.5 h-3.5 text-transparent" />
                                )}
                              </button>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <div
                                    className="cursor-pointer flex-1"
                                    onClick={() => toggleUnitExpand(unit.id)}
                                  >
                                    <p
                                      className={`text-xs font-bold leading-snug ${
                                        isUnitDone ? 'text-emerald-900 line-through opacity-85' : 'text-slate-800'
                                      }`}
                                    >
                                      {unit.title}
                                    </p>

                                    {unit.description && (
                                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                                        {unit.description}
                                      </p>
                                    )}
                                  </div>

                                  {/* Sub-unit badge / count */}
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {hasSubUnits ? (
                                      <button
                                        type="button"
                                        onClick={() => toggleUnitExpand(unit.id)}
                                        className={`px-2 py-0.5 rounded-md text-[10px] font-black transition-all flex items-center gap-1 cursor-pointer ${
                                          completedSubCount === totalSubCount && totalSubCount > 0
                                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                            : 'bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100'
                                        }`}
                                      >
                                        <span>{completedSubCount}/{totalSubCount} mục</span>
                                        {isUnitOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                      </button>
                                    ) : (
                                      !readOnly && (
                                        <button
                                          type="button"
                                          onClick={() => handleGenerateSubUnitsForUnit(curr.id, unit)}
                                          disabled={generatingSubUnitsForUnitId === unit.id}
                                          className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1 transition-colors cursor-pointer"
                                          title="AI tự động tạo các mục nhỏ 1.1, 1.2... cho bài này"
                                        >
                                          {generatingSubUnitsForUnitId === unit.id ? (
                                            <span className="w-2.5 h-2.5 border-2 border-amber-600 border-t-transparent rounded-full animate-spin"></span>
                                          ) : (
                                            <Sparkles className="w-3 h-3 text-amber-500" />
                                          )}
                                          <span>AI chia mục</span>
                                        </button>
                                      )
                                    )}

                                    {!readOnly && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDeleteUnit(curr.id, unit.id);
                                        }}
                                        className="p-1 text-slate-300 hover:text-rose-500 transition-colors cursor-pointer"
                                        title="Xóa Unit này"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {isUnitDone && unit.completedAt && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-600 mt-1">
                                    <CheckCircle2 className="w-3 h-3" /> Hoàn thành bài: {unit.completedAt}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Nested Sub-Units List */}
                            <AnimatePresence>
                              {isUnitOpen && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="border-t border-slate-100 bg-slate-50/70 p-2.5 space-y-2"
                                >
                                  {/* Sub-unit items */}
                                  {hasSubUnits && (
                                    <div className="space-y-1.5">
                                      {unit.subUnits?.map((sub) => {
                                        const isSubDone = !!sub.completed;
                                        return (
                                          <div
                                            key={sub.id}
                                            onClick={() => !readOnly && handleToggleSubUnit(curr.id, unit.id, sub.id)}
                                            className={`p-2 rounded-xl border transition-all flex items-start gap-2.5 cursor-pointer ${
                                              isSubDone
                                                ? 'bg-emerald-100/60 border-emerald-200 text-emerald-950'
                                                : 'bg-white border-slate-200/70 hover:border-sky-300 text-slate-800'
                                            }`}
                                          >
                                            <button
                                              type="button"
                                              disabled={readOnly}
                                              className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 mt-0.5 transition-all cursor-pointer ${
                                                isSubDone
                                                  ? 'bg-emerald-600 text-white'
                                                  : 'border border-slate-300 bg-white hover:border-sky-500'
                                              }`}
                                            >
                                              {isSubDone && <Check className="w-3 h-3 stroke-[3]" />}
                                            </button>

                                            <div className="min-w-0 flex-1">
                                              <p
                                                className={`text-[11px] font-bold leading-tight ${
                                                  isSubDone ? 'line-through text-emerald-800 opacity-80' : 'text-slate-800'
                                                }`}
                                              >
                                                {sub.title}
                                              </p>
                                              {sub.description && (
                                                <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                                                  {sub.description}
                                                </p>
                                              )}
                                              {isSubDone && sub.completedAt && (
                                                <span className="text-[9px] font-bold text-emerald-600">
                                                  ✓ {sub.completedAt}
                                                </span>
                                              )}
                                            </div>

                                            {!readOnly && (
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleDeleteSubUnit(curr.id, unit.id, sub.id);
                                                }}
                                                className="p-1 text-slate-300 hover:text-rose-500 transition-colors cursor-pointer"
                                                title="Xóa mục con này"
                                              >
                                                <X className="w-3 h-3" />
                                              </button>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {/* Inline Add Sub-Unit Form */}
                                  {addingSubUnitForUnitId === unit.id ? (
                                    <div className="bg-white p-2.5 rounded-xl border border-sky-200 space-y-2 shadow-2xs">
                                      <p className="text-[11px] font-bold text-sky-900">
                                        Thêm mục con mới (ví dụ {unit.unitNumber || uIdx + 1}.{(unit.subUnits?.length || 0) + 1}):
                                      </p>
                                      <input
                                        type="text"
                                        value={newSubUnitTitle}
                                        onChange={(e) => setNewSubUnitTitle(e.target.value)}
                                        placeholder={`Tên mục (ví dụ: ${unit.unitNumber || uIdx + 1}.${(unit.subUnits?.length || 0) + 1} Từ vựng & Nghe)`}
                                        className="w-full text-[11px] border border-slate-200 rounded-lg px-2 py-1.5 outline-none focus:border-sky-400 font-bold"
                                      />
                                      <input
                                        type="text"
                                        value={newSubUnitDesc}
                                        onChange={(e) => setNewSubUnitDesc(e.target.value)}
                                        placeholder="Mô tả nội dung mục này (tùy chọn)"
                                        className="w-full text-[11px] border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-sky-400"
                                      />
                                      <div className="flex justify-end gap-1.5 pt-1">
                                        <Button
                                          type="button"
                                          variant="outline"
                                          className="text-[10px] h-6 px-2 rounded-md cursor-pointer"
                                          onClick={() => setAddingSubUnitForUnitId(null)}
                                        >
                                          Hủy
                                        </Button>
                                        <Button
                                          type="button"
                                          className="text-[10px] h-6 px-3 rounded-md bg-sky-600 text-white font-bold cursor-pointer"
                                          onClick={() => handleAddManualSubUnit(curr.id, unit.id)}
                                        >
                                          Lưu mục
                                        </Button>
                                      </div>
                                    </div>
                                  ) : (
                                    !readOnly && (
                                      <div className="flex items-center justify-between pt-1 gap-2 flex-wrap">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setAddingSubUnitForUnitId(unit.id);
                                            setNewSubUnitTitle(`${unit.unitNumber || uIdx + 1}.${(unit.subUnits?.length || 0) + 1} `);
                                            setNewSubUnitDesc('');
                                          }}
                                          className="text-[10px] font-bold text-sky-700 hover:text-sky-900 flex items-center gap-1 hover:bg-sky-50 px-2 py-1 rounded-md transition-colors cursor-pointer"
                                        >
                                          <Plus className="w-3 h-3" /> Thêm mục con
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => handleGenerateSubUnitsForUnit(curr.id, unit)}
                                          disabled={generatingSubUnitsForUnitId === unit.id}
                                          className="text-[10px] font-bold text-amber-800 hover:text-amber-950 flex items-center gap-1 hover:bg-amber-100/70 px-2 py-1 rounded-md transition-colors cursor-pointer"
                                        >
                                          {generatingSubUnitsForUnitId === unit.id ? (
                                            <span className="w-2.5 h-2.5 border-2 border-amber-600 border-t-transparent rounded-full animate-spin"></span>
                                          ) : (
                                            <Sparkles className="w-3 h-3 text-amber-500" />
                                          )}
                                          <span>AI gợi ý 3-4 mục con</span>
                                        </button>
                                      </div>
                                    )
                                  )}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* Add Curriculum Modal */}
      {isAddModalOpen && (
        <AddCurriculumModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onAdd={handleAddCurriculum}
        />
      )}

      {/* Hidden Cover Image Upload Input */}
      <input
        type="file"
        ref={coverFileInputRef}
        onChange={handleCoverFileSelected}
        accept="image/*,.jpg,.jpeg,.png,.webp,.heic"
        className="hidden"
      />

      {/* Zoom Cover Image Modal */}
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
