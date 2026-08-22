import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence, Variants } from 'motion/react';
import { 
  BookOpen, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  Maximize2, Minimize2, ZoomIn, ZoomOut, RotateCcw, PenTool, Highlighter,
  Eraser, Bookmark, BookmarkCheck, List, Sparkles, Volume2, VolumeX,
  Share2, ArrowLeft, Play, Pause, Search, Eye, Download, Printer,
  FileText, MessageSquare, Check, X, Layers, Lightbulb, HelpCircle,
  MousePointer, Palette, Trash2, Sliders, ExternalLink, Edit3, 
  CheckCircle2, Plus, Sparkle, RefreshCw, CornerUpRight, AlertCircle, FileCheck,
  Timer, Award, Star, Dices, Users, Move, EyeOff, StickyNote, Camera, Copy,
  Volume1, LayoutGrid, Folder, FolderOpen, ChevronDown, ChevronUp
} from 'lucide-react';
import { TeachingMaterial, FlipbookPage, FlipbookAnnotation, FlipbookBookmark, Student, ClassSession, FlipbookFillableField, FlipbookTOCItem } from '../../types';
import { saveTeachingMaterial } from './materialsStorage';
import { autoGenerateTableOfContents, generateAiTableOfContents, convertPdfToPages } from './pdfHelper';
import { 
  TeachingTimerModal, 
  RandomStudentPickerModal, 
  RewardScoresModal, 
  ReadingRulerOverlay, 
  ClassroomCurtainOverlay, 
  WhiteboardModal, 
  TextToSpeechModal, 
  DiceAndTeamsModal, 
  StickyNotesLayer, 
  PageStickyNote,
  playAlertChime
} from './TeachingTools';
import { toast } from 'sonner';

// Smooth, Soft Fade In-Out & Gentle Easing (Anti-eye-strain & Ultra-Comfortable)
const pageFadeSwipeVariants: Variants = {
  initial: (dir: 'next' | 'prev') => ({
    opacity: 0,
    x: dir === 'next' ? 24 : -24,
    scale: 0.992,
  }),
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { 
      duration: 0.44, 
      ease: [0.25, 1, 0.5, 1] 
    }
  },
  exit: (dir: 'next' | 'prev') => ({
    opacity: 0,
    x: dir === 'next' ? -24 : 24,
    scale: 0.992,
    transition: { 
      duration: 0.32, 
      ease: [0.25, 1, 0.5, 1] 
    }
  })
};

interface FlipbookViewerProps {
  material: TeachingMaterial;
  students?: Student[];
  classes?: ClassSession[];
  onBack?: () => void;
  onUpdateMaterial?: (updated: TeachingMaterial) => void;
  standalone?: boolean;
}

// Synthesized Realistic Paper Turn Sound using Web Audio API
function playPageFlipSound() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    
    // Create soft noise buffer for paper rustle
    const bufferSize = Math.round(ctx.sampleRate * 0.14); // 140ms
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      // Natural pink noise rustle decay
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    
    // Filter to simulate page swoosh frequency sweep
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(350, ctx.currentTime + 0.14);
    filter.Q.setValueAtTime(1.8, ctx.currentTime);
    
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + 0.14);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    
    noise.start();
  } catch (e) {
    // Silent fallback if audio context restricted by user policy
  }
}

