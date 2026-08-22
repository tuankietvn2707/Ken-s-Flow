import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, Plus, Search, Filter, Sparkles, Upload, FileText, 
  ExternalLink, Share2, Users, Trash2, Edit3, Eye, Check, X,
  Bookmark, ChevronRight, ArrowLeft, ArrowUpRight, GraduationCap,
  Layers, Download, RefreshCw, Star, Tag, FolderOpen
} from 'lucide-react';
import { TeachingMaterial, Student, ClassSession, FlipbookPage, FlipbookFillableField } from '../../types';
import { getAllTeachingMaterials, saveTeachingMaterial, deleteTeachingMaterial } from './materialsStorage';
import { convertPdfToPages, autoGenerateTableOfContents } from './pdfHelper';
import { FlipbookViewer } from './FlipbookViewer';
import { toast } from 'sonner';

interface CurriculumMaterialManagerProps {
  students?: Student[];
  classes?: ClassSession[];
  onBackToApp?: () => void;
  initialMaterialId?: string | null;
  standalone?: boolean;
}

export const CurriculumMaterialManager: React.FC<CurriculumMaterialManagerProps> = ({
  students = [],
  classes = [],
  onBackToApp,
  initialMaterialId = null,
  standalone = false
}) => {
  const [materials, setMaterials] = useState<TeachingMaterial[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedMaterial, setSelectedMaterial] = useState<TeachingMaterial | null>(null);
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  
  // Upload & Edit Modal
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);
  const [editingMaterial, setEditingMaterial] = useState<TeachingMaterial | null>(null);
  const [isProcessingPdf, setIsProcessingPdf] = useState<boolean>(false);
  const [pdfProgress, setPdfProgress] = useState<{ current: number; total: number; percent: number; statusText?: string } | null>(null);
  const [pageAspectRatio, setPageAspectRatio] = useState<number | undefined>(undefined);
  const [extractedToc, setExtractedToc] = useState<any[]>([]);
  const [pageRangeMode, setPageRangeMode] = useState<'all' | 'custom'>('all');
  const [customStartPage, setCustomStartPage] = useState<number>(1);
  const [customEndPage, setCustomEndPage] = useState<number>(50);

  // Form inputs
  const [formTitle, setFormTitle] = useState<string>('');
  const [formSubject, setFormSubject] = useState<string>('Toán học');
  const [formGradeLevel, setFormGradeLevel] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formAuthor, setFormAuthor] = useState<string>('');
  const [formCoverColor, setFormCoverColor] = useState<string>('#0284c7');
  const [formTags, setFormTags] = useState<string>('');
  const [formAssignedStudents, setFormAssignedStudents] = useState<string[]>([]);
  const [formPages, setFormPages] = useState<FlipbookPage[]>([]);
  const [formFillableFields, setFormFillableFields] = useState<FlipbookFillableField[]>([]);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');

  // Assign Student Modal
  const [assigningMaterial, setAssigningMaterial] = useState<TeachingMaterial | null>(null);

  // Load materials
  const loadMaterials = async () => {
    setLoading(true);
    try {
      const data = await getAllTeachingMaterials();
      setMaterials(data);
      if (initialMaterialId) {
        const target = data.find(m => m.id === initialMaterialId);
        if (target) setSelectedMaterial(target);
      }
    } catch (e) {
      console.error('Error loading materials:', e);
      toast.error('Không thể tải danh sách giáo trình');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMaterials();
  }, [initialMaterialId]);

  // Handle PDF file upload
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const detectedTitle = !formTitle ? file.name.replace(/\.[^/.]+$/, '') : formTitle;

    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      setIsProcessingPdf(true);
      setPdfProgress({ current: 0, total: 100, percent: 0, statusText: 'Đang đọc và giải mã toàn bộ tệp PDF mới...' });
      
      try {
        const result = await convertPdfToPages(file, {
          startPage: pageRangeMode === 'custom' ? Math.max(1, customStartPage) : 1,
          endPage: pageRangeMode === 'custom' ? Math.max(customStartPage, customEndPage) : undefined,
          onProgress: (progress) => {
            setPdfProgress(progress);
          }
        });

        if (!result.pages || result.pages.length === 0) {
          throw new Error('Không tìm thấy trang nào hợp lệ trong tệp PDF');
        }

        const convertedPages: FlipbookPage[] = result.pages.map(p => ({
          pageNumber: p.pageNumber,
          title: `Trang ${p.pageNumber}`,
          imageUrl: p.imageUrl,
          textContent: p.textContent || '',
          width: p.width,
          height: p.height,
          aspectRatio: p.aspectRatio,
          fillableFields: []
        }));

        // Reset all fields to 100% fresh brand new state
        setFormPages(convertedPages);
        setFormFillableFields([]);
        setPageAspectRatio(result.pageAspectRatio);
        setUploadedFileName(file.name);
        if (!formTitle || formTitle === 'Giáo trình mới') {
          setFormTitle(detectedTitle);
        }

        if (result.toc && result.toc.length > 0) {
          setExtractedToc(result.toc);
        } else {
          setExtractedToc([]);
        }
        toast.success(`Đã nạp toàn bộ ${convertedPages.length} trang sách mới tinh 100%!`);
      } catch (err: any) {
        console.error('PDF parsing error:', err);
        setUploadedFileName('');
        toast.error(`Lỗi đọc file PDF: ${err.message || 'Vui lòng kiểm tra lại'}`);
      } finally {
        setIsProcessingPdf(false);
        setPdfProgress(null);
        e.target.value = '';
      }
    } else if (file.type.startsWith('image/')) {
      // Single image cover/page
      const reader = new FileReader();
      reader.onload = () => {
        const imgUrl = reader.result as string;
        setFormPages([
          { pageNumber: 1, title: 'Trang bìa & Nội dung', imageUrl: imgUrl, fillableFields: [] }
        ]);
        setFormFillableFields([]);
        setExtractedToc([]);
        setUploadedFileName(file.name);
        if (!formTitle) {
          setFormTitle(detectedTitle);
        }
        toast.success('Đã tải ảnh trang sách mới thành công');
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    } else {
      toast.error('Vui lòng chọn tệp định dạng PDF hoặc hình ảnh');
      e.target.value = '';
    }
  };

  // Open Add/Edit Modal
  const openUploadModal = (materialToEdit?: TeachingMaterial) => {
    if (materialToEdit) {
      setEditingMaterial(materialToEdit);
      setFormTitle(materialToEdit.title);
      setFormSubject(materialToEdit.subject);
      setFormGradeLevel(materialToEdit.gradeLevel || '');
      setFormDescription(materialToEdit.description || '');
      setFormAuthor(materialToEdit.author || '');
      setFormCoverColor(materialToEdit.coverColor || '#0284c7');
      setFormTags((materialToEdit.tags || []).join(', '));
      setFormAssignedStudents(materialToEdit.assignedStudentIds || []);
      setFormPages(materialToEdit.pages || []);
      setFormFillableFields(materialToEdit.fillableFields || []);
      setPageAspectRatio(materialToEdit.pageAspectRatio);
      setUploadedFileName(materialToEdit.originalFileName || '');
      setExtractedToc(materialToEdit.toc || []);
    } else {
      setEditingMaterial(null);
      setFormTitle('');
      setFormSubject('Toán học');
      setFormGradeLevel('');
      setFormDescription('');
      setFormAuthor('');
      setFormCoverColor('#0284c7');
      setFormTags('');
      setFormAssignedStudents([]);
      setFormFillableFields([]);
      setPageAspectRatio(undefined);
      setExtractedToc([]);
      // Default 2 sample draft pages
      setFormPages([
        {
          pageNumber: 1,
          title: 'Bài 1: Giới thiệu & Khởi động',
          textContent: 'I. MỤC TIÊU BÀI HỌC\n1. Nắm vững kiến thức nền tảng và phương pháp tư duy.\n2. Thực hành các dạng bài tập điển hình.\n\nII. NỘI DUNG BÀI GIẢNG\nGiáo viên ghi chú nội dung giảng dạy tại đây...'
        },
        {
          pageNumber: 2,
          title: 'Bài tập áp dụng & Lời giải',
          textContent: 'III. CÂU HỎI & BÀI TẬP RÈN LUYỆN\nBài 1: Áp dụng công thức và tính toán nhanh.\nBài 2: Phân tích các bước suy luận logic.'
        }
      ]);
      setUploadedFileName('');
    }
    setIsUploadModalOpen(true);
  };

  // Save Material
  const handleSaveMaterial = async () => {
    if (!formTitle.trim()) {
      toast.error('Vui lòng nhập tên giáo trình');
      return;
    }

    const tagsArray = formTags.split(',').map(t => t.trim()).filter(Boolean);

    // Generate fresh ID with timestamp & random token to prevent collisions with deleted files
    const freshId = `mat-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const targetId = editingMaterial ? editingMaterial.id : freshId;

    const newMaterial: TeachingMaterial = {
      id: targetId,
      title: formTitle.trim(),
      subject: formSubject,
      gradeLevel: formGradeLevel.trim() || undefined,
      description: formDescription.trim() || undefined,
      author: formAuthor.trim() || undefined,
      coverColor: formCoverColor,
      pageAspectRatio: pageAspectRatio || editingMaterial?.pageAspectRatio || 0.707,
      totalPages: Math.max(formPages.length, 1),
      pages: formPages.length > 0 ? formPages : [{ pageNumber: 1, title: 'Trang 1', textContent: 'Nội dung bài học' }],
      toc: (extractedToc && extractedToc.length > 0 ? extractedToc : (editingMaterial?.toc && !uploadedFileName ? editingMaterial.toc : [])) || formPages.map(p => ({
        id: `toc-${p.pageNumber}`,
        title: p.title || `Trang ${p.pageNumber}`,
        pageNumber: p.pageNumber,
        level: 1
      })),
      bookmarks: editingMaterial && !uploadedFileName ? (editingMaterial.bookmarks || []) : [],
      annotations: editingMaterial && !uploadedFileName ? (editingMaterial.annotations || []) : [],
      fillableFields: formFillableFields,
      assignedStudentIds: formAssignedStudents,
      tags: tagsArray,
      originalFileName: uploadedFileName || undefined,
      lastReadPage: 1,
      createdAt: editingMaterial ? editingMaterial.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isPreset: false
    };

    try {
      await saveTeachingMaterial(newMaterial);
      await loadMaterials();
      setIsUploadModalOpen(false);
      toast.success(editingMaterial ? 'Đã cập nhật giáo trình' : 'Đã thêm giáo trình mới vào thư viện!');
    } catch (e) {
      console.error('Error saving material:', e);
      toast.error('Lỗi khi lưu giáo trình');
    }
  };

  // Delete Material
  const handleDeleteMaterial = async (id: string, title: string) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa giáo trình "${title}" khỏi thư viện?`)) return;
    try {
      await deleteTeachingMaterial(id);
      await loadMaterials();
      if (selectedMaterial?.id === id) setSelectedMaterial(null);
      toast.success('Đã xóa giáo trình');
    } catch (e) {
      toast.error('Lỗi khi xóa giáo trình');
    }
  };

  // Assign Student to Material
  const handleToggleAssignStudent = async (studentId: string) => {
    if (!assigningMaterial) return;
    const currentList = assigningMaterial.assignedStudentIds || [];
    const updatedList = currentList.includes(studentId)
      ? currentList.filter(id => id !== studentId)
      : [...currentList, studentId];

    const updatedMat = { ...assigningMaterial, assignedStudentIds: updatedList };
    setAssigningMaterial(updatedMat);
    await saveTeachingMaterial(updatedMat);
    await loadMaterials();
    toast.success('Đã cập nhật danh sách học sinh được giao sách');
  };

  // Copy shareable independent link
  const handleCopyLink = (materialId: string) => {
    const origin = window.location.origin;
    const shareUrl = `${origin}/materials?bookId=${materialId}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      toast.success('Đã sao chép liên kết giáo trình độc lập!', {
        description: shareUrl
      });
    }).catch(() => {
      toast.info(`Link giáo trình: ${shareUrl}`);
    });
  };

  // Open standalone view in new window/tab
  const handleOpenStandaloneTab = (materialId: string) => {
    const origin = window.location.origin;
    window.open(`${origin}/materials?bookId=${materialId}`, '_blank');
  };

  // Filtered materials
  const filteredMaterials = materials.filter(m => {
    const matchesSearch = m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.subject || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.tags || []).some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesSubject = selectedSubject === 'all' || m.subject.toLowerCase() === selectedSubject.toLowerCase();

    return matchesSearch && matchesSubject;
  });

  // Extract unique subjects
  const allSubjects = ['all', ...Array.from(new Set(materials.map(m => m.subject)))];

  // If a material is currently being read in FlipbookViewer
  if (selectedMaterial) {
    return (
      <FlipbookViewer
        material={selectedMaterial}
        students={students}
        classes={classes}
        onBack={() => setSelectedMaterial(null)}
        onUpdateMaterial={(updated) => {
          setSelectedMaterial(updated);
          loadMaterials();
        }}
        standalone={standalone}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans pb-16 relative z-0">
      {/* Background Ambient Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-gradient-to-b from-sky-400/15 via-indigo-400/10 to-transparent rounded-full pointer-events-none -z-10 blur-3xl" />

      {/* TOP NAVBAR */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-slate-200/80 px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          {onBackToApp && (
            <button
              onClick={onBackToApp}
              className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 font-black text-xs sm:text-sm border-2 border-slate-200 border-b-[4px] border-b-slate-300 active:border-b-[2px] active:translate-y-[2px] shadow-xs transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Về TutorFlow</span>
            </button>
          )}

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-sky-500/25">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                  Thư Viện Giáo Trình & Sách Lật 3D
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-sky-100 text-sky-700 border border-sky-200">
                  FlipBuilder
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Tải lên PDF, soạn bài giảng trực quan và trình chiếu lật sách khi giảng dạy
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => openUploadModal()}
            className="flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white text-xs sm:text-sm font-black shadow-lg shadow-sky-500/20 border-2 border-sky-600 border-b-[4px] border-b-sky-700 active:border-b-[2px] active:translate-y-[2px] transition-all cursor-pointer select-none"
          >
            <Plus className="w-4 h-4" />
            <span>Tải lên Giáo Trình</span>
          </button>
        </div>
      </header>

      {/* HERO STATS OVERVIEW */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <div className="p-5 rounded-2xl sm:rounded-3xl bg-white/85 backdrop-blur-md border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
              <span>Tổng Giáo Trình</span>
              <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">{materials.length}</div>
            <span className="text-[11px] text-sky-600 font-semibold mt-1">Sách & Tài liệu sẵn sàng</span>
          </div>

          <div className="p-5 rounded-2xl sm:rounded-3xl bg-white/85 backdrop-blur-md border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
              <span>Tổng Trang Sách</span>
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">
              {materials.reduce((sum, m) => sum + (m.totalPages || m.pages?.length || 0), 0)}
            </div>
            <span className="text-[11px] text-indigo-600 font-semibold mt-1">Trang bài giảng điện tử</span>
          </div>

          <div className="p-5 rounded-2xl sm:rounded-3xl bg-white/85 backdrop-blur-md border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
              <span>Môn Học Đã Soạn</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">
              {new Set(materials.map(m => m.subject)).size}
            </div>
            <span className="text-[11px] text-emerald-600 font-semibold mt-1">Toán, Anh, KHTN...</span>
          </div>

          <div className="p-5 rounded-2xl sm:rounded-3xl bg-white/85 backdrop-blur-md border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
              <span>Học Sinh Gán Sách</span>
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">
              {new Set(materials.flatMap(m => m.assignedStudentIds || [])).size}
            </div>
            <span className="text-[11px] text-purple-600 font-semibold mt-1">Học sinh theo dõi giáo trình</span>
          </div>
        </div>

        {/* SEARCH & SUBJECT FILTERS */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm giáo trình, từ khóa, tag..."
              className="w-full bg-white border border-slate-200/90 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none shadow-xs"
            />
          </div>

          {/* Subject Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            {allSubjects.map(sub => (
              <button
                key={sub}
                onClick={() => setSelectedSubject(sub)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${selectedSubject === sub ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20 border border-sky-500' : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80 hover:bg-slate-50'}`}
              >
                {sub === 'all' ? 'Tất cả môn' : sub}
              </button>
            ))}
          </div>
        </div>

        {/* MATERIAL CARDS GRID */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-10 h-10 rounded-full border-3 border-sky-500 border-t-transparent animate-spin" />
            <span className="text-sm text-slate-500 font-medium">Đang tải thư viện giáo trình...</span>
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-3xl border border-dashed border-slate-200 p-8 shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4 text-slate-400">
              <FolderOpen className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Chưa tìm thấy giáo trình phù hợp</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mb-6">
              Bạn có thể tải lên file PDF tài liệu dạy học hoặc tạo giáo trình mới để bắt đầu sử dụng trình lật sách Flipbook.
            </p>
            <button
              onClick={() => openUploadModal()}
              className="px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-black shadow-lg shadow-sky-500/20 border-2 border-sky-600 border-b-[4px] border-b-sky-700 active:border-b-[2px] active:translate-y-[2px] cursor-pointer"
            >
              + Tải lên giáo trình đầu tiên
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMaterials.map(mat => {
              const assignedCount = (mat.assignedStudentIds || []).length;
              return (
                <motion.div
                  key={mat.id}
                  whileHover={{ y: -6 }}
                  className="group bg-white rounded-3xl border border-slate-200/80 hover:border-sky-300 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col justify-between"
                >
                  {/* TOP COVER CARD WITH 3D EFFECT */}
                  <div 
                    className="p-6 relative overflow-hidden flex flex-col justify-between min-h-[190px]"
                    style={{
                      background: `linear-gradient(135deg, ${mat.coverColor || '#0284c7'} 0%, #0f172a 100%)`
                    }}
                  >
                    {/* Spine Shadow Effect */}
                    <div className="absolute left-0 inset-y-0 w-3 bg-black/40 blur-[1px]" />
                    <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />

                    <div className="flex items-start justify-between relative z-10">
                      <span className="px-2.5 py-1 rounded-xl bg-black/40 backdrop-blur-md text-[11px] font-black text-white/90 border border-white/15">
                        {mat.subject}
                      </span>

                      {mat.isPreset && (
                        <span className="px-2 py-0.5 rounded-lg bg-amber-500/30 text-amber-300 text-[10px] font-black border border-amber-400/40 flex items-center gap-1">
                          <Star className="w-3 h-3 fill-amber-300" />
                          Giáo trình mẫu
                        </span>
                      )}
                    </div>

                    <div className="relative z-10 mt-4">
                      <h3 className="text-lg font-black text-white line-clamp-2 leading-tight drop-shadow-md">
                        {mat.title}
                      </h3>
                      {mat.gradeLevel && (
                        <p className="text-xs text-white/80 font-medium mt-1">
                          {mat.gradeLevel}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-white/70 font-semibold relative z-10 pt-2 border-t border-white/10 mt-3">
                      <span>{mat.totalPages || mat.pages?.length || 1} trang sách</span>
                      {mat.author && <span>Tác giả: {mat.author}</span>}
                    </div>
                  </div>

                  {/* BOTTOM INFO & ACTION BUTTONS */}
                  <div className="p-5 flex-1 flex flex-col justify-between bg-white space-y-4">
                    {mat.description && (
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {mat.description}
                      </p>
                    )}

                    {/* Tags */}
                    {mat.tags && mat.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {mat.tags.map((tag, i) => (
                          <span key={i} className="px-2 py-0.5 rounded-lg bg-slate-100 text-[10px] font-bold text-slate-600 border border-slate-200/50">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Assigned Students */}
                    <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-sky-500" />
                        <span className="font-medium">{assignedCount > 0 ? `Đã gán cho ${assignedCount} học sinh` : 'Chưa gán học sinh'}</span>
                      </div>
                      <button
                        onClick={() => setAssigningMaterial(mat)}
                        className="text-[11px] text-sky-600 hover:text-sky-800 font-bold hover:underline cursor-pointer"
                      >
                        + Gán học sinh
                      </button>
                    </div>

                    {/* MAIN ACTIONS */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={() => setSelectedMaterial(mat)}
                        className="col-span-2 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 border-2 border-b-[4px] border-b-indigo-700 active:border-b-[2px] active:translate-y-[2px] shadow-sm transition-all cursor-pointer select-none"
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>Mở Trình Lật Sách 3D</span>
                      </button>

                      <button
                        onClick={() => handleCopyLink(mat.id)}
                        className="py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-200 transition-all cursor-pointer"
                        title="Sao chép link độc lập"
                      >
                        <Share2 className="w-3.5 h-3.5 text-sky-600" />
                        <span>Sao chép Link</span>
                      </button>

                      <button
                        onClick={() => handleOpenStandaloneTab(mat.id)}
                        className="py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-200 transition-all cursor-pointer"
                        title="Mở tab mới độc lập"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Tab mới</span>
                      </button>
                    </div>

                    {/* SECONDARY ROW (EDIT & DELETE) */}
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        onClick={() => openUploadModal(mat)}
                        className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg text-xs cursor-pointer"
                        title="Chỉnh sửa thông tin"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {!mat.isPreset && (
                        <button
                          onClick={() => handleDeleteMaterial(mat.id, mat.title)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg text-xs cursor-pointer"
                          title="Xóa giáo trình"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* FOOTER */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-8 mt-16 pt-6 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-slate-500">
        <p>© 2026 TutorFlow. Hệ thống Quản lý Giáo trình & Trình lật sách 3D FlipBuilder.</p>
        <div className="flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200 rounded-full select-none shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Version v1.11.4</span>
        </div>
      </footer>

      {/* UPLOAD & EDIT MATERIAL MODAL */}
      <AnimatePresence>
        {isUploadModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 my-8 text-slate-900"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center font-bold">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900">
                      {editingMaterial ? 'Chỉnh sửa Giáo trình' : 'Tải lên & Soạn Giáo trình Mới'}
                    </h3>
                    <p className="text-xs text-slate-500">Tự động chuyển đổi PDF thành các trang lật sách 3D tương tác</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsUploadModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* PDF FILE UPLOAD DROPZONE & RANGE OPTION */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Tệp Giáo Trình (PDF hoặc Hình ảnh):</label>
                  <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl text-[11px] font-semibold text-slate-600">
                    <button
                      type="button"
                      onClick={() => setPageRangeMode('all')}
                      className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${pageRangeMode === 'all' ? 'bg-white text-sky-600 shadow-xs font-bold' : 'hover:text-slate-900'}`}
                    >
                      Toàn bộ sách (Không giới hạn)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPageRangeMode('custom')}
                      className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${pageRangeMode === 'custom' ? 'bg-white text-sky-600 shadow-xs font-bold' : 'hover:text-slate-900'}`}
                    >
                      Khoảng trang tùy chọn
                    </button>
                  </div>
                </div>

                {pageRangeMode === 'custom' && (
                  <div className="flex flex-wrap items-center gap-2 text-xs bg-amber-50 border border-amber-200/80 rounded-xl px-3.5 py-2.5 text-amber-900">
                    <span>Trích xuất từ trang:</span>
                    <input
                      type="number"
                      min={1}
                      value={customStartPage}
                      onChange={(e) => setCustomStartPage(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-16 bg-white border border-amber-300 rounded-lg px-2 py-1 text-xs font-bold text-center outline-none"
                    />
                    <span>đến trang:</span>
                    <input
                      type="number"
                      min={customStartPage}
                      value={customEndPage}
                      onChange={(e) => setCustomEndPage(Math.max(customStartPage, parseInt(e.target.value) || customStartPage))}
                      className="w-16 bg-white border border-amber-300 rounded-lg px-2 py-1 text-xs font-bold text-center outline-none"
                    />
                    <span className="text-[11px] text-amber-700 font-medium">(Ví dụ: trích xuất riêng 1 chương bài giảng)</span>
                  </div>
                )}

                <div className="relative border-2 border-dashed border-slate-300 hover:border-sky-500 rounded-2xl p-6 text-center bg-sky-50/30 transition-colors">
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    onChange={handlePdfUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    disabled={isProcessingPdf}
                  />
                  {isProcessingPdf ? (
                    <div className="flex flex-col items-center justify-center space-y-2 py-2">
                      <div className="w-9 h-9 rounded-full border-3 border-sky-500 border-t-transparent animate-spin" />
                      <span className="text-xs font-bold text-sky-700">
                        {pdfProgress?.statusText || (pdfProgress ? `Đang xử lý trang ${pdfProgress.current}/${pdfProgress.total} (${pdfProgress.percent}%)` : 'Đang mở tệp PDF...')}
                      </span>
                      {pdfProgress && (
                        <div className="w-56 bg-slate-200 rounded-full h-2 overflow-hidden shadow-inner">
                          <div 
                            className="bg-sky-500 h-full rounded-full transition-all duration-150"
                            style={{ width: `${pdfProgress.percent}%` }}
                          />
                        </div>
                      )}
                      <span className="text-[10px] text-slate-500">Đang tối ưu hóa trang sách cho trải nghiệm lật 3D mượt mà</span>
                    </div>
                  ) : uploadedFileName && formPages.length > 0 ? (
                    <div className="flex flex-col items-center justify-center gap-1.5 text-emerald-600 text-xs font-bold">
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4" />
                        <span>Đã nạp toàn bộ {formPages.length} trang sách thành công!</span>
                      </div>
                      <span className="text-[11px] text-slate-500 font-normal">Tệp: {uploadedFileName} • Tỷ lệ trang đã chuẩn hóa tự nhiên</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center space-y-1">
                      <Upload className="w-8 h-8 text-sky-500 mb-1" />
                      <span className="text-xs font-bold text-slate-800">Kéo thả file PDF toàn bộ sách vào đây hoặc Nhấn để tải lên</span>
                      <span className="text-[11px] text-slate-500">Tự động nhận diện toàn bộ các trang sách không giới hạn</span>
                    </div>
                  )}
                </div>
              </div>

              {/* FORM FIELDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Tên giáo trình / Tên sách <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="VD: Toán Tư Duy Lớp 9 - Ôn Thi Vào 10"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Môn học</label>
                  <select
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                  >
                    <option value="Toán học">Toán học</option>
                    <option value="Tiếng Anh">Tiếng Anh</option>
                    <option value="Vật lý">Vật lý</option>
                    <option value="Hóa học">Hóa học</option>
                    <option value="Khoa học Tự nhiên">Khoa học Tự nhiên</option>
                    <option value="Ngữ văn">Ngữ văn</option>
                    <option value="Tin học">Tin học</option>
                    <option value="Luyện thi">Luyện thi</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Cấp độ / Lớp</label>
                  <input
                    type="text"
                    value={formGradeLevel}
                    onChange={(e) => setFormGradeLevel(e.target.value)}
                    placeholder="VD: Lớp 9, IELTS 6.5, Tiểu học..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Màu bìa sách</label>
                  <div className="flex items-center gap-2 pt-1">
                    {['#0284c7', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#334155'].map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setFormCoverColor(c)}
                        className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${formCoverColor === c ? 'scale-125 ring-2 ring-slate-800 shadow-sm' : 'opacity-70 hover:opacity-100'}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Thẻ từ khóa (phân cách bằng dấu phẩy)</label>
                  <input
                    type="text"
                    value={formTags}
                    onChange={(e) => setFormTags(e.target.value)}
                    placeholder="Toán 9, Vào 10, Hình học..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Mô tả giáo trình</label>
                  <textarea
                    rows={2}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Mô tả tóm tắt nội dung trọng tâm của giáo trình..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none"
                  />
                </div>
              </div>

              {/* FOOTER ACTIONS */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleSaveMaterial}
                  disabled={isProcessingPdf}
                  className="px-6 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white font-black text-xs border-2 border-sky-600 border-b-[4px] border-b-sky-700 active:border-b-[2px] active:translate-y-[2px] shadow-lg shadow-sky-500/25 cursor-pointer disabled:opacity-50"
                >
                  {editingMaterial ? 'Lưu Thay Đổi' : 'Tạo & Lưu Vào Thư Viện'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ASSIGN STUDENT MODAL */}
      <AnimatePresence>
        {assigningMaterial && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white border border-slate-100 rounded-3xl p-6 shadow-2xl space-y-4 text-slate-900"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-sky-600" />
                  <h3 className="font-bold text-slate-900 text-sm">
                    Gán giáo trình cho học sinh
                  </h3>
                </div>
                <button 
                  onClick={() => setAssigningMaterial(null)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs text-slate-500">
                Sách: <strong className="text-slate-900">{assigningMaterial.title}</strong>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                {students.length > 0 ? (
                  students.map(st => {
                    const isAssigned = (assigningMaterial.assignedStudentIds || []).includes(st.id);
                    return (
                      <button
                        key={st.id}
                        onClick={() => handleToggleAssignStudent(st.id)}
                        className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${isAssigned ? 'bg-sky-50 border-sky-300 text-sky-950 shadow-xs' : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
                      >
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-900">{st.name}</span>
                          <span className="text-[11px] text-slate-500">{st.currentLevel || st.goal || 'Học viên'}</span>
                        </div>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center ${isAssigned ? 'bg-sky-500 text-white' : 'border border-slate-300'}`}>
                          {isAssigned && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="text-center py-6 text-xs text-slate-500">
                    Chưa có học sinh nào trong danh sách. Vui lòng thêm học sinh ở mục Students Management.
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setAssigningMaterial(null)}
                  className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold border-2 border-sky-600 border-b-[3px] border-b-sky-700 active:translate-y-0.5 cursor-pointer shadow-xs"
                >
                  Xong
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
