import React, { useState, useRef, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { StudentCurriculum, CurriculumUnit } from '../../types';
import {
  CURRICULUM_PRESETS,
  CurriculumPreset,
  getSavedCurriculumTemplates,
  saveCurriculumTemplate,
  deleteSavedCurriculumTemplate,
} from './CurriculumPresets';
import {
  BookOpen,
  Sparkles,
  Plus,
  Trash2,
  Upload,
  Link as LinkIcon,
  Check,
  FileText,
  Palette,
  Layers,
  AlignLeft,
  Image as ImageIcon,
  Camera,
  X,
  Bookmark,
  BookmarkPlus,
  Save,
  Library,
} from 'lucide-react';
import { toast } from 'sonner';

interface AddCurriculumModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (curriculum: StudentCurriculum) => void;
}

const COLOR_OPTIONS = [
  { name: 'Sky Blue', color: '#0284c7', bg: 'bg-sky-500' },
  { name: 'Emerald Green', color: '#059669', bg: 'bg-emerald-500' },
  { name: 'Purple Violet', color: '#7c3aed', bg: 'bg-purple-500' },
  { name: 'Amber Gold', color: '#d97706', bg: 'bg-amber-500' },
  { name: 'Rose Red', color: '#e11d48', bg: 'bg-rose-500' },
  { name: 'Teal Ocean', color: '#0d9488', bg: 'bg-teal-500' },
  { name: 'Indigo Night', color: '#4f46e5', bg: 'bg-indigo-500' },
  { name: 'Cyan Modern', color: '#0891b2', bg: 'bg-cyan-500' },
];