export const FlipbookViewer: React.FC<FlipbookViewerProps> = ({
  material,
  students = [],
  classes = [],
  onBack,
  onUpdateMaterial,
  standalone = false
}) => {
  const [currentPage, setCurrentPage] = useState<number>(material.lastReadPage || 1);
  const [viewMode, setViewMode] = useState<'double' | 'single'>('double');
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  
  // Sidebars & Drawers
  const [activeSidebar, setActiveSidebar] = useState<'toc' | 'bookmarks' | 'thumbnails' | 'ai' | 'notes' | 'blanksList' | null>(null);
  const [tocSearchQuery, setTocSearchQuery] = useState<string>('');
  
  // 1. FILL-IN-THE-BLANKS (CHẾ ĐỘ ĐIỀN Ô TRỐNG GỌN GÀNG)
  const [fillModeActive, setFillModeActive] = useState<boolean>(false);
  const [fillableFields, setFillableFields] = useState<FlipbookFillableField[]>(
    material.fillableFields || 
    material.pages.flatMap(p => p.fillableFields || []) || 
    []
  );
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [isReloadingPdf, setIsReloadingPdf] = useState<boolean>(false);
  const reloadPdfInputRef = useRef<HTMLInputElement>(null);

  // 2. TEACHING UTILITY SUITE STATES (10+ CHỨC NĂNG SƯ PHẠM)
  const [isToolsMenuOpen, setIsToolsMenuOpen] = useState<boolean>(false);
  const [isTimerOpen, setIsTimerOpen] = useState<boolean>(false);
  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(false);
  const [isScoresOpen, setIsScoresOpen] = useState<boolean>(false);
  const [isWhiteboardOpen, setIsWhiteboardOpen] = useState<boolean>(false);
  const [isTtsOpen, setIsTtsOpen] = useState<boolean>(false);
  const [isDiceTeamsOpen, setIsDiceTeamsOpen] = useState<boolean>(false);
  const [isReadingRulerActive, setIsReadingRulerActive] = useState<boolean>(false);
  const [isCurtainActive, setIsCurtainActive] = useState<boolean>(false);
  const [isMagnifierActive, setIsMagnifierActive] = useState<boolean>(false);
  const [magnifierPos, setMagnifierPos] = useState<{ x: number; y: number; visible: boolean }>({ x: 0, y: 0, visible: false });
  const [stickyNotes, setStickyNotes] = useState<PageStickyNote[]>(
    material.stickyNotes || 
    (material as any).pageNotes || 
    []
  );
  
  // Table of Contents State
  const [currentToc, setCurrentToc] = useState<FlipbookTOCItem[]>(material.toc || []);
  const [isAddingTocItem, setIsAddingTocItem] = useState<boolean>(false);
  const [newTocTitle, setNewTocTitle] = useState<string>('');
  const [newTocPage, setNewTocPage] = useState<number>(currentPage);
  const [newTocLevel, setNewTocLevel] = useState<number>(1);

  // Teaching Annotation Tools
  const [activeTool, setActiveTool] = useState<'cursor' | 'pen' | 'highlighter' | 'eraser' | 'laser' | 'sticky'>('cursor');
  const [penColor, setPenColor] = useState<string>('#ef4444'); // Crimson red default
  const [penSize, setPenSize] = useState<number>(3);
  const [annotations, setAnnotations] = useState<FlipbookAnnotation[]>(material.annotations || []);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [currentStroke, setCurrentStroke] = useState<number[]>([]);
  
  // Laser Pointer Coordinates
  const [laserPos, setLaserPos] = useState<{ x: number; y: number; visible: boolean }>({ x: 0, y: 0, visible: false });
  
  // Bookmarks & Sticky Notes
  const [bookmarks, setBookmarks] = useState<FlipbookBookmark[]>(material.bookmarks || []);
  const [isAddingBookmark, setIsAddingBookmark] = useState<boolean>(false);
  const [bookmarkLabel, setBookmarkLabel] = useState<string>('');
  
  // Slideshow
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [autoPlayInterval, setAutoPlayInterval] = useState<number>(8); // 8s
  
  // AI Assistant States
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiResponse, setAiResponse] = useState<{ title: string; content: string } | null>(null);
  
  // Flip Animation Direction State
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev'>('next');
  
  const viewerContainerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const totalPages = Math.max(material.totalPages || material.pages?.length || 1, 1);

  // Responsive default view mode
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setViewMode('single');
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Determine current active pages for spread
  const leftPageNum = viewMode === 'double' 
    ? (currentPage % 2 === 0 ? currentPage - 1 : currentPage)
    : currentPage;
  const rightPageNum = viewMode === 'double' ? leftPageNum + 1 : null;

  const leftPageData = material.pages.find(p => p.pageNumber === leftPageNum);
  const rightPageData = rightPageNum ? material.pages.find(p => p.pageNumber === rightPageNum) : null;

  // Active fillable fields for currently visible spread
  const activeSpreadPageNumbers = viewMode === 'double' ? [leftPageNum, rightPageNum].filter(Boolean) : [leftPageNum];
  const currentPageBlanks = fillableFields.filter(f => activeSpreadPageNumbers.includes(f.pageNumber));

  // Auto flip effect
  useEffect(() => {
    let timer: any;
    if (isAutoPlaying) {
      timer = setInterval(() => {
        handleNextPage();
      }, autoPlayInterval * 1000);
    }
    return () => clearInterval(timer);
  }, [isAutoPlaying, autoPlayInterval, currentPage, viewMode, totalPages]);

  // Turn page logic
  const turnToPage = useCallback((targetPage: number) => {
    const clamped = Math.max(1, Math.min(targetPage, totalPages));
    if (clamped === currentPage) return;
    
    setFlipDirection(clamped > currentPage ? 'next' : 'prev');
    setCurrentPage(clamped);
    if (soundEnabled) {
      playAlertChime('paper');
    }
    
    // Save last read page
    const updated = { 
      ...material, 
      lastReadPage: clamped, 
      annotations, 
      bookmarks, 
      stickyNotes,
      fillableFields,
      toc: currentToc 
    };
    saveTeachingMaterial(updated).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial(updated);
  }, [currentPage, totalPages, soundEnabled, material, annotations, bookmarks, fillableFields, currentToc, onUpdateMaterial]);

  const handleNextPage = () => {
    const step = viewMode === 'double' ? 2 : 1;
    if (currentPage + step <= totalPages + 1) {
      turnToPage(currentPage + step);
    } else {
      setIsAutoPlaying(false);
    }
  };

  const handlePrevPage = () => {
    const step = viewMode === 'double' ? 2 : 1;
    if (currentPage - step >= 1) {
      turnToPage(currentPage - step);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        handleNextPage();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handlePrevPage();
      } else if (e.key === 'Home') {
        turnToPage(1);
      } else if (e.key === 'End') {
        turnToPage(totalPages);
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key === 'Escape') {
        if (isFullscreen) toggleFullscreen();
        setActiveSidebar(null);
        setFillModeActive(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage, viewMode, totalPages, isFullscreen]);

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      viewerContainerRef.current?.requestFullscreen().catch(err => {
        toast.error(`Không thể bật toàn màn hình: ${err.message}`);
      });
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(console.warn);
      setIsFullscreen(false);
    }
  };

  // -------------------------------------------------------------
  // FILL-IN-THE-BLANK HANDLERS (COMPACT & DIRECT CLICK-TO-TYPE)
  // -------------------------------------------------------------
  const handleFieldValueChange = (fieldId: string, value: string) => {
    const updated = fillableFields.map(f => f.id === fieldId ? { ...f, value } : f);
    setFillableFields(updated);
    
    // Debounce save material
    const updatedMat = { ...material, fillableFields: updated };
    saveTeachingMaterial(updatedMat).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial(updatedMat);
  };

  const handleCreateCustomBlankOnPage = (pageNum: number, e: React.MouseEvent<HTMLDivElement>) => {
    if (!fillModeActive) return;
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'BUTTON' || target.closest('button')) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(2, Math.min(80, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(2, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));

    const newField: FlipbookFillableField = {
      id: `blank-${pageNum}-${Date.now()}`,
      pageNumber: pageNum,
      x: Math.round(xPct * 10) / 10,
      y: Math.round(yPct * 10) / 10,
      width: 20,
      height: 4.2,
      placeholder: 'Gõ đáp án...',
      label: `Ô ${fillableFields.filter(f => f.pageNumber === pageNum).length + 1}`,
      value: ''
    };

    const updated = [...fillableFields, newField];
    setFillableFields(updated);
    
    const updatedMat = { ...material, fillableFields: updated };
    saveTeachingMaterial(updatedMat);
    if (onUpdateMaterial) onUpdateMaterial(updatedMat);
    toast.success(`Đã tạo ô điền chữ trên trang ${pageNum}! Nhập trực tiếp vào ô.`);
  };

  const handleDeleteBlankField = (fieldId: string) => {
    const filtered = fillableFields.filter(f => f.id !== fieldId);
    setFillableFields(filtered);
    const updatedMat = { ...material, fillableFields: filtered };
    saveTeachingMaterial(updatedMat);
    if (onUpdateMaterial) onUpdateMaterial(updatedMat);
    toast.info('Đã xóa ô điền');
  };

  const handleClearAllBlankFields = () => {
    if (window.confirm('Bạn có chắc chắn muốn xóa toàn bộ các ô điền khuyết trên tài liệu này?')) {
      setFillableFields([]);
      const updatedMat = { ...material, fillableFields: [] };
      saveTeachingMaterial(updatedMat);
      if (onUpdateMaterial) onUpdateMaterial(updatedMat);
      toast.success('Đã xóa sạch tất cả các ô điền');
    }
  };

  const handleClearCurrentPageAnswers = () => {
    const updated = fillableFields.map(f => 
      activeSpreadPageNumbers.includes(f.pageNumber) ? { ...f, value: '' } : f
    );
    setFillableFields(updated);
    const updatedMat = { ...material, fillableFields: updated };
    saveTeachingMaterial(updatedMat);
    if (onUpdateMaterial) onUpdateMaterial(updatedMat);
    toast.success('Đã xóa toàn bộ câu trả lời trên trang này');
  };

  // -------------------------------------------------------------
  // STICKY NOTES & SCREENSHOT UTILITIES
  // -------------------------------------------------------------
  const handleCreateStickyNoteOnPage = (pageNum: number, e?: React.MouseEvent<HTMLDivElement>) => {
    let xPct = 15;
    let yPct = 20;

    if (e) {
      const target = e.target as HTMLElement;
      if (target.tagName === 'TEXTAREA' || target.tagName === 'BUTTON' || target.closest('button') || target.closest('.sticky-note')) return;
      const rect = e.currentTarget.getBoundingClientRect();
      xPct = Math.max(2, Math.min(75, ((e.clientX - rect.left) / rect.width) * 100));
      yPct = Math.max(2, Math.min(80, ((e.clientY - rect.top) / rect.height) * 100));
    } else {
      // Offset if notes already exist on page
      const count = stickyNotes.filter(n => n.pageNumber === pageNum).length;
      xPct = 10 + (count % 3) * 20;
      yPct = 15 + Math.floor(count / 3) * 22;
    }

    const colors: Array<'yellow' | 'green' | 'blue' | 'pink'> = ['yellow', 'green', 'blue', 'pink'];
    const randomColor = colors[stickyNotes.length % colors.length];

    const newNote: PageStickyNote = {
      id: `sticky-${Date.now()}`,
      pageNumber: pageNum,
      x: Math.round(xPct),
      y: Math.round(yPct),
      color: randomColor,
      content: ''
    };

    const updated = [...stickyNotes, newNote];
    setStickyNotes(updated);
    const updatedMat = { ...material, stickyNotes: updated };
    saveTeachingMaterial(updatedMat).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial(updatedMat);

    setActiveTool('cursor');
    playAlertChime('click');
    toast.success(`✨ Đã dán giấy ghi chú trên trang ${pageNum}! Nhập nội dung bài giảng trực tiếp vào giấy.`);
  };

  const handleUpdateStickyNote = (noteId: string, content: string) => {
    const updated = stickyNotes.map(n => n.id === noteId ? { ...n, content } : n);
    setStickyNotes(updated);
    const updatedMat = { ...material, stickyNotes: updated };
    saveTeachingMaterial(updatedMat).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial(updatedMat);
  };

  const handleUpdateStickyNoteColor = (noteId: string, color: 'yellow' | 'green' | 'blue' | 'pink') => {
    const updated = stickyNotes.map(n => n.id === noteId ? { ...n, color } : n);
    setStickyNotes(updated);
    const updatedMat = { ...material, stickyNotes: updated };
    saveTeachingMaterial(updatedMat).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial(updatedMat);
  };

  const handleDeleteStickyNote = (noteId: string) => {
    const updated = stickyNotes.filter(n => n.id !== noteId);
    setStickyNotes(updated);
    const updatedMat = { ...material, stickyNotes: updated };
    saveTeachingMaterial(updatedMat).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial(updatedMat);
    playAlertChime('tick');
    toast.info('Đã gỡ ghi chú');
  };

  // Capture Page Screenshot / Copy to clipboard
  const handleCaptureScreenshot = () => {
    if (leftPageData?.imageUrl) {
      const link = document.createElement('a');
      link.href = leftPageData.imageUrl;
      link.download = `${material.title}-Trang-${leftPageNum}.png`;
      link.click();
      toast.success(`Đã tải ảnh chụp bài giảng trang ${leftPageNum}!`);
    } else {
      toast.info('Trang này sử dụng định dạng văn bản trực tiếp.');
    }
  };

  const handleCopyPageImage = async () => {
    try {
      if (leftPageData?.imageUrl) {
        const response = await fetch(leftPageData.imageUrl);
        const blob = await response.blob();
        await navigator.clipboard.write([
          new ClipboardItem({ [blob.type]: blob })
        ]);
        toast.success('Đã sao chép ảnh trang vào clipboard (nhấn Ctrl+V để dán trực tiếp vào Zalo/Tin nhắn)!');
      } else {
        toast.info('Trang này sử dụng định dạng văn bản trực tiếp.');
      }
    } catch (err) {
      handleCaptureScreenshot();
    }
  };

  // -------------------------------------------------------------
  // RESTORE / RELOAD PDF IMAGES (PHỤC HỒI HÌNH ẢNH SÁCH TỪ FILE PDF GỐC)
  // -------------------------------------------------------------
  const handleReloadPdfFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsReloadingPdf(true);
    const toastId = toast.loading('Đang xử lý và tạo lại hình ảnh sắc nét từ tệp PDF...');
    try {
      const res = await convertPdfToPages(file, {
        maxPages: Math.max(material.totalPages || 200, material.pages?.length || 200),
        quality: 0.82
      });
      if (res.pages && res.pages.length > 0) {
        const mergedPages = material.pages.map((p, idx) => {
          const newP = res.pages[idx] || res.pages.find(np => np.pageNumber === p.pageNumber);
          return newP ? { 
            ...p, 
            imageUrl: newP.imageUrl, 
            width: newP.width, 
            height: newP.height,
            textContent: newP.textContent || p.textContent
          } : p;
        });

        // Also update TOC if not present
        const mergedToc = (material.toc && material.toc.length > 0) 
          ? material.toc 
          : (res.toc || autoGenerateTableOfContents(mergedPages));

        const updatedMat = { 
          ...material, 
          pages: mergedPages,
          toc: mergedToc
        };
        
        await saveTeachingMaterial(updatedMat);
        setCurrentToc(mergedToc);
        if (onUpdateMaterial) onUpdateMaterial(updatedMat);
        toast.success(`Phục hồi thành công ${mergedPages.length} trang sách sắc nét!`, { id: toastId });
      }
    } catch (err) {
      console.error('Error reloading PDF images:', err);
      toast.error('Lỗi khi nạp lại tệp PDF. Vui lòng thử lại.', { id: toastId });
    } finally {
      setIsReloadingPdf(false);
      if (reloadPdfInputRef.current) reloadPdfInputRef.current.value = '';
    }
  };

  // -------------------------------------------------------------
  // AUTO TABLE OF CONTENTS GENERATOR (AI + HEURISTIC)
  // -------------------------------------------------------------
  const [isScanningAiToc, setIsScanningAiToc] = useState(false);

  const handleAiGenerateTOC = async () => {
    setIsScanningAiToc(true);
    const toastId = toast.loading('AI đang phân tích cấu trúc Unit, bài học con & mục lục...');
    try {
      const aiToc = await generateAiTableOfContents(material.pages, material.title);
      if (aiToc && aiToc.length > 0) {
        setCurrentToc(aiToc);
        const updatedMat = { ...material, toc: aiToc };
        await saveTeachingMaterial(updatedMat);
        if (onUpdateMaterial) onUpdateMaterial(updatedMat);
        toast.success(`✨ AI đã nhận diện thành công ${aiToc.length} mục giáo trình (Unit / Chapter)!`, { id: toastId });
      } else {
        const generated = autoGenerateTableOfContents(material.pages);
        setCurrentToc(generated);
        const updatedMat = { ...material, toc: generated };
        await saveTeachingMaterial(updatedMat);
        if (onUpdateMaterial) onUpdateMaterial(updatedMat);
        toast.success(`Đã tự động tạo ${generated.length} mục lục bài giảng!`, { id: toastId });
      }
    } catch (e) {
      const generated = autoGenerateTableOfContents(material.pages);
      setCurrentToc(generated);
      const updatedMat = { ...material, toc: generated };
      await saveTeachingMaterial(updatedMat);
      if (onUpdateMaterial) onUpdateMaterial(updatedMat);
      toast.success(`Đã quét nhanh được ${generated.length} mục lục!`, { id: toastId });
    } finally {
      setIsScanningAiToc(false);
    }
  };

  const handleAutoGenerateTOC = () => {
    const generated = autoGenerateTableOfContents(material.pages);
    if (generated && generated.length > 0) {
      setCurrentToc(generated);
      const updatedMat = { ...material, toc: generated };
      saveTeachingMaterial(updatedMat);
      if (onUpdateMaterial) onUpdateMaterial(updatedMat);
      toast.success(`Đã tự động tạo ${generated.length} mục lục bài giảng từ trang sách!`);
    } else {
      toast.info('Không thể tự động trích xuất mục lục. Bạn có thể thêm thủ công bằng nút bên dưới.');
    }
  };

  const handleDeleteTocItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = currentToc.filter(t => t.id !== id);
    setCurrentToc(updated);
    const updatedMat = { ...material, toc: updated };
    saveTeachingMaterial(updatedMat);
    if (onUpdateMaterial) onUpdateMaterial(updatedMat);
    toast.info('Đã xóa mục lục');
  };

  const handleClearAllToc = () => {
    if (window.confirm('Bạn có chắc chắn muốn xóa toàn bộ danh mục mục lục hiện tại?')) {
      setCurrentToc([]);
      const updatedMat = { ...material, toc: [] };
      saveTeachingMaterial(updatedMat);
      if (onUpdateMaterial) onUpdateMaterial(updatedMat);
      toast.info('Đã xóa toàn bộ mục lục');
    }
  };

  const handleAddManualTocItem = () => {
    if (!newTocTitle.trim()) {
      toast.error('Vui lòng nhập tên mục lục');
      return;
    }
    const newItem: FlipbookTOCItem = {
      id: `toc-${Date.now()}`,
      title: newTocTitle.trim(),
      pageNumber: Math.max(1, Math.min(newTocPage, totalPages)),
      level: newTocLevel
    };
    const updated = [...currentToc, newItem].sort((a, b) => a.pageNumber - b.pageNumber);
    setCurrentToc(updated);
    setIsAddingTocItem(false);
    setNewTocTitle('');
    setNewTocLevel(1);
    
    const updatedMat = { ...material, toc: updated };
    saveTeachingMaterial(updatedMat);
    if (onUpdateMaterial) onUpdateMaterial(updatedMat);
    playAlertChime('tick');
    toast.success(`Đã thêm "${newItem.title}" vào mục lục!`);
  };

  // Redraw canvas annotations
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const activePageNums = viewMode === 'double' ? [leftPageNum, rightPageNum].filter(Boolean) : [leftPageNum];
    const currentAnnotations = annotations.filter(a => activePageNums.includes(a.pageNumber));

    currentAnnotations.forEach(ann => {
      if (ann.points && ann.points.length >= 4) {
        ctx.save();
        ctx.beginPath();
        ctx.strokeStyle = ann.color;
        ctx.lineWidth = ann.strokeWidth || 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        if (ann.type === 'highlighter') {
          ctx.globalAlpha = 0.35;
          ctx.lineWidth = (ann.strokeWidth || 3) * 3.5;
        }

        const pts = ann.points;
        ctx.moveTo(pts[0] * canvas.width, pts[1] * canvas.height);
        for (let i = 2; i < pts.length; i += 2) {
          ctx.lineTo(pts[i] * canvas.width, pts[i + 1] * canvas.height);
        }
        ctx.stroke();
        ctx.restore();
      }
    });
  }, [annotations, leftPageNum, rightPageNum, viewMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const newW = Math.round(rect.width);
        const newH = Math.round(rect.height);
        if (canvas.width !== newW || canvas.height !== newH) {
          canvas.width = newW;
          canvas.height = newH;
          redrawCanvas();
        }
      }
    };

    updateCanvasSize();
    const observer = new ResizeObserver(updateCanvasSize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [viewMode, zoomLevel, redrawCanvas, currentPage]);

  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas]);

  // Canvas drawing handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeTool !== 'pen' && activeTool !== 'highlighter' && activeTool !== 'eraser') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    if (activeTool === 'eraser') {
      const threshold = 0.04;
      const filtered = annotations.filter(ann => {
        if (!ann.points) return true;
        for (let i = 0; i < ann.points.length; i += 2) {
          const dx = ann.points[i] - x;
          const dy = ann.points[i + 1] - y;
          if (Math.sqrt(dx * dx + dy * dy) < threshold) {
            return false;
          }
        }
        return true;
      });
      setAnnotations(filtered);
      return;
    }

    setIsDrawing(true);
    setCurrentStroke([x, y]);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    if (activeTool === 'laser') {
      setLaserPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, visible: true });
    }

    if (!isDrawing || (activeTool !== 'pen' && activeTool !== 'highlighter')) return;

    setCurrentStroke(prev => [...prev, x, y]);

    const ctx = canvas.getContext('2d');
    if (ctx && currentStroke.length >= 2) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = penColor;
      ctx.lineWidth = penSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (activeTool === 'highlighter') {
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = penSize * 3.5;
      }
      const lastX = currentStroke[currentStroke.length - 2] * canvas.width;
      const lastY = currentStroke[currentStroke.length - 1] * canvas.height;
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(x * canvas.width, y * canvas.height);
      ctx.stroke();
      ctx.restore();
    }
  };

  const handleMouseUp = () => {
    if (isDrawing && currentStroke.length >= 4) {
      const newAnnotation: FlipbookAnnotation = {
        id: `ann-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        pageNumber: leftPageNum,
        type: activeTool === 'highlighter' ? 'highlighter' : 'pen',
        color: penColor,
        strokeWidth: penSize,
        points: currentStroke
      };
      const updated = [...annotations, newAnnotation];
      setAnnotations(updated);
      const updatedMat = { ...material, annotations: updated };
      saveTeachingMaterial(updatedMat).catch(console.warn);
      if (onUpdateMaterial) onUpdateMaterial(updatedMat);
    }
    setIsDrawing(false);
    setCurrentStroke([]);
  };

  const clearAllCurrentPageAnnotations = () => {
    const activePageNums = viewMode === 'double' ? [leftPageNum, rightPageNum].filter(Boolean) : [leftPageNum];
    const filtered = annotations.filter(a => !activePageNums.includes(a.pageNumber));
    setAnnotations(filtered);
    toast.success('Đã xóa nét vẽ trên trang hiện tại');
  };

  // Bookmarks
  const isCurrentPageBookmarked = bookmarks.some(b => b.pageNumber === leftPageNum || (rightPageNum && b.pageNumber === rightPageNum));

  const toggleBookmark = () => {
    if (isCurrentPageBookmarked) {
      const filtered = bookmarks.filter(b => b.pageNumber !== leftPageNum && b.pageNumber !== rightPageNum);
      setBookmarks(filtered);
      const updated = { ...material, bookmarks: filtered };
      saveTeachingMaterial(updated).catch(console.warn);
      if (onUpdateMaterial) onUpdateMaterial(updated);
      toast.info('Đã gỡ ruy-băng đánh dấu');
    } else {
      setIsAddingBookmark(true);
      setBookmarkLabel(`Trang ${leftPageNum}: ${leftPageData?.title || 'Bài giảng'}`);
    }
  };

  const handleSaveBookmark = () => {
    const newBm: FlipbookBookmark = {
      id: `bm-${Date.now()}`,
      pageNumber: leftPageNum,
      label: bookmarkLabel.trim() || `Trang ${leftPageNum}`,
      color: penColor,
      createdAt: new Date().toISOString()
    };
    const updated = [...bookmarks, newBm];
    setBookmarks(updated);
    setIsAddingBookmark(false);
    setBookmarkLabel('');
    const updatedMat = { ...material, bookmarks: updated };
    saveTeachingMaterial(updatedMat).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial(updatedMat);
    toast.success(`Đã gài ruy-băng trang ${leftPageNum}`);
  };

  // AI Teaching Assistant Functions
  const handleAiAction = async (type: 'summary' | 'explain' | 'quiz') => {
    setAiLoading(true);
    setActiveSidebar('ai');
    
    const pageText = [
      leftPageData?.textContent,
      rightPageData?.textContent,
      leftPageData?.summary,
      rightPageData?.summary
    ].filter(Boolean).join('\n\n');

    if (!pageText || pageText.trim().length < 10) {
      setAiResponse({
        title: 'Chưa có nội dung chữ',
        content: 'Trang hiện tại chưa có nội dung văn bản để AI phân tích. Bạn có thể sử dụng chế độ điền khuyết và bút vẽ để giảng bài trực quan.'
      });
      setAiLoading(false);
      return;
    }

    try {
      let prompt = '';
      let title = '';

      if (type === 'summary') {
        title = `💡 Tóm tắt trọng tâm Trang ${leftPageNum}${rightPageNum ? ` - ${rightPageNum}` : ''}`;
        prompt = `Hãy tóm tắt ngắn gọn 3-5 điểm cốt lõi nhất của bài học sau để giáo viên giảng bài cho học sinh:\n\n${pageText}`;
      } else if (type === 'explain') {
        title = `🔍 Giải thích thuật ngữ & Công thức`;
        prompt = `Trích xuất và giải thích dễ hiểu các khái niệm, công thức hoặc từ vựng trong đoạn văn sau:\n\n${pageText}`;
      } else {
        title = `⚡ 3 Câu hỏi trắc nghiệm kiểm tra nhanh`;
        prompt = `Dựa vào nội dung bài học sau, hãy tạo 3 câu hỏi trắc nghiệm A, B, C, D kèm đáp án đúng:\n\n${pageText}`;
      }

      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, systemInstruction: 'Bạn là chuyên gia sư phạm và trợ giảng ảo thông minh TutorFlow.' })
      });

      if (!res.ok) throw new Error('Lỗi kết nối AI');
      const data = await res.json();
      setAiResponse({
        title,
        content: data.text || data.result || 'Hoàn tất phân tích.'
      });
    } catch (err: any) {
      setAiResponse({
        title: `💡 Gợi ý bài giảng Trang ${leftPageNum}`,
        content: leftPageData?.summary || `Nội dung trọng tâm: ${leftPageData?.title || material.title}. Giáo viên có thể hướng dẫn học sinh đọc hiểu và điền câu trả lời trực tiếp trên sách.`
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopyShareLink = () => {
    const origin = window.location.origin;
    const shareUrl = `${origin}/materials?bookId=${material.id}&page=${currentPage}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      toast.success('Đã sao chép liên kết giáo trình vào clipboard!');
    }).catch(() => {
      toast.info(`Link giáo trình: ${shareUrl}`);
    });
  };

  // Filter TOC by search query
  const filteredToc = currentToc.filter(item => 
    !tocSearchQuery.trim() || item.title.toLowerCase().includes(tocSearchQuery.toLowerCase())
  );

  return (
    <div 
      ref={viewerContainerRef}
      className={`relative flex flex-col w-full h-screen bg-slate-100 text-slate-800 select-none overflow-hidden font-sans ${isFullscreen ? 'p-0' : ''}`}
      style={{
        background: 'radial-gradient(ellipse at center, #ffffff 0%, #f1f5f9 60%, #e2e8f0 100%)'
      }}
    >
      {/* TOP TEACHING APP BAR */}
      <header className="flex items-center justify-between px-3 sm:px-5 py-2 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs z-30 shrink-0 text-slate-800">
        <div className="flex items-center gap-2.5">
          {onBack && (
            <button
              onClick={onBack}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl border border-slate-200 active:translate-y-[1px] transition-all cursor-pointer shadow-xs"
              title="Quay lại danh sách"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Quay lại</span>
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <div 
              className="w-8 h-8 rounded-xl flex items-center justify-center font-bold text-white shadow-sm text-xs shrink-0"
              style={{ backgroundColor: material.coverColor || '#0284c7' }}
            >
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <h2 className="text-xs sm:text-sm font-black text-slate-900 line-clamp-1 max-w-[160px] sm:max-w-xs md:max-w-md">
                {material.title}
              </h2>
              <span className="text-[10px] sm:text-[11px] text-slate-500 font-medium">
                {material.subject} {material.gradeLevel ? `• ${material.gradeLevel}` : ''} • {totalPages} trang
              </span>
            </div>
          </div>
        </div>

        {/* CENTER CONTROLS: COMPACT INTEGRATED TEACHING SUITE & ANNOTATIONS */}
        <div className="flex items-center gap-1.5 flex-wrap justify-center">
          {/* Main Drawing & Navigation Toolset */}
          <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-2xl border border-slate-200/90 shadow-xs">
            <button
              onClick={() => { setActiveTool('cursor'); setFillModeActive(false); }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${activeTool === 'cursor' && !fillModeActive ? 'bg-sky-500 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'}`}
              title="Con trỏ chuột"
            >
              <MousePointer className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => { setActiveTool('pen'); setFillModeActive(false); }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${activeTool === 'pen' ? 'bg-sky-500 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'}`}
              title="Bút vẽ bài giảng"
            >
              <PenTool className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => { setActiveTool('highlighter'); setFillModeActive(false); }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${activeTool === 'highlighter' ? 'bg-amber-400 text-amber-950 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'}`}
              title="Bút dạ quang (Highlight)"
            >
              <Highlighter className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => { setActiveTool('laser'); setFillModeActive(false); }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${activeTool === 'laser' ? 'bg-rose-500 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'}`}
              title="Bút Laser phát sáng"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => { setActiveTool('eraser'); setFillModeActive(false); }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${activeTool === 'eraser' ? 'bg-slate-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'}`}
              title="Tẩy nét vẽ"
            >
              <Eraser className="w-3.5 h-3.5" />
            </button>

            {/* 🌟 COMPACT FILL-IN-THE-BLANKS BUTTON */}
            <button
              onClick={() => {
                const nextState = !fillModeActive;
                setFillModeActive(nextState);
                if (nextState) {
                  setActiveTool('cursor');
                  toast.success('Chế độ điền ô trống: Nhấp vào vị trí bất kỳ trên trang sách để tạo ô gõ đáp án!');
                } else {
                  toast.info('Đã tắt chế độ điền ô trống');
                }
              }}
              className={`p-1.5 px-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                fillModeActive 
                  ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-300' 
                  : 'text-slate-700 hover:text-slate-900 hover:bg-white'
              }`}
              title="Điền ô trống / Tạo ô gõ chữ trực tiếp"
            >
              <Edit3 className={`w-3.5 h-3.5 ${fillModeActive ? 'text-white' : 'text-emerald-600'}`} />
              <span className="hidden sm:inline">Điền ô trống</span>
              {currentPageBlanks.length > 0 && (
                <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${fillModeActive ? 'bg-white text-emerald-800' : 'bg-emerald-100 text-emerald-800'}`}>
                  {currentPageBlanks.length}
                </span>
              )}
            </button>

            {/* If blanks active and answers exist on page, quick clear button */}
            {fillModeActive && currentPageBlanks.some(b => Boolean(b.value)) && (
              <button
                onClick={handleClearCurrentPageAnswers}
                className="p-1.5 text-amber-600 hover:text-amber-800 hover:bg-amber-50 rounded-lg text-xs cursor-pointer"
                title="Xóa nhanh đáp án trên trang này"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}

            {/* 🌟 COMPACT STICKY NOTE BUTTON */}
            <button
              onClick={() => {
                if (activeTool === 'sticky') {
                  setActiveTool('cursor');
                } else {
                  setActiveTool('sticky');
                  setFillModeActive(false);
                  toast.info('Nhấp vào bất kỳ đâu trên trang để dán ghi chú!');
                }
              }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                activeTool === 'sticky' ? 'bg-amber-400 text-amber-950 ring-2 ring-amber-300 shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
              title="Ghi chú dán (Sticky Note)"
            >
              <StickyNote className="w-3.5 h-3.5 text-amber-600" />
              <span className="hidden xl:inline">Ghi chú</span>
            </button>

            {/* 🌟 COMPACT MAGNIFIER LOUPE BUTTON */}
            <button
              onClick={() => {
                const next = !isMagnifierActive;
                setIsMagnifierActive(next);
                if (next) toast.info('Kính lúp đang bật: Di chuyển chuột trên trang để soi chi tiết');
              }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                isMagnifierActive ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
              title="Kính lúp soi chi tiết"
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            {/* 🌟 COMPACT READING RULER BUTTON */}
            <button
              onClick={() => {
                const next = !isReadingRulerActive;
                setIsReadingRulerActive(next);
                if (next) toast.info('Đã bật thước kẻ đọc sách! Kéo thước lên/xuống để tập trung dòng đọc.');
              }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                isReadingRulerActive ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
              title="Thước kẻ dẫn dòng đọc tập trung"
            >
              <Move className="w-3.5 h-3.5" />
            </button>

            {/* 🌟 COMPACT CLASSROOM CURTAIN (RÈM CHE BÀI HỌC) */}
            <button
              onClick={() => {
                const next = !isCurtainActive;
                setIsCurtainActive(next);
                if (next) toast.info('Đã bật rèm che bài học! Kéo mép rèm để che hoặc mở dần đáp án.');
              }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                isCurtainActive ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
              title="Rèm che bài học & che đáp án"
            >
              <EyeOff className="w-3.5 h-3.5" />
            </button>

            {(activeTool === 'pen' || activeTool === 'highlighter') && (
              <div className="flex items-center gap-1 pl-1.5 border-l border-slate-200">
                {['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'].map(c => (
                  <button
                    key={c}
                    onClick={() => setPenColor(c)}
                    className={`w-3.5 h-3.5 rounded-full transition-transform cursor-pointer ${penColor === c ? 'scale-125 ring-2 ring-slate-400 shadow-xs' : 'opacity-70 hover:opacity-100'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <button
                  onClick={clearAllCurrentPageAnnotations}
                  className="p-1 text-rose-500 hover:text-rose-700 rounded text-xs cursor-pointer ml-0.5"
                  title="Xóa nét vẽ trên trang"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          {/* 🌟 10+ TEACHING UTILITY SUITE DROPDOWN MENU */}
          <div className="relative">
            <button
              onClick={() => setIsToolsMenuOpen(!isToolsMenuOpen)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-black transition-all cursor-pointer border shadow-xs ${
                isToolsMenuOpen 
                  ? 'bg-slate-900 text-white border-slate-900 ring-2 ring-slate-400' 
                  : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
              }`}
              title="Mở bộ công cụ giảng dạy sư phạm"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-sky-600" />
              <span className="hidden md:inline">Công Cụ Sư Phạm</span>
              <span className="bg-sky-100 text-sky-800 text-[10px] font-black px-1.5 py-0.2 rounded-full">10+</span>
            </button>

            {/* Quick Tools Popup Drawer */}
            <AnimatePresence>
              {isToolsMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-72 bg-white border border-slate-200/90 rounded-2xl p-2.5 shadow-2xl z-50 text-slate-800 space-y-1.5"
                >
                  <div className="text-[10px] font-black uppercase text-slate-400 px-2 pt-1 tracking-wider flex items-center justify-between">
                    <span>Tiện ích sư phạm</span>
                    <span className="text-emerald-600 font-bold">Online & Offline</span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {/* 1. Timer */}
                    <button
                      onClick={() => { setIsTimerOpen(true); setIsToolsMenuOpen(false); }}
                      className="p-2 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200/70 hover:border-sky-300 text-left transition-all cursor-pointer flex items-center gap-2 group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                        <Timer className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-black text-xs text-slate-900 group-hover:text-sky-700">Đồng Hồ</div>
                        <div className="text-[10px] text-slate-500">Đếm ngược / Giờ</div>
                      </div>
                    </button>

                    {/* 2. Random Picker */}
                    <button
                      onClick={() => { setIsPickerOpen(true); setIsToolsMenuOpen(false); }}
                      className="p-2 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200/70 hover:border-amber-300 text-left transition-all cursor-pointer flex items-center gap-2 group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                        <Award className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-black text-xs text-slate-900 group-hover:text-amber-700">Gọi Tên</div>
                        <div className="text-[10px] text-slate-500">Vòng quay HS</div>
                      </div>
                    </button>

                    {/* 3. Star Tracker */}
                    <button
                      onClick={() => { setIsScoresOpen(true); setIsToolsMenuOpen(false); }}
                      className="p-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/70 hover:border-emerald-300 text-left transition-all cursor-pointer flex items-center gap-2 group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                        <Star className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-black text-xs text-slate-900 group-hover:text-emerald-700">Tặng Sao</div>
                        <div className="text-[10px] text-slate-500">Tích điểm thi đua</div>
                      </div>
                    </button>

                    {/* 4. TTS */}
                    <button
                      onClick={() => { setIsTtsOpen(true); setIsToolsMenuOpen(false); }}
                      className="p-2 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200/70 hover:border-indigo-300 text-left transition-all cursor-pointer flex items-center gap-2 group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                        <Volume1 className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-black text-xs text-slate-900 group-hover:text-indigo-700">Phát Âm AI</div>
                        <div className="text-[10px] text-slate-500">Đọc to văn bản</div>
                      </div>
                    </button>

                    {/* 5. Whiteboard */}
                    <button
                      onClick={() => { setIsWhiteboardOpen(true); setIsToolsMenuOpen(false); }}
                      className="p-2 rounded-xl bg-slate-50 hover:bg-purple-50 border border-slate-200/70 hover:border-purple-300 text-left transition-all cursor-pointer flex items-center gap-2 group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                        <PenTool className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-black text-xs text-slate-900 group-hover:text-purple-700">Bảng Trắng</div>
                        <div className="text-[10px] text-slate-500">Viết nháp nhanh</div>
                      </div>
                    </button>

                    {/* 6. Dice & Teams */}
                    <button
                      onClick={() => { setIsDiceTeamsOpen(true); setIsToolsMenuOpen(false); }}
                      className="p-2 rounded-xl bg-slate-50 hover:bg-rose-50 border border-slate-200/70 hover:border-rose-300 text-left transition-all cursor-pointer flex items-center gap-2 group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                        <Dices className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-black text-xs text-slate-900 group-hover:text-rose-700">Xúc Xắc</div>
                        <div className="text-[10px] text-slate-500">Chia nhóm game</div>
                      </div>
                    </button>

                    {/* 7. Reading Ruler */}
                    <button
                      onClick={() => { setIsReadingRulerActive(true); setIsToolsMenuOpen(false); }}
                      className="p-2 rounded-xl bg-slate-50 hover:bg-orange-50 border border-slate-200/70 hover:border-orange-300 text-left transition-all cursor-pointer flex items-center gap-2 group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                        <Move className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-black text-xs text-slate-900 group-hover:text-orange-700">Thước Kẻ</div>
                        <div className="text-[10px] text-slate-500">Dẫn đọc tập trung</div>
                      </div>
                    </button>

                    {/* 8. Curtain */}
                    <button
                      onClick={() => { setIsCurtainActive(true); setIsToolsMenuOpen(false); }}
                      className="p-2 rounded-xl bg-slate-50 hover:bg-slate-200 border border-slate-200/70 hover:border-slate-400 text-left transition-all cursor-pointer flex items-center gap-2 group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                        <EyeOff className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-black text-xs text-slate-900 group-hover:text-slate-800">Rèm Che</div>
                        <div className="text-[10px] text-slate-500">Che đáp án/nội dung</div>
                      </div>
                    </button>
                  </div>

                  <div className="pt-1 border-t border-slate-100 flex items-center gap-1.5">
                    <button
                      onClick={() => { handleCopyPageImage(); setIsToolsMenuOpen(false); }}
                      className="flex-1 py-1.5 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-all"
                      title="Sao chép ảnh bài giảng vào clipboard để dán vào Zalo/Tin nhắn"
                    >
                      <Copy className="w-3.5 h-3.5 text-sky-600" />
                      <span>Sao chép ảnh</span>
                    </button>

                    <button
                      onClick={() => { handleCaptureScreenshot(); setIsToolsMenuOpen(false); }}
                      className="flex-1 py-1.5 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-all"
                      title="Tải ảnh chụp trang bài giảng"
                    >
                      <Camera className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Tải ảnh trang</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* RIGHT ACTION BUTTONS */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* AI Teaching Assistant */}
          <button
            onClick={() => setActiveSidebar(activeSidebar === 'ai' ? null : 'ai')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeSidebar === 'ai' ? 'bg-purple-600 text-white shadow-md ring-2 ring-purple-300' : 'bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200'}`}
            title="Trợ giảng AI"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-600 animate-spin-slow" />
            <span className="hidden sm:inline font-bold">AI Trợ Giảng</span>
          </button>

          {/* Bookmark Silk Ribbon Toggle */}
          <button
            onClick={toggleBookmark}
            className={`p-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${isCurrentPageBookmarked ? 'bg-amber-500 text-slate-950 shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'}`}
            title={isCurrentPageBookmarked ? 'Đã gài ruy-băng đánh dấu' : 'Gài ruy-băng đánh dấu trang'}
          >
            <Bookmark className="w-4 h-4" />
          </button>

          {/* Sound Mute/Unmute */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-xl text-xs transition-all cursor-pointer ${soundEnabled ? 'bg-sky-50 text-sky-700 border border-sky-200' : 'bg-slate-100 text-slate-400 border border-slate-200'}`}
            title={soundEnabled ? 'Tắt âm thanh lật sách' : 'Bật âm thanh lật sách chân thực'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Share Link */}
          <button
            onClick={handleCopyShareLink}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200 transition-all cursor-pointer"
            title="Sao chép liên kết giáo trình"
          >
            <Share2 className="w-4 h-4" />
          </button>

          {/* Fullscreen Toggle */}
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200 transition-all cursor-pointer"
            title={isFullscreen ? 'Thoát toàn màn hình (Esc)' : 'Toàn màn hình giảng dạy (F)'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* 2. ENHANCED 3D FLIPBOOK READING STAGE */}
      <main className="relative flex-1 flex items-center justify-center overflow-hidden p-2 sm:p-6 bg-slate-100/70">
        {/* Laser Pointer */}
        {activeTool === 'laser' && laserPos.visible && (
          <div
            className="pointer-events-none fixed z-50 w-5 h-5 rounded-full bg-rose-500 shadow-[0_0_20px_#f43f5e,0_0_40px_#f43f5e] border-2 border-white transform -translate-x-1/2 -translate-y-1/2"
            style={{ left: laserPos.x, top: laserPos.y }}
          />
        )}

        {/* PREV PAGE FLOATING FLIP BUTTON */}
        <button
          onClick={handlePrevPage}
          disabled={currentPage <= 1}
          className="absolute left-2 sm:left-6 z-25 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white hover:bg-sky-500 hover:text-white text-slate-700 border border-slate-200/90 shadow-lg flex items-center justify-center transition-all cursor-pointer disabled:opacity-20 disabled:cursor-not-allowed group active:scale-95 backdrop-blur-sm"
          title="Trang trước (← hoặc Phím mũi tên Trái)"
        >
          <ChevronLeft className="w-7 h-7 group-hover:-translate-x-0.5 transition-transform" />
        </button>

        {/* 3D BOOK STAGE WITH PERSPECTIVE & REALISTIC STACKED EDGES */}
        <div 
          className="relative max-w-7xl w-full h-full flex items-center justify-center"
          style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'center center', transition: 'transform 0.2s ease-out' }}
        >
          <div className="relative w-full h-full flex items-center justify-center perspective-[2500px] p-2">
            {/* BOOK CAST SHADOW */}
            <div className="absolute inset-x-8 bottom-1 h-14 bg-slate-400/30 blur-2xl rounded-full -z-10 transform scale-95 pointer-events-none" />

            {/* REALISTIC SILK BOOKMARK RIBBON (RUY-BĂNG ĐÁNH DẤU SÁCH) */}
            {isCurrentPageBookmarked && (
              <div 
                onClick={toggleBookmark}
                className="absolute top-0 right-1/4 -translate-y-2 z-30 w-7 h-18 bg-gradient-to-b from-amber-500 via-amber-600 to-amber-700 shadow-md cursor-pointer hover:h-20 transition-all filter drop-shadow-md rounded-b-sm flex items-end justify-center pb-1 text-white font-bold text-[9px]"
                title="Ruy-băng đánh dấu trang (Nhấp để gỡ)"
              >
                ★
              </div>
            )}

            {/* MAIN BOOK SPREAD WRAPPER WITH STACKED BOOK THICKNESS EDGES */}
            <div 
              className={`relative flex bg-[#fdfbf7] rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.12),0_0_0_1px_rgba(0,0,0,0.06)] overflow-hidden ${
                viewMode === 'double' ? 'divide-x divide-stone-300' : ''
              }`}
              style={{
                aspectRatio: `${(material.pageAspectRatio || leftPageData?.aspectRatio || 0.707) * (viewMode === 'double' ? 2 : 1)}`,
                maxHeight: '84vh',
                maxWidth: viewMode === 'double' ? '94vw' : '65vw',
                width: '100%',
                height: 'auto',
                boxShadow: '0 20px 40px -10px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.08), inset 0 0 20px rgba(0,0,0,0.02)'
              }}
            >
              <AnimatePresence mode="popLayout" custom={flipDirection}>
                {/* LEFT PAGE CONTAINER */}
                <motion.div
                  key={`left-page-${leftPageNum}`}
                  custom={flipDirection}
                  variants={pageFadeSwipeVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  onClick={(e) => {
                    if (fillModeActive) handleCreateCustomBlankOnPage(leftPageNum, e);
                    else if (activeTool === 'sticky') handleCreateStickyNoteOnPage(leftPageNum, e);
                  }}
                  className={`relative flex-1 h-full bg-[#fdfbf7] text-slate-900 select-text flex flex-col overflow-hidden ${
                    fillModeActive || activeTool === 'sticky' ? 'cursor-cell ring-2 ring-sky-400/50 ring-inset' : ''
                  }`}
                  style={{ backfaceVisibility: 'hidden', perspective: 1800, transformStyle: 'preserve-3d' }}
                >
                {leftPageData?.imageUrl ? (
                  <div className="relative w-full h-full flex items-center justify-center bg-white overflow-hidden group">
                    <img 
                      src={leftPageData.imageUrl} 
                      alt={`Trang ${leftPageNum}`}
                      className="w-full h-full object-contain pointer-events-none select-none block" 
                    />
                    
                    {/* PAGE NUMBER BADGE */}
                    <div className="absolute bottom-2.5 left-3 px-2.5 py-0.5 rounded-full bg-slate-900/75 backdrop-blur-xs text-white text-[10px] font-bold tracking-wide pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                      Trang {leftPageNum} / {totalPages}
                    </div>
                  </div>
                ) : (
                  <div className="relative flex-1 h-full p-6 sm:p-10 overflow-y-auto flex flex-col justify-between">
                    <div className="flex items-center justify-between pb-3 border-b border-stone-200 text-[11px] font-semibold text-stone-500 uppercase tracking-wider shrink-0">
                      <span className="truncate max-w-[200px]">{material.title}</span>
                      <span>Trang {leftPageNum} / {totalPages}</span>
                    </div>

                    <div className="flex-1 py-6 flex flex-col">
                      <h3 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight mb-4 font-serif leading-snug">
                        {leftPageData?.title || `Nội dung Trang ${leftPageNum}`}
                      </h3>

                      <div className="text-stone-800 leading-relaxed font-serif text-sm sm:text-base space-y-3 whitespace-pre-wrap">
                        {leftPageData?.textContent || 'Nội dung bài học...'}
                      </div>

                      {/* PDF Image Restore Helper */}
                      <div className="mt-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 font-sans">
                        <div>
                          <div className="font-bold text-amber-950">Bạn muốn xem bản in PDF chuẩn ảnh gốc?</div>
                          <div className="text-amber-800 text-[11px]">Nạp lại tệp PDF của sách này để hệ thống kết xuất hình ảnh sắc nét từng trang.</div>
                        </div>
                        <button
                          onClick={() => reloadPdfInputRef.current?.click()}
                          disabled={isReloadingPdf}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 cursor-pointer shadow-xs"
                        >
                          {isReloadingPdf ? 'Đang xử lý PDF...' : 'Tải lại tệp PDF'}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-stone-200 text-[11px] text-stone-400 font-serif shrink-0">
                      <span>{material.subject}</span>
                      <span className="font-bold text-stone-700 font-sans">{leftPageNum}</span>
                    </div>
                  </div>
                )}

                {/* 🌟 INTERACTIVE FILL-IN-THE-BLANKS OVERLAY ON LEFT PAGE */}
                {fillModeActive && fillableFields
                  .filter(f => f.pageNumber === leftPageNum)
                  .map((field) => (
                    <div
                      key={field.id}
                      className="absolute z-20 transition-transform duration-100"
                      style={{
                        left: `${field.x}%`,
                        top: `${field.y}%`,
                        width: `${field.width}%`,
                        height: `${field.height}%`
                      }}
                    >
                      <div className="relative w-full h-full group">
                        <input
                          type="text"
                          value={field.value || ''}
                          onChange={(e) => handleFieldValueChange(field.id, e.target.value)}
                          placeholder={field.placeholder || 'Gõ đáp án...'}
                          className="w-full h-full px-2 text-xs sm:text-sm font-bold rounded-lg border-2 transition-all outline-none bg-white text-slate-900 border-emerald-500 shadow-md focus:border-sky-500 focus:ring-2 focus:ring-sky-400/40"
                        />

                        {/* Question Label Tooltip */}
                        {field.label && (
                          <div className="absolute -top-3.5 left-1 px-1.5 py-0.2 bg-emerald-600 text-white rounded text-[9px] font-black tracking-tight shadow-xs pointer-events-none">
                            {field.label}
                          </div>
                        )}

                        {/* Delete Field Button when in fill edit mode */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteBlankField(field.id);
                          }}
                          className="absolute -top-2 -right-2 w-4 h-4 bg-rose-500 hover:bg-rose-600 text-white rounded-full flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-xs z-30 font-bold"
                          title="Xóa ô này"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}

                {/* 🌟 STICKY NOTES ON LEFT PAGE */}
                <StickyNotesLayer
                  pageNumber={leftPageNum}
                  notes={stickyNotes}
                  onAddNote={() => {}}
                  onUpdateNote={handleUpdateStickyNote}
                  onDeleteNote={handleDeleteStickyNote}
                  onUpdateColor={handleUpdateStickyNoteColor}
                />

                {/* 🌟 3D CORNER CURL INDICATOR (GÓC LẬT TRANG BÊN TRÁI) */}
                <div 
                  onClick={handlePrevPage}
                  className="absolute bottom-0 left-0 w-10 h-10 group cursor-pointer overflow-hidden z-20"
                  title="Nhấp để lật về trang trước"
                >
                  <div className="w-full h-full bg-gradient-to-tr from-stone-400/30 to-transparent transform -translate-x-3 translate-y-3 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:from-sky-500/40 transition-all rounded-tr-lg" />
                </div>
              </motion.div>

                {/* RIGHT PAGE CONTAINER (FOR DOUBLE SPREAD) */}
                {viewMode === 'double' && (
                  <motion.div
                    key={`right-page-${rightPageNum}`}
                    custom={flipDirection}
                    variants={pageFadeSwipeVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    onClick={(e) => {
                      if (!rightPageNum) return;
                      if (fillModeActive) handleCreateCustomBlankOnPage(rightPageNum, e);
                      else if (activeTool === 'sticky') handleCreateStickyNoteOnPage(rightPageNum, e);
                    }}
                    className={`relative flex-1 h-full bg-[#faf7f2] text-slate-900 select-text flex flex-col overflow-hidden ${
                      fillModeActive || activeTool === 'sticky' ? 'cursor-cell ring-2 ring-sky-400/50 ring-inset' : ''
                    }`}
                    style={{ backfaceVisibility: 'hidden', perspective: 1800, transformStyle: 'preserve-3d' }}
                  >
                  {rightPageNum && rightPageNum <= totalPages ? (
                    rightPageData?.imageUrl ? (
                      <div className="relative w-full h-full flex items-center justify-center bg-white overflow-hidden group">
                        <img 
                          src={rightPageData.imageUrl} 
                          alt={`Trang ${rightPageNum}`}
                          className="w-full h-full object-contain pointer-events-none select-none block" 
                        />
                        <div className="absolute bottom-2.5 right-3 px-2.5 py-0.5 rounded-full bg-slate-900/75 backdrop-blur-xs text-white text-[10px] font-bold tracking-wide pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                          Trang {rightPageNum} / {totalPages}
                        </div>
                      </div>
                    ) : (
                      <div className="relative flex-1 h-full p-6 sm:p-10 overflow-y-auto flex flex-col justify-between">
                        <div className="flex items-center justify-between pb-3 border-b border-stone-200 text-[11px] font-semibold text-stone-500 uppercase tracking-wider shrink-0">
                          <span>Trang {rightPageNum} / {totalPages}</span>
                          <span className="truncate max-w-[200px]">{material.title}</span>
                        </div>

                        <div className="flex-1 py-6 flex flex-col">
                          <h3 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight mb-4 font-serif leading-snug">
                            {rightPageData?.title || `Nội dung Trang ${rightPageNum}`}
                          </h3>

                          <div className="text-stone-800 leading-relaxed font-serif text-sm sm:text-base space-y-3 whitespace-pre-wrap">
                            {rightPageData?.textContent || 'Nội dung bài học đang được cập nhật...'}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-stone-200 text-[11px] text-stone-400 font-serif shrink-0">
                          <span className="font-bold text-stone-700 font-sans">{rightPageNum}</span>
                          <span>{material.gradeLevel || material.subject}</span>
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-stone-400 p-8 text-center bg-[#f7f5f0]">
                      <div className="w-16 h-16 rounded-full bg-stone-200/80 flex items-center justify-center mb-3">
                        <BookOpen className="w-8 h-8 text-stone-400" />
                      </div>
                      <h4 className="font-bold text-stone-700 mb-1">Trang cuối giáo trình</h4>
                      <p className="text-xs text-stone-500 max-w-xs">Bạn đã đọc đến trang cuối cùng của tài liệu này.</p>
                    </div>
                  )}

                  {/* 🌟 INTERACTIVE FILL-IN-THE-BLANKS OVERLAY ON RIGHT PAGE */}
                  {fillModeActive && rightPageNum && fillableFields
                    .filter(f => f.pageNumber === rightPageNum)
                    .map((field) => (
                      <div
                        key={field.id}
                        className="absolute z-20 transition-transform duration-100"
                        style={{
                          left: `${field.x}%`,
                          top: `${field.y}%`,
                          width: `${field.width}%`,
                          height: `${field.height}%`
                        }}
                      >
                        <div className="relative w-full h-full group">
                          <input
                            type="text"
                            value={field.value || ''}
                            onChange={(e) => handleFieldValueChange(field.id, e.target.value)}
                            placeholder={field.placeholder || 'Gõ đáp án...'}
                            className="w-full h-full px-2 text-xs sm:text-sm font-bold rounded-lg border-2 transition-all outline-none bg-white text-slate-900 border-emerald-500 shadow-md focus:border-sky-500 focus:ring-2 focus:ring-sky-400/40"
                          />

                          {/* Question Label Tooltip */}
                          {field.label && (
                            <div className="absolute -top-3.5 left-1 px-1.5 py-0.2 bg-emerald-600 text-white rounded text-[9px] font-black tracking-tight shadow-xs pointer-events-none">
                              {field.label}
                            </div>
                          )}

                          {/* Delete Field Button when in fill edit mode */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteBlankField(field.id);
                            }}
                            className="absolute -top-2 -right-2 w-4 h-4 bg-rose-500 hover:bg-rose-600 text-white rounded-full flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-xs z-30 font-bold"
                            title="Xóa ô này"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}

                  {/* 🌟 STICKY NOTES ON RIGHT PAGE */}
                  {rightPageNum && (
                    <StickyNotesLayer
                      pageNumber={rightPageNum}
                      notes={stickyNotes}
                      onAddNote={() => {}}
                      onUpdateNote={handleUpdateStickyNote}
                      onDeleteNote={handleDeleteStickyNote}
                      onUpdateColor={handleUpdateStickyNoteColor}
                    />
                  )}

                  {/* 🌟 3D CORNER CURL INDICATOR (GÓC LẬT TRANG BÊN PHẢI) */}
                  <div 
                    onClick={handleNextPage}
                    className="absolute bottom-0 right-0 w-10 h-10 group cursor-pointer overflow-hidden z-20"
                    title="Nhấp để lật sang trang tiếp theo"
                  >
                    <div className="w-full h-full bg-gradient-to-tl from-stone-400/30 to-transparent transform translate-x-3 translate-y-3 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:from-sky-500/40 transition-all rounded-tl-lg" />
                  </div>
                </motion.div>
                )}
              </AnimatePresence>

              {/* OVERLAY TRANSPARENT CANVAS FOR DRAWING & ANNOTATIONS */}
              <canvas
                ref={canvasRef}
                width={1200}
                height={800}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                className={`absolute inset-0 w-full h-full z-15 ${
                  activeTool === 'pen' || activeTool === 'highlighter' || activeTool === 'eraser'
                    ? 'cursor-crosshair pointer-events-auto' 
                    : 'pointer-events-none'
                }`}
              />

              {/* REALISTIC BOOK CENTER SPINE SHADOW */}
              {viewMode === 'double' && (
                <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-10 bg-gradient-to-r from-black/10 via-transparent to-black/10 pointer-events-none z-15" />
              )}
            </div>
          </div>
        </div>

        {/* NEXT PAGE FLOATING FLIP BUTTON */}
        <button
          onClick={handleNextPage}
          disabled={currentPage >= totalPages}
          className="absolute right-2 sm:right-6 z-25 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white hover:bg-sky-500 hover:text-white text-slate-700 border border-slate-200/90 shadow-lg flex items-center justify-center transition-all cursor-pointer disabled:opacity-20 disabled:cursor-not-allowed group active:scale-95 backdrop-blur-sm"
          title="Trang tiếp theo (→ hoặc Phím cách/Phím mũi tên Phải)"
        >
          <ChevronRight className="w-7 h-7 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </main>

      {/* BOTTOM CONTROL DOCK & PAGINATION BAR */}
      <footer className="px-3 sm:px-5 py-2 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-xs flex items-center justify-between z-30 shrink-0 gap-2 text-slate-700">
        {/* LEFT DOCK: SIDEBAR DRAWERS */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* 🌟 3. FEATURE: MỤC LỤC TỰ ĐỘNG (TABLE OF CONTENTS) */}
          <button
            onClick={() => setActiveSidebar(activeSidebar === 'toc' ? null : 'toc')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${activeSidebar === 'toc' ? 'bg-sky-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            title="Mục lục sách (Tự động tạo)"
          >
            <List className="w-4 h-4 text-sky-600" />
            <span className="hidden sm:inline">Mục lục ({currentToc.length})</span>
          </button>

          <button
            onClick={() => setActiveSidebar(activeSidebar === 'thumbnails' ? null : 'thumbnails')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${activeSidebar === 'thumbnails' ? 'bg-sky-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            title="Xem trước tất cả các trang"
          >
            <Layers className="w-4 h-4 text-emerald-600" />
            <span className="hidden sm:inline">Trang thu nhỏ</span>
          </button>

          <button
            onClick={() => setActiveSidebar(activeSidebar === 'bookmarks' ? null : 'bookmarks')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${activeSidebar === 'bookmarks' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            title="Trang đã đánh dấu"
          >
            <BookmarkCheck className="w-4 h-4 text-amber-500" />
            <span className="hidden sm:inline">Đánh dấu ({bookmarks.length})</span>
          </button>
        </div>

        {/* CENTER DOCK: FAST PAGE JUMP & SLIDER */}
        <div className="flex items-center gap-2 sm:gap-3 bg-slate-100 px-3 py-1.5 rounded-2xl border border-slate-200">
          <button
            onClick={() => turnToPage(1)}
            disabled={currentPage <= 1}
            className="p-1 rounded text-slate-500 hover:text-slate-900 disabled:opacity-20 cursor-pointer"
            title="Về trang đầu"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500 hidden sm:inline">Trang</span>
            <input 
              type="number"
              min={1}
              max={totalPages}
              value={currentPage}
              onChange={(e) => {
                const val = parseInt(e.target.value);
                if (!isNaN(val)) turnToPage(val);
              }}
              className="w-12 text-center bg-white border border-slate-300 text-slate-900 text-xs font-black rounded-lg py-1 px-1 focus:ring-1 focus:ring-sky-500 outline-none shadow-xs"
            />
            <span className="text-xs font-bold text-slate-500">/ {totalPages}</span>
          </div>

          <button
            onClick={() => turnToPage(totalPages)}
            disabled={currentPage >= totalPages}
            className="p-1 rounded text-slate-500 hover:text-slate-900 disabled:opacity-20 cursor-pointer"
            title="Đến trang cuối"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>

          {/* Auto Slideshow Play/Pause */}
          <button
            onClick={() => setIsAutoPlaying(!isAutoPlaying)}
            className={`p-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${isAutoPlaying ? 'bg-emerald-600 text-white animate-pulse' : 'text-slate-500 hover:text-slate-900'}`}
            title={isAutoPlaying ? 'Dừng tự động lật trang' : 'Tự động trình chiếu giáo trình'}
          >
            {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* RIGHT DOCK: VIEW MODE & ZOOM */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Double / Single Page Switch */}
          <button
            onClick={() => setViewMode(viewMode === 'double' ? 'single' : 'double')}
            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer hidden md:flex items-center gap-1 border border-slate-200"
            title="Chuyển đổi 1 trang / 2 trang"
          >
            <BookOpen className="w-3.5 h-3.5 text-slate-600" />
            <span>{viewMode === 'double' ? '2 trang' : '1 trang'}</span>
          </button>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-0.5 border border-slate-200">
            <button
              onClick={() => setZoomLevel(Math.max(60, zoomLevel - 15))}
              className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              title="Thu nhỏ"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-bold text-slate-700 px-1 min-w-[32px] text-center">
              {zoomLevel}%
            </span>
            <button
              onClick={() => setZoomLevel(Math.min(200, zoomLevel + 15))}
              className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              title="Phóng to"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </footer>

      {/* 3. SIDEBAR OVERLAYS (TOC, BOOKMARKS, AI, THUMBNAILS) */}
      <AnimatePresence>
        {activeSidebar && (
          <motion.div
            initial={{ x: activeSidebar === 'ai' ? 340 : -340, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: activeSidebar === 'ai' ? 340 : -340, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className={`fixed top-12 bottom-12 ${activeSidebar === 'ai' ? 'right-0' : 'left-0'} w-80 sm:w-96 bg-white/95 backdrop-blur-xl border-${activeSidebar === 'ai' ? 'l' : 'r'} border-slate-200 shadow-xl z-40 flex flex-col text-slate-800`}
          >
            {/* Sidebar Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                {activeSidebar === 'toc' && <List className="w-4 h-4 text-sky-600" />}
                {activeSidebar === 'bookmarks' && <BookmarkCheck className="w-4 h-4 text-amber-500" />}
                {activeSidebar === 'thumbnails' && <Layers className="w-4 h-4 text-emerald-600" />}
                {activeSidebar === 'ai' && <Sparkles className="w-4 h-4 text-purple-600" />}
                <span>
                  {activeSidebar === 'toc' && 'Mục lục giáo trình'}
                  {activeSidebar === 'bookmarks' && 'Trang đã đánh dấu'}
                  {activeSidebar === 'thumbnails' && 'Tất cả trang thu nhỏ'}
                  {activeSidebar === 'ai' && 'Trợ giảng AI Thông Minh'}
                </span>
              </h3>
              <button
                onClick={() => setActiveSidebar(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sidebar Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {/* 🌟 1. TABLE OF CONTENTS (TỰ ĐỘNG TẠO THEO MỤC LỤC SÁCH) */}
              {activeSidebar === 'toc' && (
                <div className="space-y-3">
                  {/* Actions Header: AI Generate + Quick Scan + Manual Add */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={handleAiGenerateTOC}
                        disabled={isScanningAiToc}
                        className="flex-1 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                        title="AI nhận diện chính xác các Unit, Chapter và phân mục bài học"
                      >
                        <Sparkles className={`w-3.5 h-3.5 ${isScanningAiToc ? 'animate-spin' : ''}`} />
                        <span>{isScanningAiToc ? 'AI đang phân tích...' : '✨ AI Quét Mục Lục'}</span>
                      </button>

                      <button
                        onClick={handleAutoGenerateTOC}
                        className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer border border-slate-200"
                        title="Quét nhanh theo tiêu đề trang sách"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
                        <span className="hidden sm:inline">Quét nhanh</span>
                      </button>

                      <button
                        onClick={() => setIsAddingTocItem(!isAddingTocItem)}
                        className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer border border-slate-200"
                        title="Thêm mục lục thủ công"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Add Manual Item Form */}
                  {isAddingTocItem && (
                    <div className="p-3.5 rounded-2xl bg-gradient-to-b from-sky-50 to-indigo-50/50 border border-sky-200/80 shadow-xs space-y-2.5 text-xs">
                      <div className="flex items-center justify-between font-bold text-sky-900">
                        <span>Thêm thư mục / mục lục mới:</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-200 text-sky-800 font-extrabold">
                          {newTocLevel === 1 ? 'Chương / Unit' : newTocLevel === 2 ? 'Bài học con' : 'Tiểu mục'}
                        </span>
                      </div>
                      <input 
                        type="text"
                        placeholder="Vd: Unit 3: Daily Routines hoặc Bài 1..."
                        value={newTocTitle}
                        onChange={(e) => setNewTocTitle(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-sky-500 shadow-xs font-medium"
                        autoFocus
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] text-slate-500 font-bold block mb-1">Cấp bậc (Phân cấp):</label>
                          <select
                            value={newTocLevel}
                            onChange={(e) => setNewTocLevel(Number(e.target.value))}
                            className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-slate-800 outline-none focus:border-sky-500"
                          >
                            <option value={1}>📁 Cấp 1: Chương / Unit</option>
                            <option value={2}>📄 Cấp 2: Bài học con (Lesson)</option>
                            <option value={3}>🔹 Cấp 3: Tiểu mục / Phần phụ</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-500 font-bold block mb-1">Tại trang số:</label>
                          <input 
                            type="number"
                            min={1}
                            max={totalPages}
                            value={newTocPage}
                            onChange={(e) => setNewTocPage(parseInt(e.target.value) || 1)}
                            className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-slate-800 text-center font-bold"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-1.5 pt-1">
                        <button onClick={() => setIsAddingTocItem(false)} className="px-3 py-1.5 rounded-lg bg-slate-200 text-slate-700 font-bold hover:bg-slate-300 cursor-pointer">Hủy</button>
                        <button onClick={handleAddManualTocItem} className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer shadow-xs">Lưu mục lục</button>
                      </div>
                    </div>
                  )}

                  {/* Search TOC */}
                  {currentToc.length > 5 && (
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input 
                        type="text"
                        placeholder="Tìm bài học, Unit, Chapter..."
                        value={tocSearchQuery}
                        onChange={(e) => setTocSearchQuery(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-sky-500"
                      />
                    </div>
                  )}

                  {/* TOC Item List */}
                  <div className="space-y-1.5 max-h-[55vh] overflow-y-auto pr-1">
                    {filteredToc.length > 0 ? (
                      <>
                        <div className="flex items-center justify-between pb-1 text-[11px] text-slate-500 font-semibold px-1">
                          <span>{filteredToc.length} mục bài học</span>
                          <button
                            onClick={handleClearAllToc}
                            className="text-rose-500 hover:text-rose-700 text-[10px] cursor-pointer font-bold"
                          >
                            Xóa tất cả
                          </button>
                        </div>
                        {filteredToc.map((item, idx) => {
                          const isLevel1 = (item.level || 1) === 1;
                          const isLevel2 = item.level === 2;
                          const isLevel3 = item.level === 3;
                          const isCurrent = currentPage === item.pageNumber;

                          return (
                            <div
                              key={item.id || idx}
                              onClick={() => {
                                turnToPage(item.pageNumber);
                                setActiveSidebar(null);
                              }}
                              className={`w-full text-left transition-all cursor-pointer flex items-center justify-between group rounded-xl ${
                                isLevel1
                                  ? isCurrent
                                    ? 'p-2.5 bg-sky-100/90 text-sky-900 border border-sky-300 font-black shadow-xs'
                                    : 'p-2.5 bg-slate-50/80 hover:bg-sky-50/60 text-slate-900 border border-slate-200/80 font-bold'
                                  : isLevel2
                                  ? isCurrent
                                    ? 'p-2 pl-6 bg-sky-50 text-sky-800 border-l-4 border-l-sky-500 font-semibold'
                                    : 'p-2 pl-6 hover:bg-slate-50 text-slate-700 border-l-2 border-l-slate-200'
                                  : isCurrent
                                  ? 'p-1.5 pl-9 bg-sky-50 text-sky-800 font-medium text-[11px]'
                                  : 'p-1.5 pl-9 hover:bg-slate-50 text-slate-600 text-[11px]'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0 pr-2">
                                {isLevel1 ? (
                                  <Folder className="w-4 h-4 text-sky-600 shrink-0" />
                                ) : isLevel2 ? (
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                ) : (
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                                )}
                                <span className={`line-clamp-1 ${isLevel1 ? 'text-xs font-bold text-slate-900' : 'text-xs'}`}>
                                  {item.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                  isCurrent ? 'bg-sky-600 text-white' : 'bg-slate-200/70 group-hover:bg-slate-300 text-slate-700'
                                }`}>
                                  Trang {item.pageNumber}
                                </span>
                                <button
                                  onClick={(e) => handleDeleteTocItem(item.id, e)}
                                  className="w-5 h-5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-xs font-black"
                                  title="Xóa mục này"
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </>
                    ) : (
                      <div className="text-center py-8 text-slate-500 text-xs space-y-2">
                        <p>Chưa có mục lục. Nhấn "✨ AI Quét Mục Lục" để hệ thống tự động tìm Unit, Chương, Bài giảng từ sách.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 2. BOOKMARKS */}
              {activeSidebar === 'bookmarks' && (
                <div className="space-y-2">
                  {bookmarks.length > 0 ? (
                    bookmarks.map(bm => (
                      <div
                        key={bm.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                      >
                        <button
                          onClick={() => {
                            turnToPage(bm.pageNumber);
                            setActiveSidebar(null);
                          }}
                          className="flex-1 text-left cursor-pointer"
                        >
                          <div className="text-xs font-bold text-slate-900 line-clamp-1">{bm.label}</div>
                          <div className="text-[11px] text-amber-600 font-semibold mt-0.5">Trang {bm.pageNumber}</div>
                        </button>
                        <button
                          onClick={() => {
                            const filtered = bookmarks.filter(b => b.id !== bm.id);
                            setBookmarks(filtered);
                            saveTeachingMaterial({ ...material, bookmarks: filtered });
                          }}
                          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="Xóa đánh dấu"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-slate-500 text-xs">
                      Chưa có trang nào được gài ruy-băng. Nhấn biểu tượng 🔖 trên thanh công cụ để lưu trang quan trọng.
                    </div>
                  )}
                </div>
              )}

              {/* 3. THUMBNAILS FILMSTRIP */}
              {activeSidebar === 'thumbnails' && (
                <div className="grid grid-cols-2 gap-3">
                  {material.pages.map(page => (
                    <button
                      key={page.pageNumber}
                      onClick={() => {
                        turnToPage(page.pageNumber);
                        setActiveSidebar(null);
                      }}
                      className={`relative rounded-xl overflow-hidden border-2 transition-all p-2 bg-slate-50 flex flex-col items-center justify-between text-left cursor-pointer ${
                        currentPage === page.pageNumber 
                          ? 'border-sky-500 ring-2 ring-sky-300 bg-sky-50' 
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="w-full h-24 bg-white rounded flex items-center justify-center overflow-hidden p-1 shadow-xs border border-slate-100">
                        {page.imageUrl ? (
                          <img src={page.imageUrl} alt={`Trang ${page.pageNumber}`} className="max-w-full max-h-full object-contain" />
                        ) : (
                          <div className="text-[9px] text-stone-700 font-serif p-1 line-clamp-4 leading-tight">
                            {page.title || page.textContent || `Trang ${page.pageNumber}`}
                          </div>
                        )}
                      </div>
                      <span className="mt-1 text-[11px] font-bold text-slate-700">Trang {page.pageNumber}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* 4. AI TEACHING ASSISTANT */}
              {activeSidebar === 'ai' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handleAiAction('summary')}
                      disabled={aiLoading}
                      className="p-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Lightbulb className="w-4 h-4 text-amber-500" />
                      <span>Tóm tắt</span>
                    </button>

                    <button
                      onClick={() => handleAiAction('explain')}
                      disabled={aiLoading}
                      className="p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <HelpCircle className="w-4 h-4 text-sky-600" />
                      <span>Giải thích</span>
                    </button>

                    <button
                      onClick={() => handleAiAction('quiz')}
                      disabled={aiLoading}
                      className="p-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      <span>Đố nhanh</span>
                    </button>
                  </div>

                  {aiLoading ? (
                    <div className="p-8 flex flex-col items-center justify-center text-center space-y-3">
                      <div className="w-8 h-8 rounded-full border-2 border-purple-600 border-t-transparent animate-spin" />
                      <span className="text-xs text-purple-700 font-medium animate-pulse">
                        AI đang đọc hiểu nội dung trang {leftPageNum} để gợi ý...
                      </span>
                    </div>
                  ) : aiResponse ? (
                    <div className="p-4 rounded-2xl bg-purple-50/80 border border-purple-200 space-y-2.5 text-xs sm:text-sm">
                      <h4 className="font-black text-purple-900">{aiResponse.title}</h4>
                      <div className="text-slate-800 whitespace-pre-wrap leading-relaxed">
                        {aiResponse.content}
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-slate-500 text-xs">
                      Chọn một tác vụ ở trên để AI hỗ trợ tóm tắt hoặc sinh câu hỏi đố vui từ trang hiện tại.
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL ADD BOOKMARK DIALOG */}
      {isAddingBookmark && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl space-y-4 text-slate-800"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-amber-500" />
                <span>Gài ruy-băng trang {leftPageNum}</span>
              </h4>
              <button onClick={() => setIsAddingBookmark(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-slate-600 font-semibold">Tên ghi chú trang:</label>
              <input
                type="text"
                value={bookmarkLabel}
                onChange={(e) => setBookmarkLabel(e.target.value)}
                placeholder="Nhập ghi chú cho trang..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-400 outline-none"
                autoFocus
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsAddingBookmark(false)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-600 hover:text-slate-900 text-xs font-bold cursor-pointer"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveBookmark}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer shadow-xs"
              >
                Lưu ruy-băng
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* 🌟 10+ INTERACTIVE TEACHING UTILITIES (MODALS & OVERLAYS) */}
      <TeachingTimerModal isOpen={isTimerOpen} onClose={() => setIsTimerOpen(false)} />
      <RandomStudentPickerModal isOpen={isPickerOpen} onClose={() => setIsPickerOpen(false)} students={students} />
      <RewardScoresModal isOpen={isScoresOpen} onClose={() => setIsScoresOpen(false)} students={students} />
      <ReadingRulerOverlay active={isReadingRulerActive} onClose={() => setIsReadingRulerActive(false)} />
      <ClassroomCurtainOverlay active={isCurtainActive} onClose={() => setIsCurtainActive(false)} />
      <WhiteboardModal isOpen={isWhiteboardOpen} onClose={() => setIsWhiteboardOpen(false)} />
      <TextToSpeechModal 
        isOpen={isTtsOpen} 
        onClose={() => setIsTtsOpen(false)} 
      />
      <DiceAndTeamsModal isOpen={isDiceTeamsOpen} onClose={() => setIsDiceTeamsOpen(false)} students={students} />

      {/* Hidden File Input for PDF Image Restoration */}
      <input
        ref={reloadPdfInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={handleReloadPdfFile}
      />
    </div>
  );
};
