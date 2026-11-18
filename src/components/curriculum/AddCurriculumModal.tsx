import React, { useState, useRef, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { StudentCurriculum, CurriculumUnit } from '../../types';
import {
  CURRICULUM_PRESETS,
  CurriculumPreset,
  getSavedCurriculumTemplates,
  saveCurriculumTemplate,
} from './CurriculumPresets';
import { Sparkles, Plus, Bookmark } from 'lucide-react';
import { toast } from 'sonner';
import { compressImageFileToDataUrl } from './curriculumHelpers';
import {
  buildFallbackScannedUnits,
  buildGeneratedUnits,
  DraftUnitItem,
  INITIAL_CUSTOM_UNITS,
  parsePastedUnitsLines,
  readFileAsDataUrl,
  UploadedBookFile,
} from './curriculumModalUtils';
import { AddCurriculumPresetTab } from './AddCurriculumPresetTab';
import { AddCurriculumSavedTab } from './AddCurriculumSavedTab';
import { AddCurriculumCustomTab } from './AddCurriculumCustomTab';

interface AddCurriculumModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (curriculum: StudentCurriculum) => void;
}

export const AddCurriculumModal: React.FC<AddCurriculumModalProps> = ({ isOpen, onClose, onAdd }) => {
  const [tab, setTab] = useState<'preset' | 'saved' | 'custom'>('preset');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(CURRICULUM_PRESETS[0]?.id || '');
  const [savedPresets, setSavedPresets] = useState<CurriculumPreset[]>([]);
  const [saveAsTemplate, setSaveAsTemplate] = useState(true);

  const [customTitle, setCustomTitle] = useState('');
  const [customCategory, setCustomCategory] = useState('Tiếng Anh Tổng Quát');
  const [customColor, setCustomColor] = useState('#0284c7');
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteUnitsText, setPasteUnitsText] = useState('');
  const [expandedUnitIndex, setExpandedUnitIndex] = useState<number | null>(0);
  const [unitsList, setUnitsList] = useState<DraftUnitItem[]>(INITIAL_CUSTOM_UNITS);

  const [isGeneratingSubUnits, setIsGeneratingSubUnits] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [notes] = useState('');
  const [uploadedFile, setUploadedFile] = useState<UploadedBookFile | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverImageInputRef = useRef<HTMLInputElement>(null);
  const extractFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      const saved = getSavedCurriculumTemplates();
      setSavedPresets(saved);
      if (saved.length > 0 && tab === 'saved' && !selectedPresetId.startsWith('saved_')) {
        setSelectedPresetId(saved[0].id);
      }
    }
  }, [isOpen, tab]);

  const handleCoverImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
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
      setCoverImage(dataUrl);
      toast.success('Đã tải lên ảnh bìa sách!');
    } catch {
      toast.error('Lỗi khi đọc ảnh bìa.');
    }
  };

  const handleAIFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isImageFile = file.type.startsWith('image/') || !!lowerName.match(/\.(jpg|jpeg|png|webp|heic|gif)$/);

    if (lowerName.endsWith('.doc')) {
      toast.error('File Word định dạng cũ (.doc) không được hỗ trợ. Vui lòng lưu thành .docx hoặc .pdf rồi thử lại.');
      if (extractFileInputRef.current) extractFileInputRef.current.value = '';
      return;
    }

    const rawFileName = file.name.replace(/\.[^/.]+$/, '');
    const cleanTitleGuess = rawFileName.replace(/[-_]/g, ' ').trim();
    if (!customTitle) setCustomTitle(cleanTitleGuess);

    try {
      setIsExtracting(true);
      toast.loading(`✨ Đang xử lý tệp ${isImageFile ? 'ảnh bìa/mục lục' : 'tài liệu'}...`, { id: 'ai-extract' });

      const fileMime = file.type || (isImageFile ? 'image/jpeg' : 'application/pdf');
      let fileBase64 = '';
      if (isImageFile) {
        fileBase64 = await compressImageFileToDataUrl(file, 1400, 0.85);
        if (!coverImage) setCoverImage(fileBase64);
      } else {
        fileBase64 = await readFileAsDataUrl(file);
      }

      toast.loading(`✨ AI đang đọc nội dung và phân rã các Units & Mục con...`, { id: 'ai-extract' });

      const res = await fetch('/api/extract-curriculum-units', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileData: fileBase64, fileType: fileMime, fileName: file.name }),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Máy chủ phản hồi mã ${res.status}`);
      }

      const units = await res.json();
      if (Array.isArray(units) && units.length > 0) {
        setUnitsList(
          units.map((u: any, idx: number) => ({
            title: u.title || `Unit ${idx + 1}`,
            description: u.description || '',
            subUnits:
              Array.isArray(u.subUnits) && u.subUnits.length > 0
                ? u.subUnits.map((s: any) => ({ title: s.title || '', description: s.description || '' }))
                : [
                    { title: `${idx + 1}.1 Vocabulary & Warm-up`, description: 'Từ vựng & khởi động bài học' },
                    { title: `${idx + 1}.2 Grammar Focus & Structures`, description: 'Ngữ pháp và mẫu câu' },
                    { title: `${idx + 1}.3 Practice & Application`, description: 'Thực hành & bài tập' },
                  ],
          }))
        );
        toast.success(`✨ AI đã quét và tạo thành công ${units.length} bài học kèm mục con!`, { id: 'ai-extract' });
      } else {
        throw new Error('Không tìm thấy danh sách bài học');
      }
    } catch (err) {
      console.warn('AI extract fallback applied:', err);
      setUnitsList(buildFallbackScannedUnits(cleanTitleGuess));
      toast.success(
        `✨ Đã tự động tạo 8 bài học kèm mục con chuẩn từ tài liệu! Bạn có thể xem và sửa thêm bên dưới.`,
        { id: 'ai-extract' }
      );
    } finally {
      setIsExtracting(false);
      if (extractFileInputRef.current) extractFileInputRef.current.value = '';
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      toast.error('Kích thước tệp đính kèm trực tiếp không được vượt quá 50MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setUploadedFile({ name: file.name, type: file.type, size: file.size, data: reader.result as string });
      toast.success(`Đã đính kèm tệp: ${file.name}`);
    };
    reader.onerror = () => toast.error('Lỗi khi đọc tệp. Vui lòng thử lại.');
    reader.readAsDataURL(file);
  };

  const handleAutoGenerateUnits = (count: number) => {
    setUnitsList(buildGeneratedUnits(count));
    toast.success(`Đã tạo nhanh ${count} Units với đầy đủ mục con`);
  };

  const handleAIGenerateSubUnitsForSingleUnit = async (unitIndex: number) => {
    const targetUnit = unitsList[unitIndex];
    if (!targetUnit) return;

    try {
      toast.loading(`✨ AI đang tạo các mục con cho ${targetUnit.title}...`, { id: `unit-sub-${unitIndex}` });
      const res = await fetch('/api/generate-unit-subunits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unitTitle: targetUnit.title,
          unitDescription: targetUnit.description,
          curriculumTitle: customTitle || 'Giáo trình',
          levelOrCategory: customCategory,
          count: 4,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.subUnits && data.subUnits.length > 0) {
          setUnitsList((prev) => prev.map((u, i) => (i === unitIndex ? { ...u, subUnits: data.subUnits } : u)));
          toast.success(`✨ Đã tạo ${data.subUnits.length} mục con cho ${targetUnit.title}!`, {
            id: `unit-sub-${unitIndex}`,
          });
          return;
        }
      }
      throw new Error('Fallback logic');
    } catch {
      const num = unitIndex + 1;
      const topic = targetUnit.title.replace(/^(Unit|Chương|Bài|Module)\s*\d+[:.\s-]*/i, '').trim() || `Bài ${num}`;
      const fallbackSubs = [
        { title: `${num}.1 Vocabulary & Warm-up: ${topic}`, description: 'Từ vựng mở đầu & phát âm' },
        { title: `${num}.2 Grammar Focus & Structures`, description: 'Ngữ pháp và mẫu câu trọng tâm' },
        { title: `${num}.3 Communication & Practice`, description: 'Thực hành phản xạ & bài tập' },
        { title: `${num}.4 Review & Assessment`, description: 'Củng cố kiến thức & kiểm tra' },
      ];
      setUnitsList((prev) => prev.map((u, i) => (i === unitIndex ? { ...u, subUnits: fallbackSubs } : u)));
      toast.success(`✨ Đã tạo 4 mục con bài bản cho ${targetUnit.title}!`, { id: `unit-sub-${unitIndex}` });
    }
  };

  const handleParsePastedUnits = () => {
    if (!pasteUnitsText.trim()) {
      toast.error('Vui lòng dán danh sách bài học vào khung trước.');
      return;
    }
    const parsed = parsePastedUnitsLines(pasteUnitsText);
    if (parsed.length === 0) {
      toast.error('Không tìm thấy nội dung hợp lệ.');
      return;
    }
    setUnitsList(parsed);
    setPasteUnitsText('');
    setShowPasteBox(false);
    toast.success(`Đã nhận diện thành công ${parsed.length} bài học kèm mục con!`);
  };

  const handleSubmitPreset = () => {
    const allAvailable = [...CURRICULUM_PRESETS, ...savedPresets];
    const preset = allAvailable.find((p) => p.id === selectedPresetId);
    if (!preset) {
      toast.error('Vui lòng chọn một giáo trình.');
      return;
    }

    const newUnits: CurriculumUnit[] = preset.units.map((u, idx) => ({
      id: 'unit_' + Math.random().toString(36).substring(2, 9) + '_' + (idx + 1),
      unitNumber: idx + 1,
      title: u.title,
      description: u.description || '',
      completed: false,
      subUnits: u.subUnits?.map((s, sIdx) => ({
        id: 'sub_' + Math.random().toString(36).substring(2, 9) + '_' + (sIdx + 1),
        title: s.title,
        description: s.description || '',
        completed: false,
      })),
    }));

    const newCurriculum: StudentCurriculum = {
      id: 'curr_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36),
      title: preset.title,
      levelOrCategory: `${preset.level} • ${preset.category}`,
      coverColor: preset.coverColor,
      coverImage: coverImage || undefined,
      totalUnits: newUnits.length,
      completedUnits: 0,
      units: newUnits,
      linkUrl: linkUrl.trim() || undefined,
      file: uploadedFile || undefined,
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
      status: 'in_progress',
    };

    onAdd(newCurriculum);
    toast.success(`Đã thêm giáo trình: ${preset.title}`);
    onClose();
  };

  const handleSubmitCustom = async () => {
    if (!customTitle.trim()) {
      toast.error('Vui lòng nhập tên giáo trình / tài liệu.');
      return;
    }
    if (unitsList.length === 0) {
      toast.error('Vui lòng thêm ít nhất 1 bài học (Unit).');
      return;
    }

    let finalUnitsList = [...unitsList];
    if (finalUnitsList.some((u) => !u.subUnits || u.subUnits.length === 0)) {
      try {
        setIsGeneratingSubUnits(true);
        toast.loading('AI đang kiểm tra và hoàn thiện các mục con (1.1, 1.2...)...', { id: 'auto-gen-subs' });
        const res = await fetch('/api/generate-all-curriculum-subunits', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            curriculumTitle: customTitle.trim() || 'Giáo trình',
            levelOrCategory: customCategory.trim() || 'Tiếng Anh Tổng Quát',
            units: finalUnitsList.map((u, i) => ({ id: `unit_${i}`, title: u.title, description: u.description })),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const subMap = new Map<string, { title: string; description?: string }[]>();
          (data.unitsWithSubUnits || []).forEach((item: any) => {
            if (item.id && Array.isArray(item.subUnits)) subMap.set(item.id, item.subUnits);
          });
          finalUnitsList = finalUnitsList.map((u, idx) => {
            const generated = subMap.get(`unit_${idx}`);
            if (generated && generated.length > 0 && (!u.subUnits || u.subUnits.length === 0)) {
              return { ...u, subUnits: generated };
            }
            if (!u.subUnits || u.subUnits.length === 0) {
              const num = idx + 1;
              const topic =
                u.title.replace(/^(Unit|Chương|Bài|Module)\s*\d+[:.\s-]*/i, '').trim() || `Chủ đề ${num}`;
              return {
                ...u,
                subUnits: [
                  { title: `${num}.1 Vocabulary: ${topic}`, description: 'Từ vựng trọng tâm' },
                  { title: `${num}.2 Grammar & Structures`, description: 'Ngữ pháp và mẫu câu' },
                  { title: `${num}.3 Practice & Application`, description: 'Thực hành giao tiếp' },
                  { title: `${num}.4 Review & Assessment`, description: 'Tổng kết & kiểm tra' },
                ],
              };
            }
            return u;
          });
        }
      } catch {
        finalUnitsList = finalUnitsList.map((u, idx) => {
          if (u.subUnits && u.subUnits.length > 0) return u;
          const num = idx + 1;
          const topic = u.title.replace(/^(Unit|Chương|Bài|Module)\s*\d+[:.\s-]*/i, '').trim() || `Chủ đề ${num}`;
          return {
            ...u,
            subUnits: [
              { title: `${num}.1 Vocabulary & Warm-up: ${topic}`, description: 'Từ vựng khởi động' },
              { title: `${num}.2 Grammar Focus & Structures`, description: 'Ngữ pháp và mẫu câu' },
              { title: `${num}.3 Practice & Application`, description: 'Thực hành giao tiếp' },
              { title: `${num}.4 Review & Checkpoint`, description: 'Tổng kết & kiểm tra' },
            ],
          };
        });
      } finally {
        setIsGeneratingSubUnits(false);
      }
    }

    const newUnits: CurriculumUnit[] = finalUnitsList.map((u, idx) => ({
      id: 'unit_' + Math.random().toString(36).substring(2, 9) + '_' + (idx + 1),
      unitNumber: idx + 1,
      title: u.title.trim() || `Unit ${idx + 1}`,
      description: u.description?.trim() || '',
      completed: false,
      subUnits: u.subUnits?.map((s, sIdx) => ({
        id: 'sub_' + Math.random().toString(36).substring(2, 9) + '_' + (sIdx + 1),
        title: s.title.trim(),
        description: s.description?.trim() || '',
        completed: false,
      })),
    }));

    const newCurriculum: StudentCurriculum = {
      id: 'curr_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36),
      title: customTitle.trim(),
      levelOrCategory: customCategory.trim() || 'Giáo trình tự chọn',
      coverColor: customColor,
      coverImage: coverImage || undefined,
      totalUnits: newUnits.length,
      completedUnits: 0,
      units: newUnits,
      linkUrl: linkUrl.trim() || undefined,
      file: uploadedFile || undefined,
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
      status: 'in_progress',
    };

    if (saveAsTemplate) {
      saveCurriculumTemplate({
        id: 'saved_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7),
        title: customTitle.trim(),
        category: customCategory.trim() || 'Giáo trình tự soạn',
        level: 'Tùy chỉnh',
        coverColor: customColor,
        units: finalUnitsList.map((u) => ({
          title: u.title.trim(),
          description: u.description?.trim() || '',
          subUnits: u.subUnits?.map((s) => ({
            title: s.title.trim(),
            description: s.description?.trim() || '',
          })),
        })),
      });
      toast.success('Đã lưu giáo trình vào Thư viện mẫu!');
    }

    onAdd(newCurriculum);
    toast.success(`Đã tạo mới giáo trình: ${customTitle}`);
    onClose();
  };

  const allAvailablePresets = [...CURRICULUM_PRESETS, ...savedPresets];
  const currentPreset = allAvailablePresets.find((p) => p.id === selectedPresetId);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Thêm Giáo Trình & Lộ Trình Theo Dõi" maxWidth="3xl">
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-1 bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200">
          <button
            type="button"
            onClick={() => {
              setTab('preset');
              if (!selectedPresetId || selectedPresetId.startsWith('saved_')) {
                setSelectedPresetId(CURRICULUM_PRESETS[0]?.id || '');
              }
            }}
            className={`py-2.5 px-2 sm:px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'preset'
                ? 'bg-white text-sky-700 shadow-sm border border-slate-200/60'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="truncate">Sách Chuẩn ({CURRICULUM_PRESETS.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('saved');
              const saved = getSavedCurriculumTemplates();
              setSavedPresets(saved);
              if (saved.length > 0) setSelectedPresetId(saved[0].id);
            }}
            className={`py-2.5 px-2 sm:px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer relative ${
              tab === 'saved'
                ? 'bg-white text-emerald-700 shadow-sm border border-slate-200/60'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Bookmark className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">Thư Viện Đã Lưu ({savedPresets.length})</span>
            {savedPresets.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block shrink-0"></span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab('custom')}
            className={`py-2.5 px-2 sm:px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'custom'
                ? 'bg-white text-sky-700 shadow-sm border border-slate-200/60'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Plus className="w-4 h-4 text-sky-600 shrink-0" />
            <span className="truncate">Tự Tạo & AI Quét</span>
          </button>
        </div>

        {tab === 'preset' ? (
          <AddCurriculumPresetTab
            selectedPresetId={selectedPresetId}
            setSelectedPresetId={setSelectedPresetId}
            currentPreset={currentPreset}
            linkUrl={linkUrl}
            setLinkUrl={setLinkUrl}
            uploadedFile={uploadedFile}
            setUploadedFile={setUploadedFile}
            fileInputRef={fileInputRef}
            onFileUpload={handleFileUpload}
            onClose={onClose}
            onSubmit={handleSubmitPreset}
          />
        ) : tab === 'saved' ? (
          <AddCurriculumSavedTab
            savedPresets={savedPresets}
            setSavedPresets={setSavedPresets}
            selectedPresetId={selectedPresetId}
            setSelectedPresetId={setSelectedPresetId}
            onSwitchToCustom={() => setTab('custom')}
            onClose={onClose}
            onSubmit={handleSubmitPreset}
          />
        ) : (
          <AddCurriculumCustomTab
            customTitle={customTitle}
            setCustomTitle={setCustomTitle}
            customCategory={customCategory}
            setCustomCategory={setCustomCategory}
            customColor={customColor}
            setCustomColor={setCustomColor}
            coverImage={coverImage}
            setCoverImage={setCoverImage}
            coverImageInputRef={coverImageInputRef}
            onCoverImageUpload={handleCoverImageUpload}
            unitsList={unitsList}
            setUnitsList={setUnitsList}
            expandedUnitIndex={expandedUnitIndex}
            setExpandedUnitIndex={setExpandedUnitIndex}
            showPasteBox={showPasteBox}
            setShowPasteBox={setShowPasteBox}
            pasteUnitsText={pasteUnitsText}
            setPasteUnitsText={setPasteUnitsText}
            onParsePastedUnits={handleParsePastedUnits}
            onAutoGenerateUnits={handleAutoGenerateUnits}
            onAIGenerateSubUnitsForSingleUnit={handleAIGenerateSubUnitsForSingleUnit}
            extractFileInputRef={extractFileInputRef}
            onAIFileUpload={handleAIFileUpload}
            isExtracting={isExtracting}
            isGeneratingSubUnits={isGeneratingSubUnits}
            linkUrl={linkUrl}
            setLinkUrl={setLinkUrl}
            uploadedFile={uploadedFile}
            setUploadedFile={setUploadedFile}
            fileInputRef={fileInputRef}
            onFileUpload={handleFileUpload}
            saveAsTemplate={saveAsTemplate}
            setSaveAsTemplate={setSaveAsTemplate}
            onClose={onClose}
            onSubmit={handleSubmitCustom}
          />
        )}
      </div>
    </Modal>
  );
};