export const AddCurriculumModal: React.FC<AddCurriculumModalProps> = ({
  isOpen,
  onClose,
  onAdd,
}) => {
  const [tab, setTab] = useState<'preset' | 'saved' | 'custom'>('preset');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(CURRICULUM_PRESETS[0]?.id || '');
  const [savedPresets, setSavedPresets] = useState<CurriculumPreset[]>([]);
  const [saveAsTemplate, setSaveAsTemplate] = useState(true);
  
  // Custom Form States
  const [customTitle, setCustomTitle] = useState('');
  const [customCategory, setCustomCategory] = useState('Tiếng Anh Tổng Quát');
  const [customColor, setCustomColor] = useState('#0284c7');
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [unitGenCount, setUnitGenCount] = useState<number>(10);
  const [pasteUnitsText, setPasteUnitsText] = useState('');
  const [unitsList, setUnitsList] = useState<{
    title: string;
    description?: string;
    subUnits?: { title: string; description?: string }[];
  }[]>([
    {
      title: 'Unit 1: Getting Started',
      description: 'Khởi động & làm quen',
      subUnits: [
        { title: '1.1 Vocabulary & Warm-up', description: 'Từ vựng trọng tâm' },
        { title: '1.2 Grammar Point', description: 'Ngữ pháp cơ bản' },
      ]
    },
    { title: 'Unit 2: Vocabulary & Practice', description: '' },
    { title: 'Unit 3: Grammar Focus', description: '' },
  ]);
  const [isGeneratingSubUnits, setIsGeneratingSubUnits] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [notes, setNotes] = useState('');

  // Refresh saved presets on open
  useEffect(() => {
    if (isOpen) {
      const saved = getSavedCurriculumTemplates();
      setSavedPresets(saved);
      if (saved.length > 0 && tab === 'saved' && !selectedPresetId.startsWith('saved_')) {
        setSelectedPresetId(saved[0].id);
      }
    }
  }, [isOpen, tab]);
  
  // File upload
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    type: string;
    size: number;
    data: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverImageInputRef = useRef<HTMLInputElement>(null);

  const [isExtracting, setIsExtracting] = useState(false);
  const extractFileInputRef = useRef<HTMLInputElement>(null);

  const handleCoverImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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
          setCoverImage(dataUrl);
          toast.success('Đã tải lên ảnh bìa sách!');
        } else {
          setCoverImage(reader.result as string);
          toast.success('Đã tải lên ảnh bìa sách!');
        }
      };
      img.onerror = () => {
        setCoverImage(reader.result as string);
        toast.success('Đã tải lên ảnh bìa sách!');
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleAIFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isImageFile = file.type.startsWith('image/') || lowerName.match(/\.(jpg|jpeg|png|webp|heic|gif)$/);

    if (lowerName.endsWith('.doc')) {
      toast.error('File Word định dạng cũ (.doc) không được hỗ trợ. Vui lòng mở và Lưu (Save As) thành định dạng .docx hoặc .pdf rồi thử lại.');
      if (extractFileInputRef.current) {
        extractFileInputRef.current.value = '';
      }
      return;
    }

    if (file.size > 200 * 1024 * 1024) {
      toast.error('Kích thước tệp quá lớn (>200MB). Vui lòng chọn tệp nhỏ hơn.');
      return;
    }

    // If it's an image, automatically set as cover image preview as well
    if (isImageFile) {
      const reader = new FileReader();
      reader.onload = () => {
        if (!coverImage) {
          setCoverImage(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }

    try {
      setIsExtracting(true);
      
      const chunkSize = 5 * 1024 * 1024; // 5MB chunks to bypass 32MB NGINX limit
      const totalChunks = Math.ceil(file.size / chunkSize);
      const fileId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      let serverFilePath = '';

      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        const start = chunkIndex * chunkSize;
        const end = Math.min(start + chunkSize, file.size);
        const chunk = file.slice(start, end);

        const formData = new FormData();
        formData.append('chunk', chunk);
        formData.append('fileId', fileId);
        formData.append('chunkIndex', chunkIndex.toString());
        formData.append('totalChunks', totalChunks.toString());
        
        toast.loading(`Đang tải lên ${isImageFile ? 'ảnh mục lục/sách' : 'tài liệu'}... (${Math.round(((chunkIndex + 1) / totalChunks) * 100)}%)`, { id: 'ai-extract' });

        const res = await fetch('/api/upload-chunk', {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Lỗi tải lên (Chunk ${chunkIndex + 1}): ${errText}`);
        }

        const data = await res.json();
        if (data.complete) {
          serverFilePath = data.filePath;
        }
      }

      toast.loading(isImageFile ? 'AI Vision đang quét ảnh sách và trích xuất danh sách bài học...' : 'Đã tải lên xong. AI đang đọc tài liệu và tạo bài học (có thể mất 1-2 phút)...', { id: 'ai-extract' });

      const processRes = await fetch('/api/extract-curriculum-units-process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          filePath: serverFilePath,
          mimeType: file.type || (isImageFile ? 'image/jpeg' : undefined),
          originalname: file.name
        }),
      });

      if (!processRes.ok) {
        let errText = await processRes.text();
        let errMsg = 'Lỗi phân tích từ máy chủ';
        try {
          const errJson = JSON.parse(errText);
          errMsg = errJson.error || errMsg;
        } catch (e) {
          errMsg = `Lỗi máy chủ (${processRes.status}): Không thể xử lý yêu cầu.`;
        }
        throw new Error(errMsg);
      }

      const units = await processRes.json();
      
      if (Array.isArray(units) && units.length > 0) {
        setUnitsList(units.map((u: any, idx: number) => ({
          title: u.title || `Unit ${idx + 1}`,
          description: u.description || '',
          subUnits: Array.isArray(u.subUnits) ? u.subUnits.map((s: any) => ({
            title: s.title || '',
            description: s.description || '',
          })) : undefined
        })));
        toast.success(`AI đã quét và trích xuất thành công ${units.length} bài học từ ${isImageFile ? 'ảnh sách' : 'tài liệu'}!`, { id: 'ai-extract' });
        
        if (!customTitle) {
          const fileNameWithoutExt = file.name.split('.').slice(0, -1).join('.') || file.name;
          setCustomTitle(fileNameWithoutExt);
        }
      } else {
        toast.error('Không tìm thấy danh sách bài học nào trong tệp ảnh / tài liệu.', { id: 'ai-extract' });
      }
    } catch (err: any) {
      console.error(err);
      toast.error(`Lỗi phân tích AI: ${err.message}`, { id: 'ai-extract' });
    } finally {
      setIsExtracting(false);
      if (extractFileInputRef.current) {
        extractFileInputRef.current.value = '';
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      toast.error('Kích thước tệp đính kèm trực tiếp không được vượt quá 50MB để đảm bảo hiệu suất. Nếu file lớn, hãy dùng tính năng "AI Đọc File" ở trên.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setUploadedFile({
        name: file.name,
        type: file.type,
        size: file.size,
        data: reader.result as string,
      });
      toast.success(`Đã đính kèm tệp: ${file.name}`);
    };
    reader.onerror = () => {
      toast.error('Lỗi khi đọc tệp. Vui lòng thử lại.');
    };
    reader.readAsDataURL(file);
  };

  const handleAutoGenerateUnits = (count: number) => {
    const generated = Array.from({ length: count }, (_, i) => ({
      title: `Unit ${i + 1}: Bài học ${i + 1}`,
      description: '',
    }));
    setUnitsList(generated);
    toast.success(`Đã tạo nhanh ${count} Units`);
  };

  const handleAIGenerateAllSubUnits = async () => {
    if (unitsList.length === 0) {
      toast.error('Vui lòng tạo ít nhất 1 bài học (Unit) trước.');
      return;
    }
    try {
      setIsGeneratingSubUnits(true);
      toast.loading('AI đang phân tích và tạo các mục nhỏ (1.1, 1.2...) cho toàn bộ Unit...', { id: 'ai-gen-subs' });
      const res = await fetch('/api/generate-all-curriculum-subunits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          curriculumTitle: customTitle || 'Giáo trình',
          levelOrCategory: customCategory,
          units: unitsList.map((u, i) => ({ id: `unit_${i}`, title: u.title, description: u.description })),
        }),
      });

      if (!res.ok) throw new Error('Không thể tạo mục con');
      const data = await res.json();
      const list = data.unitsWithSubUnits || [];
      const subMap = new Map<string, { title: string; description?: string }[]>();
      list.forEach((item: any) => {
        if (item.id && Array.isArray(item.subUnits)) {
          subMap.set(item.id, item.subUnits);
        }
      });

      setUnitsList(prev => prev.map((u, idx) => {
        const generated = subMap.get(`unit_${idx}`);
        if (generated && generated.length > 0) {
          return {
            ...u,
            subUnits: generated,
          };
        }
        return u;
      }));

      toast.success('✨ AI đã tự động tạo mục con cho toàn bộ bài học thành công!', { id: 'ai-gen-subs' });
    } catch (err: any) {
      toast.error(`Lỗi: ${err.message}`, { id: 'ai-gen-subs' });
    } finally {
      setIsGeneratingSubUnits(false);
    }
  };

  const handleParsePastedUnits = () => {
    if (!pasteUnitsText.trim()) {
      toast.error('Vui lòng dán danh sách bài học vào khung trước.');
      return;
    }
    const lines = pasteUnitsText
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0);

    if (lines.length === 0) {
      toast.error('Không tìm thấy nội dung hợp lệ.');
      return;
    }

    const parsed = lines.map((line, idx) => {
      // Check if line contains a colon or dash for description
      if (line.includes(':')) {
        const [title, desc] = line.split(':');
        return { title: title.trim(), description: desc?.trim() || '' };
      } else if (line.includes(' - ')) {
        const [title, desc] = line.split(' - ');
        return { title: title.trim(), description: desc?.trim() || '' };
      }
      return {
        title: line.startsWith('Unit') || line.startsWith('Bài') ? line : `Unit ${idx + 1}: ${line}`,
        description: '',
      };
    });

    setUnitsList(parsed);
    setPasteUnitsText('');
    toast.success(`Đã nhận diện thành công ${parsed.length} bài học!`);
  };

  const handleSubmitPreset = () => {
    const allAvailable = [...CURRICULUM_PRESETS, ...savedPresets];
    const preset = allAvailable.find(p => p.id === selectedPresetId);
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
    const needsSubUnits = finalUnitsList.some(u => !u.subUnits || u.subUnits.length === 0);

    if (needsSubUnits) {
      try {
        setIsGeneratingSubUnits(true);
        toast.loading('AI đang phân tích và tạo lộ trình mục con tự động...', { id: 'auto-gen-subs' });
        const res = await fetch('/api/generate-all-curriculum-subunits', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            curriculumTitle: customTitle.trim() || 'Giáo trình',
            levelOrCategory: customCategory.trim() || 'Tiếng Anh Tổng Quát',
            units: finalUnitsList.map((u, i) => ({ id: `unit_${i}`, title: u.title, description: u.description })),
          }),
        });

        if (!res.ok) throw new Error('Không thể kết nối dịch vụ AI');
        const data = await res.json();
        const list = data.unitsWithSubUnits || [];
        const subMap = new Map<string, { title: string; description?: string }[]>();
        list.forEach((item: any) => {
          if (item.id && Array.isArray(item.subUnits)) {
            subMap.set(item.id, item.subUnits);
          }
        });

        finalUnitsList = finalUnitsList.map((u, idx) => {
          const generated = subMap.get(`unit_${idx}`);
          if (generated && generated.length > 0 && (!u.subUnits || u.subUnits.length === 0)) {
            return {
              ...u,
              subUnits: generated,
            };
          }
          if (!u.subUnits || u.subUnits.length === 0) {
            const num = idx + 1;
            const topic = u.title.replace(/^(Unit|Chương|Bài|Module)\s*\d+[:.\s-]*/i, '').trim() || `Chủ đề ${num}`;
            return {
              ...u,
              subUnits: [
                { title: `${num}.1 Vocabulary & Warm-up: ${topic}`, description: 'Từ vựng & khởi động bài học' },
                { title: `${num}.2 Grammar Focus & Structures`, description: 'Ngữ pháp và mẫu câu trọng tâm' },
                { title: `${num}.3 Practice & Application`, description: 'Thực hành giao tiếp & bài tập ứng dụng' },
                { title: `${num}.4 Review & Checkpoint`, description: 'Tổng kết & kiểm tra tiến độ' }
              ]
            };
          }
          return u;
        });

        toast.success('✨ Đã tạo đầy đủ các mục con (1.1, 1.2...) thành công!', { id: 'auto-gen-subs' });
      } catch (err: any) {
        // Fallback tự động tạo cấu trúc sư phạm chuẩn ngay cả khi Vercel / serverless không kết nối được AI
        finalUnitsList = finalUnitsList.map((u, idx) => {
          if (!u.subUnits || u.subUnits.length === 0) {
            const num = idx + 1;
            const topic = u.title.replace(/^(Unit|Chương|Bài|Module)\s*\d+[:.\s-]*/i, '').trim() || `Chủ đề ${num}`;
            return {
              ...u,
              subUnits: [
                { title: `${num}.1 Vocabulary & Warm-up: ${topic}`, description: 'Từ vựng & khởi động bài học' },
                { title: `${num}.2 Grammar Focus & Structures`, description: 'Ngữ pháp và mẫu câu trọng tâm' },
                { title: `${num}.3 Practice & Application`, description: 'Thực hành giao tiếp & bài tập ứng dụng' },
                { title: `${num}.4 Review & Checkpoint`, description: 'Tổng kết & kiểm tra tiến độ' }
              ]
            };
          }
          return u;
        });
        toast.success('✨ Đã khởi tạo giáo trình kèm các mục con bài bản!', { id: 'auto-gen-subs' });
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

    // If user checked "Save as template for other students", save to localStorage library
    if (saveAsTemplate) {
      const templateToSave: CurriculumPreset = {
        id: 'saved_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7),
        title: customTitle.trim(),
        category: customCategory.trim() || 'Giáo trình tự soạn',
        level: 'Tùy chỉnh',
        coverColor: customColor,
        units: unitsList.map((u) => ({
          title: u.title.trim(),
          description: u.description?.trim() || '',
          subUnits: u.subUnits?.map(s => ({
            title: s.title.trim(),
            description: s.description?.trim() || '',
          }))
        }))
      };
      saveCurriculumTemplate(templateToSave);
      toast.success('Đã lưu giáo trình vào Thư viện mẫu để dùng cho các học viên khác!');
    }

    onAdd(newCurriculum);
    toast.success(`Đã tạo mới giáo trình: ${customTitle}`);
    onClose();
  };

  const allAvailablePresets = [...CURRICULUM_PRESETS, ...savedPresets];
  const currentPreset = allAvailablePresets.find(p => p.id === selectedPresetId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Thêm Giáo Trình & Lộ Trình Theo Dõi"
      maxWidth="3xl"
    >
      <div className="space-y-6">
        {/* Tab Selection */}
        <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200/80 gap-1">
          <button
            type="button"
            onClick={() => {
              setTab('preset');
              if (!selectedPresetId || selectedPresetId.startsWith('saved_')) {
                setSelectedPresetId(CURRICULUM_PRESETS[0]?.id || '');
              }
            }}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              tab === 'preset'
                ? 'bg-white text-sky-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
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
              if (saved.length > 0) {
                setSelectedPresetId(saved[0].id);
              }
            }}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 relative ${
              tab === 'saved'
                ? 'bg-white text-sky-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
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
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              tab === 'custom'
                ? 'bg-white text-sky-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Plus className="w-4 h-4 text-sky-600 shrink-0" />
            <span className="truncate">Tự Soạn / Tải File</span>
          </button>
        </div>

        {tab === 'preset' ? (
          /* PRESET TAB */
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-black uppercase text-slate-500 tracking-wider mb-2">
                Chọn giáo trình mẫu:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[260px] overflow-y-auto pr-1">
                {CURRICULUM_PRESETS.map((p) => {
                  const isSelected = selectedPresetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPresetId(p.id)}
                      className={`text-left p-3.5 rounded-2xl border-2 transition-all flex items-start gap-3 cursor-pointer ${
                        isSelected
                          ? 'border-sky-500 bg-sky-50/50 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                        style={{ backgroundColor: p.coverColor }}
                      >
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-slate-800 line-clamp-1">{p.title}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                            {p.level}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400">
                            {p.units.length} Units
                          </span>
                        </div>
                      </div>
                      {isSelected && (
                        <div className="w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preset Preview Box */}
            {currentPreset && (
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-sky-600" />
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                      Danh sách các Units trong giáo trình ({currentPreset.units.length} bài)
                    </span>
                  </div>
                  <span className="text-xs font-bold text-sky-600 bg-sky-100 px-2.5 py-0.5 rounded-full">
                    Sẵn sàng theo dõi %
                  </span>
                </div>

                <div className="max-h-[160px] overflow-y-auto space-y-1.5 pr-1 text-xs">
                  {currentPreset.units.map((u, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-2 rounded-xl bg-white border border-slate-100">
                      <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-500 font-bold flex items-center justify-center text-[10px] shrink-0">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-slate-800 flex-1 truncate">{u.title}</span>
                      {u.subUnits && u.subUnits.length > 0 && (
                        <span className="text-[10px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-md shrink-0">
                          {u.subUnits.length} mục con
                        </span>
                      )}
                      {u.description && (
                        <span className="text-[11px] text-slate-400 max-w-[200px] truncate hidden sm:inline">
                          {u.description}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Optional Attachments for Preset */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5 text-slate-400" />
                  Đường dẫn tài liệu online (Tùy chọn)
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 outline-none focus:border-sky-400 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-slate-400" />
                  Tải lên file giáo trình PDF/Word (Tùy chọn)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept=".pdf,.doc,.docx,.epub,.ppt,.pptx"
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="text-xs h-9 py-1 px-3 w-full border-dashed rounded-xl truncate flex items-center justify-center gap-1.5"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <FileText className="w-3.5 h-3.5 text-sky-600" />
                    {uploadedFile ? uploadedFile.name : 'Chọn file sách (PDF/DOC)'}
                  </Button>
                  {uploadedFile && (
                    <button
                      type="button"
                      onClick={() => setUploadedFile(null)}
                      className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={onClose} className="rounded-xl text-xs">
                Hủy bỏ
              </Button>
              <Button
                type="button"
                onClick={handleSubmitPreset}
                className="bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold px-6 shadow-sm"
              >
                Áp Dụng Giáo Trình Này
              </Button>
            </div>
          </div>
        ) : tab === 'saved' ? (
          /* SAVED TEMPLATES TAB (REUSABLE USER LIBRARY) */
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-black uppercase text-slate-500 tracking-wider">
                  Giáo trình bạn đã tạo & lưu lại ({savedPresets.length}):
                </label>
                <span className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100">
                  Áp dụng tức thì cho học viên này
                </span>
              </div>

              {savedPresets.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 space-y-2">
                  <Bookmark className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">Chưa có giáo trình nào được lưu trong Thư viện</p>
                  <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                    Khi bạn tự tạo giáo trình hoặc dùng AI quét sách ở tab "Tự Soạn / Tải File", hãy tích chọn <strong>"Lưu vào thư viện mẫu"</strong> để tái sử dụng cho các học viên khác mà không cần tạo lại.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="text-xs mt-2 rounded-xl"
                    onClick={() => setTab('custom')}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Soạn giáo trình ngay
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[260px] overflow-y-auto pr-1">
                  {savedPresets.map((p) => {
                    const isSelected = selectedPresetId === p.id;
                    const totalSub = p.units.reduce((acc, u) => acc + (u.subUnits?.length || 0), 0);
                    return (
                      <div
                        key={p.id}
                        onClick={() => setSelectedPresetId(p.id)}
                        className={`text-left p-3.5 rounded-2xl border-2 transition-all flex items-start gap-3 cursor-pointer relative group ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-50/50 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                          style={{ backgroundColor: p.coverColor || '#059669' }}
                        >
                          <Bookmark className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-extrabold text-slate-800 line-clamp-1">{p.title}</p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                              {p.category || 'Tự soạn'}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400">
                              {p.units.length} Units
                            </span>
                            {totalSub > 0 && (
                              <span className="text-[10px] font-bold text-sky-600 bg-sky-50 px-1.5 py-0.5 rounded">
                                {totalSub} mục con
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isSelected && (
                            <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (window.confirm(`Xóa mẫu giáo trình "${p.title}" khỏi thư viện?`)) {
                                deleteSavedCurriculumTemplate(p.id);
                                const updated = getSavedCurriculumTemplates();
                                setSavedPresets(updated);
                                if (selectedPresetId === p.id && updated.length > 0) {
                                  setSelectedPresetId(updated[0].id);
                                }
                                toast.success('Đã xóa mẫu giáo trình khỏi thư viện.');
                              }
                            }}
                            className="p-1 text-slate-300 hover:text-rose-500 rounded-lg hover:bg-rose-50 transition-colors"
                            title="Xóa mẫu này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Selected Saved Preset Preview Box */}
            {currentPreset && tab === 'saved' && (
              <div className="bg-emerald-50/40 border border-emerald-200/80 rounded-2xl p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-900 uppercase tracking-wide">
                      Các Units & Mục con trong mẫu này ({currentPreset.units.length} bài)
                    </span>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                    Mẫu dùng chung
                  </span>
                </div>

                <div className="max-h-[160px] overflow-y-auto space-y-1.5 pr-1 text-xs">
                  {currentPreset.units.map((u, idx) => (
                    <div key={idx} className="p-2 rounded-xl bg-white border border-slate-100 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-bold flex items-center justify-center text-[10px] shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-slate-800 flex-1 truncate">{u.title}</span>
                        {u.subUnits && u.subUnits.length > 0 && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md shrink-0">
                            {u.subUnits.length} mục con
                          </span>
                        )}
                      </div>
                      {u.subUnits && u.subUnits.length > 0 && (
                        <div className="pl-7 pr-2 py-1 space-y-0.5 border-t border-slate-50">
                          {u.subUnits.map((s, sIdx) => (
                            <p key={sIdx} className="text-[10px] text-slate-500 truncate flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>
                              <span className="font-medium text-slate-700">{s.title}</span>
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Optional Attachments for Saved Preset */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5 text-slate-400" />
                  Đường dẫn tài liệu online (Tùy chọn)
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 outline-none focus:border-sky-400 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-slate-400" />
                  Tải lên file giáo trình PDF/Word (Tùy chọn)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept=".pdf,.doc,.docx,.epub,.ppt,.pptx"
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="text-xs h-9 py-1 px-3 w-full border-dashed rounded-xl truncate flex items-center justify-center gap-1.5"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <FileText className="w-3.5 h-3.5 text-sky-600" />
                    {uploadedFile ? uploadedFile.name : 'Chọn file sách (PDF/DOC)'}
                  </Button>
                  {uploadedFile && (
                    <button
                      type="button"
                      onClick={() => setUploadedFile(null)}
                      className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={onClose} className="rounded-xl text-xs">
                Hủy bỏ
              </Button>
              <Button
                type="button"
                onClick={handleSubmitPreset}
                disabled={savedPresets.length === 0}
                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold px-6 shadow-sm"
              >
                Áp Dụng Cho Học Viên Này
              </Button>
            </div>
          </div>
        ) : (
          /* CUSTOM TAB */
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-black uppercase text-slate-500 tracking-wider mb-1.5">
                  Tên giáo trình / Tên sách <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Solutions Intermediate, Family & Friends 3..."
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 outline-none focus:border-sky-400 focus:bg-white font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-slate-500 tracking-wider mb-1.5">
                  Phân loại / Trình độ
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: B1 Intermediate, Giao tiếp thực tế..."
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 outline-none focus:border-sky-400 focus:bg-white"
                />
              </div>
            </div>

            {/* Color & Cover Image selection */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-slate-500" />
                  Màu sắc chủ đạo:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.color}
                      type="button"
                      onClick={() => setCustomColor(c.color)}
                      className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                        customColor === c.color ? 'ring-2 ring-offset-2 ring-slate-800 scale-110' : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.color }}
                      title={c.name}
                    >
                      {customColor === c.color && <Check className="w-3 h-3 text-white stroke-[3]" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 tracking-wider mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-sky-600" />
                    Ảnh bìa sách (Tùy chọn):
                  </span>
                  {coverImage && (
                    <button
                      type="button"
                      onClick={() => setCoverImage(null)}
                      className="text-[10px] text-rose-500 hover:text-rose-700 font-bold flex items-center gap-0.5"
                    >
                      <Trash2 className="w-3 h-3" /> Xóa ảnh
                    </button>
                  )}
                </label>

                <input
                  type="file"
                  ref={coverImageInputRef}
                  onChange={handleCoverImageUpload}
                  accept="image/*,.jpg,.jpeg,.png,.webp,.heic"
                  className="hidden"
                />

                {coverImage ? (
                  <div className="flex items-center gap-3 bg-white p-2 rounded-xl border border-sky-200">
                    <img
                      src={coverImage}
                      alt="Bìa sách"
                      className="w-10 h-13 object-cover rounded-lg shadow-xs border border-slate-200"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-bold text-slate-800 truncate">Ảnh bìa đã chọn</p>
                      <button
                        type="button"
                        onClick={() => coverImageInputRef.current?.click()}
                        className="text-[10px] text-sky-600 hover:text-sky-800 font-bold mt-0.5"
                      >
                        Đổi ảnh khác...
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => coverImageInputRef.current?.click()}
                    className="w-full h-10 border border-dashed border-slate-300 hover:border-sky-400 bg-white hover:bg-sky-50/50 rounded-xl flex items-center justify-center gap-2 text-xs font-bold text-slate-600 hover:text-sky-700 transition-colors cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-sky-500" />
                    <span>Tải ảnh bìa sách / Chụp ảnh</span>
                  </button>
                )}
              </div>
            </div>

            {/* Unit Creator Controls */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-sky-600" />
                  Danh sách bài học / Units ({unitsList.length} bài)
                </span>
                
                {/* Quick actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500">Tạo:</span>
                    {[8, 10, 12, 16].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handleAutoGenerateUnits(num)}
                        className="px-1.5 py-0.5 text-[10px] font-extrabold bg-slate-100 hover:bg-sky-100 hover:text-sky-700 rounded-md text-slate-700 transition-colors"
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                  
                  <input
                    type="file"
                    ref={extractFileInputRef}
                    onChange={handleAIFileUpload}
                    accept=".pdf,.docx,.txt,.md,.csv,.json,image/*,.jpg,.jpeg,.png,.webp,.heic,.gif"
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="text-[11px] h-7 px-2.5 rounded-lg bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100"
                    onClick={() => extractFileInputRef.current?.click()}
                    disabled={isExtracting}
                  >
                    {isExtracting ? (
                      <span className="flex items-center gap-1"><span className="w-3 h-3 border-2 border-sky-600 border-t-transparent rounded-full animate-spin"></span> Đang quét...</span>
                    ) : (
                      <span className="flex items-center gap-1"><Sparkles className="w-3 h-3 text-amber-500" /> AI Quét Ảnh Bìa/Sách PDF</span>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    className="text-[11px] h-7 px-2.5 rounded-lg bg-white"
                    onClick={() => setUnitsList(prev => [...prev, { title: `Unit ${prev.length + 1}: Bài mới`, description: '' }])}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Thêm bài
                  </Button>
                </div>
              </div>

              {/* Paste to parse section */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <AlignLeft className="w-3.5 h-3.5 text-slate-400" />
                    Hoặc dán danh sách tên bài học (mỗi dòng 1 bài):
                  </span>
                  {pasteUnitsText && (
                    <button
                      type="button"
                      onClick={handleParsePastedUnits}
                      className="text-[10px] font-extrabold text-sky-600 hover:text-sky-800 bg-sky-50 px-2 py-0.5 rounded-md"
                    >
                      Nhận diện ngay →
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    placeholder="Dán nội dung vào đây, ví dụ:&#10;Unit 1: Present Tenses&#10;Unit 2: Past Events&#10;Unit 3: Travel & Places"
                    value={pasteUnitsText}
                    onChange={(e) => setPasteUnitsText(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs text-slate-700 outline-none focus:border-sky-400 resize-none font-mono"
                  />
                </div>
              </div>

              {/* Unit list */}
              <div className="max-h-[190px] overflow-y-auto space-y-1.5 pr-1">
                {unitsList.map((u, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-100 shadow-2xs">
                    <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-500 font-bold flex items-center justify-center text-[10px] shrink-0">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={u.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setUnitsList(prev => prev.map((item, i) => i === idx ? { ...item, title: val } : item));
                      }}
                      className="flex-1 bg-transparent border-none outline-none text-xs font-bold text-slate-800 focus:ring-1 focus:ring-sky-400 rounded px-1.5 py-0.5"
                      placeholder={`Tên Unit ${idx + 1}`}
                    />
                    <input
                      type="text"
                      value={u.description || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setUnitsList(prev => prev.map((item, i) => i === idx ? { ...item, description: val } : item));
                      }}
                      className="w-1/3 bg-slate-50 border border-slate-200/50 rounded-lg px-2 py-0.5 text-[11px] text-slate-600 outline-none hidden sm:block"
                      placeholder="Mô tả ngắn (tùy chọn)"
                    />
                    {u.subUnits && u.subUnits.length > 0 && (
                      <span className="text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200 px-1.5 py-0.5 rounded-md whitespace-nowrap">
                        {u.subUnits.length} mục con
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setUnitsList(prev => prev.filter((_, i) => i !== idx))}
                      className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                      title="Xóa bài học"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Optional Links & Upload */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Đường dẫn tài liệu online (Tùy chọn)
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 outline-none focus:border-sky-400 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Tải lên tệp sách PDF (Tùy chọn)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept=".pdf,.doc,.docx,.epub,.ppt,.pptx"
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="text-xs h-9 py-1 px-3 w-full border-dashed rounded-xl truncate flex items-center justify-center gap-1.5"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <FileText className="w-3.5 h-3.5 text-sky-600" />
                    {uploadedFile ? uploadedFile.name : 'Chọn file sách'}
                  </Button>
                  {uploadedFile && (
                    <button
                      type="button"
                      onClick={() => setUploadedFile(null)}
                      className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Save to Reusable Library Checkbox */}
            <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-2xl p-3.5 flex items-start gap-3">
              <input
                type="checkbox"
                id="saveAsTemplateCheckbox"
                checked={saveAsTemplate}
                onChange={(e) => setSaveAsTemplate(e.target.checked)}
                className="w-4 h-4 rounded mt-0.5 text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
              />
              <label htmlFor="saveAsTemplateCheckbox" className="text-xs text-slate-700 cursor-pointer select-none">
                <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <BookmarkPlus className="w-3.5 h-3.5 text-emerald-600" />
                  Lưu vào Thư Viện Mẫu (Tái sử dụng cho các học viên khác)
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Sau khi lưu, giáo trình này sẽ xuất hiện trong tab <strong>"Thư Viện Đã Lưu"</strong> để bạn chọn ngay cho các bạn học viên khác mà không cần nhập hoặc nhờ AI tạo lại.
                </p>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={onClose} className="rounded-xl text-xs">
                Hủy bỏ
              </Button>
              <Button
                type="button"
                onClick={handleSubmitCustom}
                className="bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold px-6 shadow-sm"
              >
                Tạo Giáo Trình & Áp Dụng
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
