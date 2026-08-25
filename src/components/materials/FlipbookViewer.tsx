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
  Volume1, LayoutGrid, Folder, FolderOpen, ChevronDown, ChevronUp, Type,
  Headphones, Music, Film
} from 'lucide-react';
import { TeachingMaterial, FlipbookPage, FlipbookAnnotation, FlipbookBookmark, Student, ClassSession, FlipbookFillableField, FlipbookTOCItem, PageTextBox, MaterialMediaItem } from '../../types';
import { saveTeachingMaterial, saveMaterialLastReadPage, saveMaterialReadingState } from './materialsStorage';
import { autoGenerateTableOfContents, generateAiTableOfContents, convertPdfToPages } from './pdfHelper';
import { MaterialMediaPlayer } from './MaterialMediaPlayer';
import { 
  TeachingTimerModal, 
  RandomStudentPickerModal, 
  RewardScoresModal, 
  ClassroomCurtainOverlay, 
  WhiteboardModal, 
  TextToSpeechModal, 
  DiceAndTeamsModal, 
  StickyNotesLayer, 
  PageStickyNote,
  PageTextBoxesLayer,
  SpotlightOverlay,
  BlackoutOverlay,
  KeyboardShortcutsModal,
  playAlertChime
} from './TeachingTools';
import { updateBookDocumentMeta } from './dynamicBookFavicon';
import { toast } from 'sonner';

// Fast, Smooth, Lightweight Fade & Swipe (Low memory consumption, prevents tab crash)
const pageFadeSwipeVariants: Variants = {
  initial: (dir: 'next' | 'prev') => ({
    opacity: 0,
    x: dir === 'next' ? 6 : -6,
  }),
  animate: {
    opacity: 1,
    x: 0,
    transition: { 
      duration: 0.16, 
      ease: 'easeOut' 
    }
  },
  exit: (dir: 'next' | 'prev') => ({
    opacity: 0,
    x: dir === 'next' ? -6 : 6,
    transition: { 
      duration: 0.1, 
      ease: 'easeIn' 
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

export const FlipbookViewer: React.FC<FlipbookViewerProps> = ({
  material,
  students = [],
  classes = [],
  onBack,
  onUpdateMaterial,
  standalone = false
}) => {
  const [currentPage, setCurrentPage] = useState<number>(material.lastReadPage || 1);
  // Default to single page view for ultra-clean presentation & 1-page focus
  const [viewMode, setViewMode] = useState<'double' | 'single'>('single');
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const panStartRef = useRef<{ startX: number; startY: number; startPanX: number; startPanY: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // 🌟 DEDICATED PRESENTER MODE & SCREEN-SHARING SUITE
  const [isPresenterMode, setIsPresenterMode] = useState<boolean>(false);
  const [isSpotlightActive, setIsSpotlightActive] = useState<boolean>(false);
  const [isBlackoutActive, setIsBlackoutActive] = useState<boolean>(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState<boolean>(false);

  // 🎧 AUDIO & VIDEO MEDIA PLAYER SUITE
  const [mediaFiles, setMediaFiles] = useState<MaterialMediaItem[]>(material.mediaFiles || []);
  const [isMediaPlayerOpen, setIsMediaPlayerOpen] = useState<boolean>(
    Boolean(material.mediaFiles && material.mediaFiles.length > 0)
  );

  // 🌟 DYNAMIC BROWSER TAB TITLE, BOOK FAVICON, AND URL PARAM SYNC
  useEffect(() => {
    updateBookDocumentMeta(material.title, material.subject, material.coverColor);

    // Read initial page parameter from URL if provided
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const urlPage = parseInt(searchParams.get('page') || '');
      const maxPages = material.totalPages || material.pages?.length || 1;
      if (!isNaN(urlPage) && urlPage >= 1 && urlPage <= maxPages) {
        setCurrentPage(urlPage);
      }
    } catch (e) {}

    // Ensure URL has current bookId without triggering full page reload
    try {
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.set('bookId', material.id);
      window.history.replaceState({ bookId: material.id }, '', currentUrl.toString());
    } catch (e) {}
  }, [material.id, material.title, material.subject, material.coverColor]);

  // Sync page changes to URL search params in real-time
  useEffect(() => {
    try {
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.set('bookId', material.id);
      currentUrl.searchParams.set('page', currentPage.toString());
      window.history.replaceState({ bookId: material.id, page: currentPage }, '', currentUrl.toString());
    } catch (e) {}
  }, [currentPage, material.id]);

  useEffect(() => {
    if (material.mediaFiles) {
      setMediaFiles(material.mediaFiles);
    }
  }, [material.mediaFiles]);

  const handleAddMedia = async (newItem: MaterialMediaItem) => {
    const updated = [...mediaFiles, newItem];
    setMediaFiles(updated);
    const updatedMaterial = { ...material, mediaFiles: updated };
    if (onUpdateMaterial) onUpdateMaterial(updatedMaterial);
    try {
      await saveTeachingMaterial(updatedMaterial);
    } catch (e) {
      console.error('Error saving media:', e);
    }
  };

  const handleRemoveMedia = async (id: string) => {
    const updated = mediaFiles.filter(m => m.id !== id);
    setMediaFiles(updated);
    const updatedMaterial = { ...material, mediaFiles: updated };
    if (onUpdateMaterial) onUpdateMaterial(updatedMaterial);
    try {
      await saveTeachingMaterial(updatedMaterial);
    } catch (e) {
      console.error('Error removing media:', e);
    }
  };

  const handleUpdateMedia = async (updatedItem: MaterialMediaItem) => {
    const updated = mediaFiles.map(m => m.id === updatedItem.id ? updatedItem : m);
    setMediaFiles(updated);
    const updatedMaterial = { ...material, mediaFiles: updated };
    if (onUpdateMaterial) onUpdateMaterial(updatedMaterial);
    try {
      await saveTeachingMaterial(updatedMaterial);
    } catch (e) {
      console.error('Error updating media:', e);
    }
  };

  // Auto reset pan offset if zoom is 100% or below
  useEffect(() => {
    if (zoomLevel <= 100) {
      setPanOffset({ x: 0, y: 0 });
    }
  }, [zoomLevel]);
  
  // Sidebars & Drawers
  const [activeSidebar, setActiveSidebar] = useState<'toc' | 'bookmarks' | 'thumbnails' | 'ai' | 'notes' | 'blanksList' | null>(null);
  const [tocSearchQuery, setTocSearchQuery] = useState<string>('');
  
  // 1. FILL-IN-THE-BLANKS (CHẾ ĐỘ ĐIỀN Ô TRỐNG GỌN GÀNG)
  const [fillModeActive, setFillModeActive] = useState<boolean>(false);
  const [fillableFields, setFillableFields] = useState<FlipbookFillableField[]>(
    material.fillableFields || 
    (material.pages || []).flatMap(p => p.fillableFields || []) || 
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
  const [isCurtainActive, setIsCurtainActive] = useState<boolean>(false);
  const [isMagnifierActive, setIsMagnifierActive] = useState<boolean>(false);
  const [magnifierPos, setMagnifierPos] = useState<{ x: number; y: number; visible: boolean }>({ x: 0, y: 0, visible: false });
  const [stickyNotes, setStickyNotes] = useState<PageStickyNote[]>(
    material.stickyNotes || 
    (material as any).pageNotes || 
    []
  );
  const [textBoxes, setTextBoxes] = useState<PageTextBox[]>(
    material.textBoxes || []
  );
  
  // Table of Contents State
  const [currentToc, setCurrentToc] = useState<FlipbookTOCItem[]>(material.toc || []);
  const [isAddingTocItem, setIsAddingTocItem] = useState<boolean>(false);
  const [newTocTitle, setNewTocTitle] = useState<string>('');
  const [newTocPage, setNewTocPage] = useState<number>(currentPage);
  const [newTocLevel, setNewTocLevel] = useState<number>(1);

  // Teaching Annotation Tools
  const [activeTool, setActiveTool] = useState<'cursor' | 'text' | 'pen' | 'highlighter' | 'eraser' | 'laser' | 'sticky'>('cursor');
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
  const lastReadDebounceRef = useRef<any>(null);

  const safePages = Array.isArray(material.pages) ? material.pages : [];
  const totalPages = Math.max(material.totalPages || safePages.length || 1, 1);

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

  const leftPageData = safePages.find(p => p.pageNumber === leftPageNum);
  const rightPageData = rightPageNum ? safePages.find(p => p.pageNumber === rightPageNum) : null;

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

  // Helper to toggle teaching tools with conflict prevention on major overlays
  const toggleTeachingTool = (tool: 'timer' | 'picker' | 'scores' | 'tts' | 'whiteboard' | 'dice' | 'curtain') => {
    if (tool === 'whiteboard') {
      setIsWhiteboardOpen(prev => {
        if (!prev) {
          setIsCurtainActive(false);
        }
        return !prev;
      });
    } else if (tool === 'curtain') {
      setIsCurtainActive(prev => {
        if (!prev) {
          setIsWhiteboardOpen(false);
        }
        return !prev;
      });
    } else if (tool === 'timer') {
      setIsTimerOpen(prev => !prev);
    } else if (tool === 'picker') {
      setIsPickerOpen(prev => !prev);
    } else if (tool === 'scores') {
      setIsScoresOpen(prev => !prev);
    } else if (tool === 'tts') {
      setIsTtsOpen(prev => !prev);
    } else if (tool === 'dice') {
      setIsDiceTeamsOpen(prev => !prev);
    }
  };

  // Turn page logic - ultra lightweight & fast
  const turnToPage = useCallback((targetPage: number) => {
    const clamped = Math.max(1, Math.min(targetPage, totalPages));
    if (clamped === currentPage) return;
    
    setFlipDirection(clamped > currentPage ? 'next' : 'prev');
    setCurrentPage(clamped);
    if (soundEnabled) {
      playAlertChime('paper');
    }
    
    // Debounce saving last read page position to prevent Firestore flooding on rapid page flips
    if (lastReadDebounceRef.current) {
      clearTimeout(lastReadDebounceRef.current);
    }
    lastReadDebounceRef.current = setTimeout(() => {
      saveMaterialLastReadPage(material.id, clamped).catch(console.warn);
    }, 600);
  }, [currentPage, totalPages, soundEnabled, material.id]);

  // Smart Preload adjacent pages for silky-smooth page turning
  useEffect(() => {
    if (!material?.pages || material.pages.length === 0) return;
    const pagesToPreload = [
      currentPage - 2,
      currentPage - 1,
      currentPage + 1,
      currentPage + 2,
      currentPage + 3
    ].filter(p => p >= 1 && p <= totalPages);

    pagesToPreload.forEach(pNum => {
      const pageObj = material.pages[pNum - 1];
      if (pageObj?.imageUrl && pageObj.imageUrl.startsWith('http')) {
        const img = new Image();
        img.src = pageObj.imageUrl;
      }
    });
  }, [currentPage, totalPages, material]);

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

  // 🌟 FAST HOTKEYS & TEACHING SHORTCUTS SUITE
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        handleNextPage();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handlePrevPage();
      } else if (e.key === 'Home') {
        e.preventDefault();
        turnToPage(1);
      } else if (e.key === 'End') {
        e.preventDefault();
        turnToPage(totalPages);
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setIsPresenterMode(prev => {
          const next = !prev;
          if (next) {
            toast.success('Đã bật Chế độ Trình chiếu Siêu Gọn! Nhấn P hoặc Esc để thoát.');
          } else {
            toast.info('Đã thoát Chế độ Trình chiếu.');
          }
          return next;
        });
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setIsMediaPlayerOpen(prev => {
          const next = !prev;
          if (next) toast.info('Đã mở Trình phát Audio & Video bài giảng');
          return next;
        });
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        setActiveTool(prev => {
          const next = prev === 'text' ? 'cursor' : 'text';
          if (next === 'text') {
            setFillModeActive(false);
            toast.info('Chế độ Hộp văn bản: Nhấp chuột vào trang sách để gõ chữ!');
          }
          return next;
        });
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        setActiveTool(prev => prev === 'laser' ? 'cursor' : 'laser');
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setIsSpotlightActive(prev => {
          const next = !prev;
          if (next) toast.info('Đã bật Đèn rọi Spotlight! (Ctrl + Cuộn chuột để đổi kích thước)');
          return next;
        });
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        setIsCurtainActive(prev => !prev);
      } else if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        setIsBlackoutActive(prev => !prev);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setIsShortcutsOpen(prev => !prev);
      } else if (e.key === 'Escape') {
        if (isBlackoutActive) {
          setIsBlackoutActive(false);
        } else if (isSpotlightActive) {
          setIsSpotlightActive(false);
        } else if (isCurtainActive) {
          setIsCurtainActive(false);
        } else if (isShortcutsOpen) {
          setIsShortcutsOpen(false);
        } else if (isPresenterMode) {
          setIsPresenterMode(false);
          toast.info('Đã thoát Chế độ Trình chiếu.');
        } else if (activeSidebar) {
          setActiveSidebar(null);
        } else if (fillModeActive) {
          setFillModeActive(false);
        } else if (activeTool !== 'cursor') {
          setActiveTool('cursor');
        } else if (isFullscreen) {
          toggleFullscreen();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage, viewMode, totalPages, isFullscreen, isPresenterMode, isSpotlightActive, isBlackoutActive, isCurtainActive, isShortcutsOpen, activeTool, activeSidebar, fillModeActive]);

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
    
    // Save updated blanks metadata efficiently
    saveMaterialReadingState(material.id, { fillableFields: updated }).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial({ ...material, fillableFields: updated });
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
    
    saveMaterialReadingState(material.id, { fillableFields: updated }).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial({ ...material, fillableFields: updated });
    toast.success(`Đã tạo ô điền chữ trên trang ${pageNum}! Nhập trực tiếp vào ô.`);
  };

  const handleDeleteBlankField = (fieldId: string) => {
    const filtered = fillableFields.filter(f => f.id !== fieldId);
    setFillableFields(filtered);
    saveMaterialReadingState(material.id, { fillableFields: filtered }).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial({ ...material, fillableFields: filtered });
    toast.info('Đã xóa ô điền');
  };

  const handleClearAllBlankFields = () => {
    if (window.confirm('Bạn có chắc chắn muốn xóa toàn bộ các ô điền khuyết trên tài liệu này?')) {
      setFillableFields([]);
      saveMaterialReadingState(material.id, { fillableFields: [] }).catch(console.warn);
      if (onUpdateMaterial) onUpdateMaterial({ ...material, fillableFields: [] });
      toast.success('Đã xóa sạch tất cả các ô điền');
    }
  };

  const handleClearCurrentPageAnswers = () => {
    const updated = fillableFields.map(f => 
      activeSpreadPageNumbers.includes(f.pageNumber) ? { ...f, value: '' } : f
    );
    setFillableFields(updated);
    saveMaterialReadingState(material.id, { fillableFields: updated }).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial({ ...material, fillableFields: updated });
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
    saveMaterialReadingState(material.id, { stickyNotes: updated }).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial({ ...material, stickyNotes: updated });

    setActiveTool('cursor');
    playAlertChime('click');
    toast.success(`✨ Đã dán giấy ghi chú trên trang ${pageNum}! Nhập nội dung bài giảng trực tiếp vào giấy.`);
  };

  const handleUpdateStickyNote = (noteId: string, content: string) => {
    const updated = stickyNotes.map(n => n.id === noteId ? { ...n, content } : n);
    setStickyNotes(updated);
    saveMaterialReadingState(material.id, { stickyNotes: updated }).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial({ ...material, stickyNotes: updated });
  };

  const handleUpdateStickyNoteColor = (noteId: string, color: 'yellow' | 'green' | 'blue' | 'pink') => {
    const updated = stickyNotes.map(n => n.id === noteId ? { ...n, color } : n);
    setStickyNotes(updated);
    saveMaterialReadingState(material.id, { stickyNotes: updated }).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial({ ...material, stickyNotes: updated });
  };

  const handleDeleteStickyNote = (noteId: string) => {
    const updated = stickyNotes.filter(n => n.id !== noteId);
    setStickyNotes(updated);
    saveMaterialReadingState(material.id, { stickyNotes: updated }).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial({ ...material, stickyNotes: updated });
    playAlertChime('tick');
    toast.info('Đã gỡ ghi chú');
  };

  // -------------------------------------------------------------
  // TEXT BOX (HỘP VĂN BẢN ĐIỀN CHỮ / GHI CHÚ TRỰC TIẾP)
  // -------------------------------------------------------------
  const handleCreateTextBoxOnPage = (pageNum: number, e?: React.MouseEvent<HTMLDivElement>) => {
    if (e) {
      const target = e.target as HTMLElement;
      if (target.tagName === 'TEXTAREA' || target.tagName === 'BUTTON' || target.closest('button') || target.closest('.page-textbox') || target.closest('.sticky-note')) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const xPct = Math.max(2, Math.min(80, ((e.clientX - rect.left) / rect.width) * 100));
      const yPct = Math.max(2, Math.min(85, ((e.clientY - rect.top) / rect.height) * 100));

      const newBox: PageTextBox = {
        id: `tb-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        pageNumber: pageNum,
        x: Math.round(xPct),
        y: Math.round(yPct),
        text: '',
        fontSize: 16,
        color: '#0f172a',
        bgColor: 'transparent',
        isBold: false
      };

      const updated = [...textBoxes, newBox];
      setTextBoxes(updated);
      saveMaterialReadingState(material.id, { textBoxes: updated } as any).catch(console.warn);
      if (onUpdateMaterial) onUpdateMaterial({ ...material, textBoxes: updated });

      playAlertChime('click');
      toast.success(`Đã tạo hộp văn bản trên trang ${pageNum}! Nhập nội dung trực tiếp.`);
    }
  };

  const handleUpdateTextBox = (id: string, updates: Partial<PageTextBox>) => {
    const updated = textBoxes.map(b => b.id === id ? { ...b, ...updates } : b);
    setTextBoxes(updated);
    saveMaterialReadingState(material.id, { textBoxes: updated } as any).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial({ ...material, textBoxes: updated });
  };

  const handleDeleteTextBox = (id: string) => {
    const updated = textBoxes.filter(b => b.id !== id);
    setTextBoxes(updated);
    saveMaterialReadingState(material.id, { textBoxes: updated } as any).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial({ ...material, textBoxes: updated });
    playAlertChime('tick');
    toast.info('Đã xóa hộp văn bản');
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
        quality: 0.82,
        onProgress: (progress) => {
          if (progress.stageLabel) {
            toast.loading(`[${progress.stageLabel}] ${progress.detail || progress.statusText || ''} (${progress.percent}%)`, { id: toastId });
          } else if (progress.statusText) {
            toast.loading(progress.statusText, { id: toastId });
          }
        }
      });
      if (res.pages && res.pages.length > 0) {
        const basePages = Array.isArray(material.pages) ? material.pages : [];
        const mergedPages = basePages.map((p, idx) => {
          const newP = res.pages[idx] || res.pages.find(np => np.pageNumber === p.pageNumber);
          return newP ? { 
            ...p, 
            imageUrl: newP.imageUrl, 
            blob: newP.blob,
            isTemporaryPreview: newP.isTemporaryPreview,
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
    const currentPages = Array.isArray(material.pages) ? material.pages : [];
    try {
      const aiToc = await generateAiTableOfContents(currentPages, material.title);
      if (aiToc && aiToc.length > 0) {
        setCurrentToc(aiToc);
        await saveMaterialReadingState(material.id, { toc: aiToc });
        if (onUpdateMaterial) onUpdateMaterial({ ...material, toc: aiToc });
        toast.success(`✨ AI đã nhận diện thành công ${aiToc.length} mục giáo trình (Unit / Chapter)!`, { id: toastId });
      } else {
        const generated = autoGenerateTableOfContents(currentPages);
        setCurrentToc(generated);
        await saveMaterialReadingState(material.id, { toc: generated });
        if (onUpdateMaterial) onUpdateMaterial({ ...material, toc: generated });
        toast.success(`Đã tự động tạo ${generated.length} mục lục bài giảng!`, { id: toastId });
      }
    } catch (e) {
      const generated = autoGenerateTableOfContents(currentPages);
      setCurrentToc(generated);
      await saveMaterialReadingState(material.id, { toc: generated });
      if (onUpdateMaterial) onUpdateMaterial({ ...material, toc: generated });
      toast.success(`Đã quét nhanh được ${generated.length} mục lục!`, { id: toastId });
    } finally {
      setIsScanningAiToc(false);
    }
  };

  const handleAutoGenerateTOC = () => {
    const currentPages = Array.isArray(material.pages) ? material.pages : [];
    const generated = autoGenerateTableOfContents(currentPages);
    if (generated && generated.length > 0) {
      setCurrentToc(generated);
      saveMaterialReadingState(material.id, { toc: generated }).catch(console.warn);
      if (onUpdateMaterial) onUpdateMaterial({ ...material, toc: generated });
      toast.success(`Đã tự động tạo ${generated.length} mục lục bài giảng từ trang sách!`);
    } else {
      toast.info('Không thể tự động trích xuất mục lục. Bạn có thể thêm thủ công bằng nút bên dưới.');
    }
  };

  const handleDeleteTocItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = currentToc.filter(t => t.id !== id);
    setCurrentToc(updated);
    saveMaterialReadingState(material.id, { toc: updated }).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial({ ...material, toc: updated });
    toast.info('Đã xóa mục lục');
  };

  const handleClearAllToc = () => {
    if (window.confirm('Bạn có chắc chắn muốn xóa toàn bộ danh mục mục lục hiện tại?')) {
      setCurrentToc([]);
      saveMaterialReadingState(material.id, { toc: [] }).catch(console.warn);
      if (onUpdateMaterial) onUpdateMaterial({ ...material, toc: [] });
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
    
    saveMaterialReadingState(material.id, { toc: updated }).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial({ ...material, toc: updated });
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
      saveMaterialReadingState(material.id, { annotations: updated }).catch(console.warn);
      if (onUpdateMaterial) onUpdateMaterial({ ...material, annotations: updated });
    }
    setIsDrawing(false);
    setCurrentStroke([]);
  };

  const clearAllCurrentPageAnnotations = () => {
    const activePageNums = viewMode === 'double' ? [leftPageNum, rightPageNum].filter(Boolean) : [leftPageNum];
    const filtered = annotations.filter(a => !activePageNums.includes(a.pageNumber));
    setAnnotations(filtered);
    saveMaterialReadingState(material.id, { annotations: filtered }).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial({ ...material, annotations: filtered });
    toast.success('Đã xóa nét vẽ trên trang hiện tại');
  };

  // Bookmarks
  const isCurrentPageBookmarked = bookmarks.some(b => b.pageNumber === leftPageNum || (rightPageNum && b.pageNumber === rightPageNum));

  const toggleBookmark = () => {
    if (isCurrentPageBookmarked) {
      const filtered = bookmarks.filter(b => b.pageNumber !== leftPageNum && b.pageNumber !== rightPageNum);
      setBookmarks(filtered);
      saveMaterialReadingState(material.id, { bookmarks: filtered }).catch(console.warn);
      if (onUpdateMaterial) onUpdateMaterial({ ...material, bookmarks: filtered });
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
    saveMaterialReadingState(material.id, { bookmarks: updated }).catch(console.warn);
    if (onUpdateMaterial) onUpdateMaterial({ ...material, bookmarks: updated });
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

  // Drag-to-pan stage handlers for zoom > 100%
  const handleStageMouseDown = (e: React.MouseEvent) => {
    if (zoomLevel > 100) {
      const isInteractive = (e.target as HTMLElement)?.closest('button, input, textarea, a, .sticky-note, .fillable-input-wrapper');
      if (isInteractive) return;

      if (e.button === 1 || (e.button === 0 && (activeTool === 'cursor' || e.shiftKey || (e as any).spaceKey))) {
        setIsPanning(true);
        panStartRef.current = {
          startX: e.clientX,
          startY: e.clientY,
          startPanX: panOffset.x,
          startPanY: panOffset.y
        };
      }
    }
  };

  const handleStageMouseMove = (e: React.MouseEvent) => {
    if (activeTool === 'laser') {
      setLaserPos({ x: e.clientX, y: e.clientY, visible: true });
    }
    if (isMagnifierActive) {
      const rect = e.currentTarget.getBoundingClientRect();
      setMagnifierPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, visible: true });
    }
    if (isPanning && panStartRef.current) {
      const dx = e.clientX - panStartRef.current.startX;
      const dy = e.clientY - panStartRef.current.startY;
      setPanOffset({
        x: panStartRef.current.startPanX + dx,
        y: panStartRef.current.startPanY + dy
      });
    }
  };

  const handleStageMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
      panStartRef.current = null;
    }
  };

  const handleStageWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 25 : -25;
      setZoomLevel(prev => Math.max(50, Math.min(400, prev + delta)));
    } else if (zoomLevel > 100) {
      setPanOffset(prev => ({
        x: prev.x - e.deltaX * 0.8,
        y: prev.y - e.deltaY * 0.8
      }));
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
      className={`relative flex flex-col w-full h-screen text-slate-800 select-none overflow-hidden font-sans transition-colors duration-300 ${
        isPresenterMode 
          ? 'bg-slate-950 text-slate-100' 
          : 'bg-slate-100'
      } ${isFullscreen ? 'p-0' : ''}`}
      style={{
        background: isPresenterMode 
          ? 'radial-gradient(ellipse at center, #0f172a 0%, #020617 100%)' 
          : 'radial-gradient(ellipse at center, #ffffff 0%, #f1f5f9 60%, #e2e8f0 100%)'
      }}
    >
      {/* TOP TEACHING APP BAR (HIDDEN IN PRESENTER MODE FOR ZERO DISTRACTION) */}
      {!isPresenterMode && (
        <header className="flex items-center justify-between px-3 sm:px-5 py-2 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs z-30 shrink-0 text-slate-800">
          <div className="flex items-center gap-2.5">
            {onBack && (
              <button
                onClick={onBack}
                className="p-2 text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl border border-slate-200 active:translate-y-[1px] transition-all cursor-pointer shadow-xs"
                title="Quay lại danh sách giáo trình"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}

            <div className="flex items-center gap-2.5">
              {/* Dynamic Book Icon & Luxury Cover Badge */}
              <div 
                className="w-9 h-9 rounded-2xl flex items-center justify-center font-black text-white shadow-md text-sm shrink-0 border border-white/20 relative overflow-hidden group cursor-pointer"
                style={{ 
                  background: `linear-gradient(135deg, ${material.coverColor || '#0284c7'} 0%, #0f172a 100%)` 
                }}
                onClick={() => {
                  navigator.clipboard.writeText(material.id);
                  toast.success(`Đã sao chép mã sách: #${material.id.slice(0, 8).toUpperCase()}`);
                }}
                title={`Mã sách: #${material.id.slice(0, 8).toUpperCase()} (Nhấp để sao chép)`}
              >
                <BookOpen className="w-4 h-4" />
                <div className="absolute inset-0 bg-gradient-to-tr from-white/25 to-transparent pointer-events-none" />
              </div>

              <div className="flex flex-col">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <h2 className="text-xs sm:text-sm font-black text-slate-900 line-clamp-1 max-w-[130px] sm:max-w-xs md:max-w-md">
                    {material.title}
                  </h2>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(material.id);
                      toast.success(`Đã sao chép mã sách: #${material.id.slice(0, 8).toUpperCase()}`);
                    }}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-500 font-mono text-[9px] font-bold border border-slate-200/80 transition-colors cursor-pointer"
                    title="Nhấp để sao chép mã số sách"
                  >
                    <span>#{material.id.slice(0, 8).toUpperCase()}</span>
                  </button>
                </div>
                
                <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-500 font-medium">
                  <span className="px-1.5 py-0.2 rounded bg-sky-50 text-sky-700 font-bold text-[10px]">
                    {material.subject}
                  </span>
                  {material.gradeLevel && <span>• {material.gradeLevel}</span>}
                  <span>• Trang {currentPage}/{totalPages}</span>
                  {mediaFiles.length > 0 && (
                    <span className="hidden md:inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-purple-50 text-purple-700 text-[10px] font-bold">
                      <Headphones className="w-2.5 h-2.5" />
                      {mediaFiles.length} bài nghe
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

        {/* CENTER CONTROLS: COMPACT INTEGRATED TEACHING SUITE & ANNOTATIONS */}
        <div className="flex items-center gap-1.5 flex-wrap justify-center">
          {/* Main Drawing & Navigation Toolset */}
          <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-2xl border border-slate-200/90 shadow-xs">
            <button
              onClick={() => { setActiveTool('cursor'); setFillModeActive(false); }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${activeTool === 'cursor' && !fillModeActive ? 'bg-sky-500 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'}`}
              title="Con trỏ chuột & kéo di chuyển khi phóng to"
            >
              <MousePointer className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => { setActiveTool('pen'); setFillModeActive(false); }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${activeTool === 'pen' ? 'bg-sky-500 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'}`}
              title="Bút vẽ bài giảng"
            >
              <PenTool className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => { setActiveTool('highlighter'); setFillModeActive(false); }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${activeTool === 'highlighter' ? 'bg-amber-400 text-amber-950 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'}`}
              title="Bút dạ quang (Highlight)"
            >
              <Highlighter className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => { setActiveTool('laser'); setFillModeActive(false); }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${activeTool === 'laser' ? 'bg-rose-500 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'}`}
              title="Bút Laser phát sáng chỉ điểm"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => { setActiveTool('eraser'); setFillModeActive(false); }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${activeTool === 'eraser' ? 'bg-slate-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'}`}
              title="Tẩy nét vẽ"
            >
              <Eraser className="w-3.5 h-3.5" />
            </button>

            {/* 🌟 ICON-ONLY TEXT BOX (HỘP VĂN BẢN) BUTTON */}
            <button
              onClick={() => {
                if (activeTool === 'text') {
                  setActiveTool('cursor');
                } else {
                  setActiveTool('text');
                  setFillModeActive(false);
                  toast.info('Chế độ hộp văn bản: Nhấp vào bất kỳ đâu trên trang để gõ lời giải, ghi chú!');
                }
              }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                activeTool === 'text' ? 'bg-sky-600 text-white ring-2 ring-sky-300 shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
              title="Hộp văn bản / Gõ chữ trực tiếp (Text Box)"
            >
              <Type className="w-3.5 h-3.5" />
            </button>

            {/* 🌟 ICON-ONLY FILL-IN-THE-BLANKS BUTTON */}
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
              className={`relative p-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                fillModeActive 
                  ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-300' 
                  : 'text-slate-700 hover:text-slate-900 hover:bg-white'
              }`}
              title="Điền ô trống / Tạo ô gõ đáp án trực tiếp"
            >
              <Edit3 className={`w-3.5 h-3.5 ${fillModeActive ? 'text-white' : 'text-emerald-600'}`} />
              {currentPageBlanks.length > 0 && (
                <span className={`absolute -top-1 -right-1 text-[9px] font-black px-1 rounded-full ${fillModeActive ? 'bg-white text-emerald-800' : 'bg-emerald-100 text-emerald-800'}`}>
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

            {/* 🌟 ICON-ONLY STICKY NOTE BUTTON */}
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
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                activeTool === 'sticky' ? 'bg-amber-400 text-amber-950 ring-2 ring-amber-300 shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
              title="Ghi chú dán (Sticky Note)"
            >
              <StickyNote className="w-3.5 h-3.5 text-amber-600" />
            </button>

            {/* 🌟 ICON-ONLY MAGNIFIER LOUPE BUTTON */}
            <button
              onClick={() => {
                const next = !isMagnifierActive;
                setIsMagnifierActive(next);
                if (next) toast.info('Kính lúp đang bật: Di chuyển chuột trên trang để soi chi tiết');
              }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                isMagnifierActive ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
              title="Kính lúp soi chi tiết"
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            {/* 🌟 ICON-ONLY CLASSROOM CURTAIN (RÈM CHE BÀI HỌC) */}
            <button
              onClick={() => {
                const next = !isCurtainActive;
                setIsCurtainActive(next);
                if (next) toast.info('Đã bật rèm che bài học! Kéo mép rèm để che hoặc mở dần đáp án.');
              }}
              className={`p-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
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

          {/* 🌟 10+ TEACHING UTILITY SUITE DROPDOWN MENU (ICON ONLY) */}
          <div className="relative">
            <button
              onClick={() => setIsToolsMenuOpen(!isToolsMenuOpen)}
              className={`flex items-center justify-center p-2 rounded-2xl text-xs font-black transition-all cursor-pointer border shadow-xs ${
                isToolsMenuOpen 
                  ? 'bg-slate-900 text-white border-slate-900 ring-2 ring-slate-400' 
                  : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
              }`}
              title="Bộ công cụ sư phạm (10+ tiện ích giảng dạy)"
            >
              <LayoutGrid className="w-4 h-4 text-sky-600" />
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
                      onClick={() => { toggleTeachingTool('timer'); setIsToolsMenuOpen(false); }}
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
                      onClick={() => { toggleTeachingTool('picker'); setIsToolsMenuOpen(false); }}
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
                      onClick={() => { toggleTeachingTool('scores'); setIsToolsMenuOpen(false); }}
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
                      onClick={() => { toggleTeachingTool('tts'); setIsToolsMenuOpen(false); }}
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
                      onClick={() => { toggleTeachingTool('whiteboard'); setIsToolsMenuOpen(false); }}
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
                      onClick={() => { toggleTeachingTool('dice'); setIsToolsMenuOpen(false); }}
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

                    {/* 7. Curtain */}
                    <button
                      onClick={() => { toggleTeachingTool('curtain'); setIsToolsMenuOpen(false); }}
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
          {/* 🌟 CHẾ ĐỘ TRÌNH CHIẾU SIÊU GỌN (PRESENTER MODE BUTTON) */}
          <button
            onClick={() => {
              setIsPresenterMode(true);
              toast.success('Đã bật Chế độ Trình chiếu Siêu Gọn! Nhấn P hoặc Esc để thoát.');
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-black text-xs shadow-md shadow-orange-500/20 transition-all cursor-pointer hover:scale-[1.02] active:scale-95"
            title="Chế độ trình chiếu siêu gọn khi chia sẻ màn hình dạy online (Phím P)"
          >
            <Eye className="w-3.5 h-3.5 text-slate-950" />
            <span className="hidden sm:inline">Trình Chiếu</span>
            <kbd className="hidden md:inline-block px-1 py-0.2 bg-black/20 text-slate-950 rounded font-mono text-[10px]">P</kbd>
          </button>

          {/* 🎧 AUDIO & VIDEO MEDIA PLAYER BUTTON */}
          <button
            onClick={() => setIsMediaPlayerOpen(!isMediaPlayerOpen)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              isMediaPlayerOpen 
                ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20' 
                : mediaFiles.length > 0 
                  ? 'bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
            }`}
            title="Trình phát Audio / Video bài giảng (Phím M)"
          >
            <Headphones className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Audio/Video</span>
            {mediaFiles.length > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                isMediaPlayerOpen ? 'bg-white/20 text-white' : 'bg-purple-200 text-purple-800'
              }`}>
                {mediaFiles.length}
              </span>
            )}
            <kbd className="hidden lg:inline-block px-1 py-0.2 bg-black/10 rounded font-mono text-[9px]">M</kbd>
          </button>

          {/* Bảng phím tắt Cheatsheet */}
          <button
            onClick={() => setIsShortcutsOpen(true)}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200 transition-all cursor-pointer"
            title="Bảng phím tắt nhanh cho giáo viên (?)"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* AI Teaching Assistant (Icon Only) */}
          <button
            onClick={() => setActiveSidebar(activeSidebar === 'ai' ? null : 'ai')}
            className={`p-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeSidebar === 'ai' ? 'bg-purple-600 text-white shadow-md ring-2 ring-purple-300' : 'bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200'}`}
            title="Trợ giảng AI thông minh"
          >
            <Sparkles className="w-4 h-4 text-purple-600 animate-spin-slow" />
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
      )}

      {/* 2. ENHANCED 3D FLIPBOOK READING STAGE WITH DRAG-TO-PAN */}
      <main 
        onMouseDown={handleStageMouseDown}
        onMouseMove={handleStageMouseMove}
        onMouseUp={handleStageMouseUp}
        onMouseLeave={handleStageMouseUp}
        onWheel={handleStageWheel}
        className={`relative flex-1 flex items-center justify-center overflow-hidden select-none transition-all ${
          isPresenterMode ? 'p-1 sm:p-3 bg-transparent' : 'p-2 sm:p-6 bg-slate-100/70'
        } ${
          zoomLevel > 100 && activeTool === 'cursor' && !fillModeActive
            ? isPanning ? 'cursor-grabbing' : 'cursor-grab'
            : ''
        }`}
      >
        {/* Floating helper when zoomed in */}
        {zoomLevel > 100 && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-slate-900/80 backdrop-blur-md text-white text-[11px] font-semibold px-3 py-1.5 rounded-full shadow-lg pointer-events-auto transition-all">
            <span>Phóng to {zoomLevel}% • Giữ chuột để di chuyển khung nhìn</span>
            <button
              onClick={() => {
                setZoomLevel(100);
                setPanOffset({ x: 0, y: 0 });
              }}
              className="bg-white/20 hover:bg-white/30 text-white px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition-colors"
            >
              Về 100%
            </button>
          </div>
        )}

        {/* PREV PAGE FLOATING FLIP BUTTON (HIDDEN IN PRESENTER MODE) */}
        {!isPresenterMode && (
          <button
            onClick={handlePrevPage}
            disabled={currentPage <= 1}
            className="absolute left-2 sm:left-6 z-25 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white hover:bg-sky-500 hover:text-white text-slate-700 border border-slate-200/90 shadow-lg flex items-center justify-center transition-all cursor-pointer disabled:opacity-20 disabled:cursor-not-allowed group active:scale-95 backdrop-blur-sm"
            title="Trang trước (← hoặc Phím mũi tên Trái)"
          >
            <ChevronLeft className="w-7 h-7 group-hover:-translate-x-0.5 transition-transform" />
          </button>
        )}

        {/* 3D BOOK STAGE WITH PERSPECTIVE, PAN TRANSLATE & ZOOM SCALE */}
        <div 
          className="relative max-w-7xl w-full h-full flex items-center justify-center"
          style={{ 
            transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel / 100})`, 
            transformOrigin: 'center center', 
            transition: isPanning ? 'none' : 'transform 0.15s ease-out' 
          }}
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

            {/* 3D HARDCOVER BOOK CASING WITH REALISTIC LAYERED PAPER EDGES */}
            <div 
              className="relative flex items-center justify-center p-1 sm:p-2 rounded-2xl transition-all"
              style={{
                background: `linear-gradient(135deg, ${material.coverColor ? `${material.coverColor}22` : 'rgba(15, 23, 42, 0.08)'} 0%, rgba(15, 23, 42, 0.15) 100%)`,
                boxShadow: isPresenterMode 
                  ? '0 30px 60px -12px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.1)' 
                  : '0 25px 50px -12px rgba(0,0,0,0.22), 0 0 0 1px rgba(0,0,0,0.08), inset 0 1px 2px rgba(255,255,255,0.6)'
              }}
            >
              {/* LEFT PHYSICAL PAPER THICKNESS (TẬP GIẤY ĐÃ ĐỌC BÊN TRÁI) */}
              <div 
                className="hidden sm:block absolute left-0 top-3 bottom-3 rounded-l-md border-y border-l border-slate-300 -translate-x-full transition-all duration-300 pointer-events-none opacity-80"
                style={{
                  width: `${Math.max(3, Math.min(16, Math.round((currentPage / totalPages) * 16)))}px`,
                  background: 'repeating-linear-gradient(to right, #cbd5e1 0px, #cbd5e1 1px, #f8fafc 1px, #f8fafc 3px)',
                  boxShadow: 'inset -2px 0 4px rgba(0,0,0,0.15), -2px 4px 6px rgba(0,0,0,0.08)'
                }}
              />

              {/* RIGHT PHYSICAL PAPER THICKNESS (TẬP GIẤY CHƯA ĐỌC BÊN PHẢI) */}
              <div 
                className="hidden sm:block absolute right-0 top-3 bottom-3 rounded-r-md border-y border-r border-slate-300 translate-x-full transition-all duration-300 pointer-events-none opacity-80"
                style={{
                  width: `${Math.max(3, Math.min(16, Math.round(((totalPages - currentPage) / totalPages) * 16)))}px`,
                  background: 'repeating-linear-gradient(to left, #cbd5e1 0px, #cbd5e1 1px, #f8fafc 1px, #f8fafc 3px)',
                  boxShadow: 'inset 2px 0 4px rgba(0,0,0,0.15), 2px 4px 6px rgba(0,0,0,0.08)'
                }}
              />

              {/* MAIN BOOK SPREAD WRAPPER (SEAMLESS SPINE - NO MIDDLE LINE) */}
              <div 
                className="relative flex bg-[#fdfbf7] rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.12),0_0_0_1px_rgba(0,0,0,0.06)] overflow-hidden"
                style={{
                  aspectRatio: `${(material.pageAspectRatio || leftPageData?.aspectRatio || 0.707) * (viewMode === 'double' ? 2 : 1)}`,
                  maxHeight: isPresenterMode ? '94vh' : '84vh',
                  maxWidth: viewMode === 'double' ? '94vw' : isPresenterMode ? '88vw' : '65vw',
                  width: '100%',
                  height: 'auto',
                  boxShadow: isPresenterMode 
                    ? '0 25px 50px -12px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.1)' 
                    : '0 20px 40px -10px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.08), inset 0 0 20px rgba(0,0,0,0.02)'
                }}
              >
              <AnimatePresence mode="sync" initial={false} custom={flipDirection}>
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
                    else if (activeTool === 'text') handleCreateTextBoxOnPage(leftPageNum, e);
                    else if (activeTool === 'sticky') handleCreateStickyNoteOnPage(leftPageNum, e);
                  }}
                  className={`relative flex-1 h-full bg-[#fdfbf7] text-slate-900 select-text flex flex-col overflow-hidden ${
                    fillModeActive || activeTool === 'sticky' ? 'cursor-cell ring-2 ring-sky-400/50 ring-inset' : activeTool === 'text' ? 'cursor-text ring-2 ring-sky-400/50 ring-inset' : ''
                  }`}
                  style={{ backfaceVisibility: 'hidden', perspective: 1800, transformStyle: 'preserve-3d' }}
                >
                {leftPageData?.imageUrl ? (
                  <div className="relative w-full h-full flex items-center justify-center bg-white overflow-hidden group">
                    <img 
                      src={leftPageData.imageUrl} 
                      alt={`Trang ${leftPageNum}`}
                      loading="lazy"
                      decoding="async"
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

                {/* 🌟 TEXT BOXES ON LEFT PAGE */}
                <PageTextBoxesLayer
                  pageNumber={leftPageNum}
                  textBoxes={textBoxes}
                  onUpdateTextBox={handleUpdateTextBox}
                  onDeleteTextBox={handleDeleteTextBox}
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
                      else if (activeTool === 'text') handleCreateTextBoxOnPage(rightPageNum, e);
                      else if (activeTool === 'sticky') handleCreateStickyNoteOnPage(rightPageNum, e);
                    }}
                    className={`relative flex-1 h-full bg-[#faf7f2] text-slate-900 select-text flex flex-col overflow-hidden ${
                      fillModeActive || activeTool === 'sticky' ? 'cursor-cell ring-2 ring-sky-400/50 ring-inset' : activeTool === 'text' ? 'cursor-text ring-2 ring-sky-400/50 ring-inset' : ''
                    }`}
                    style={{ backfaceVisibility: 'hidden', perspective: 1800, transformStyle: 'preserve-3d' }}
                  >
                  {rightPageNum && rightPageNum <= totalPages ? (
                    rightPageData?.imageUrl ? (
                      <div className="relative w-full h-full flex items-center justify-center bg-white overflow-hidden group">
                        <img 
                          src={rightPageData.imageUrl} 
                          alt={`Trang ${rightPageNum}`}
                          loading="lazy"
                          decoding="async"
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

                  {/* 🌟 TEXT BOXES ON RIGHT PAGE */}
                  {rightPageNum && (
                    <PageTextBoxesLayer
                      pageNumber={rightPageNum}
                      textBoxes={textBoxes}
                      onUpdateTextBox={handleUpdateTextBox}
                      onDeleteTextBox={handleDeleteTextBox}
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
            </div>
          </div>
        </div>
      </div>

        {/* NEXT PAGE FLOATING FLIP BUTTON (HIDDEN IN PRESENTER MODE) */}
        {!isPresenterMode && (
          <button
            onClick={handleNextPage}
            disabled={currentPage >= totalPages}
            className="absolute right-2 sm:right-6 z-25 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white hover:bg-sky-500 hover:text-white text-slate-700 border border-slate-200/90 shadow-lg flex items-center justify-center transition-all cursor-pointer disabled:opacity-20 disabled:cursor-not-allowed group active:scale-95 backdrop-blur-sm"
            title="Trang tiếp theo (→ hoặc Phím cách/Phím mũi tên Phải)"
          >
            <ChevronRight className="w-7 h-7 group-hover:translate-x-0.5 transition-transform" />
          </button>
        )}
      </main>

      {/* 🌟 FLOATING MINIMALIST PRESENTER TOOLBAR (CHẾ ĐỘ TRÌNH CHIẾU SIÊU GỌN KHI CHIA SẺ MÀN HÌNH) */}
      {isPresenterMode && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 bg-slate-900/95 backdrop-blur-xl text-white px-3 py-2 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.7)] border border-slate-700/80 animate-in fade-in slide-in-from-bottom-4 duration-200 select-none">
          {/* Page Navigation */}
          <div className="flex items-center gap-1 bg-slate-800/90 px-2 py-1 rounded-xl border border-slate-700">
            <button
              onClick={handlePrevPage}
              disabled={currentPage <= 1}
              className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 disabled:opacity-30 cursor-pointer transition-colors"
              title="Trang trước (← / PageUp)"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-xs font-black px-1.5 text-sky-400 min-w-[55px] text-center">
              {currentPage} / {totalPages}
            </span>

            <button
              onClick={handleNextPage}
              disabled={currentPage >= totalPages}
              className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 disabled:opacity-30 cursor-pointer transition-colors"
              title="Trang tiếp theo (→ / Space / PageDown)"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="h-5 w-px bg-slate-700 mx-0.5" />

          {/* Text Box (T) */}
          <button
            onClick={() => {
              setActiveTool(prev => prev === 'text' ? 'cursor' : 'text');
              setFillModeActive(false);
            }}
            className={`relative p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
              activeTool === 'text' ? 'bg-sky-500 text-white shadow-md ring-1 ring-sky-300' : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Hộp văn bản / Gõ chữ vào trang (Phím T)"
          >
            <Type className="w-4 h-4" />
            <span className="text-[10px] font-mono opacity-60">T</span>
          </button>

          {/* Laser Pointer (L) */}
          <button
            onClick={() => {
              setActiveTool(prev => prev === 'laser' ? 'cursor' : 'laser');
              setFillModeActive(false);
            }}
            className={`relative p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
              activeTool === 'laser' ? 'bg-rose-500 text-white shadow-md ring-1 ring-rose-300' : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Bút Laser chỉ điểm (Phím L)"
          >
            <Eye className="w-4 h-4 text-rose-400" />
            <span className="text-[10px] font-mono opacity-60">L</span>
          </button>

          {/* Spotlight (S) */}
          <button
            onClick={() => setIsSpotlightActive(!isSpotlightActive)}
            className={`relative p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
              isSpotlightActive ? 'bg-amber-500 text-slate-950 font-black shadow-md ring-1 ring-amber-300' : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Đèn rọi Spotlight thu hút chú ý (Phím S)"
          >
            <Sparkles className="w-4 h-4" />
            <span className="text-[10px] font-mono opacity-60">S</span>
          </button>

          {/* Curtain (C) */}
          <button
            onClick={() => setIsCurtainActive(!isCurtainActive)}
            className={`relative p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
              isCurtainActive ? 'bg-purple-600 text-white shadow-md ring-1 ring-purple-300' : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Rèm che bài học & giấu đáp án (Phím C)"
          >
            <EyeOff className="w-4 h-4" />
            <span className="text-[10px] font-mono opacity-60">C</span>
          </button>

          {/* Blackout (B) */}
          <button
            onClick={() => setIsBlackoutActive(!isBlackoutActive)}
            className={`relative p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
              isBlackoutActive ? 'bg-slate-600 text-white shadow-md ring-1 ring-slate-400' : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Màn hình tối tập trung nghe giảng (Phím B)"
          >
            <div className="w-3.5 h-3.5 rounded bg-black border border-slate-500" />
            <span className="text-[10px] font-mono opacity-60">B</span>
          </button>

          {/* Audio / Video Player in Presenter Mode (M) */}
          <button
            onClick={() => setIsMediaPlayerOpen(!isMediaPlayerOpen)}
            className={`relative p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
              isMediaPlayerOpen ? 'bg-purple-600 text-white shadow-md ring-1 ring-purple-300' : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Trình phát Audio & Video bài giảng (Phím M)"
          >
            <Headphones className="w-4 h-4 text-purple-400" />
            {mediaFiles.length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400 absolute top-1 right-1" />
            )}
            <span className="text-[10px] font-mono opacity-60">M</span>
          </button>

          <div className="h-5 w-px bg-slate-700 mx-0.5" />

          {/* Timer */}
          <button
            onClick={() => setIsTimerOpen(true)}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Đồng hồ đếm ngược"
          >
            <Timer className="w-4 h-4 text-emerald-400" />
          </button>

          {/* Random Student Picker */}
          <button
            onClick={() => setIsPickerOpen(true)}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Gọi tên học sinh ngẫu nhiên"
          >
            <Users className="w-4 h-4 text-amber-400" />
          </button>

          {/* Shortcuts Modal */}
          <button
            onClick={() => setIsShortcutsOpen(true)}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Bảng phím tắt (?)"
          >
            <HelpCircle className="w-4 h-4 text-sky-400" />
          </button>

          {/* Exit Presenter Mode */}
          <button
            onClick={() => setIsPresenterMode(false)}
            className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ml-1"
            title="Thoát chế độ trình chiếu (Esc / Phím P)"
          >
            <X className="w-3.5 h-3.5" />
            <span>Thoát</span>
          </button>
        </div>
      )}

      {/* BOTTOM CONTROL DOCK & PAGINATION BAR (HIDDEN IN PRESENTER MODE) */}
      {!isPresenterMode && (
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

            {/* Audio / Video Dock Button */}
            <button
              onClick={() => setIsMediaPlayerOpen(!isMediaPlayerOpen)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                isMediaPlayerOpen ? 'bg-purple-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              title="Trình phát Audio / Video bài giảng kèm Phụ đề tiếng Anh (Phím M)"
            >
              <Headphones className={`w-4 h-4 ${isMediaPlayerOpen ? 'text-white' : 'text-purple-600'}`} />
              <span className="hidden sm:inline">Media ({mediaFiles.length})</span>
              {mediaFiles.length > 0 && (
                <span className="hidden md:inline-flex items-center gap-1 text-[10px] opacity-90 font-mono">
                  {mediaFiles.filter(m => m.type === 'audio').length > 0 && (
                    <span className="px-1 py-0.2 rounded bg-purple-500/20">🎵{mediaFiles.filter(m => m.type === 'audio').length}</span>
                  )}
                  {mediaFiles.filter(m => m.type === 'video').length > 0 && (
                    <span className="px-1 py-0.2 rounded bg-sky-500/20">🎬{mediaFiles.filter(m => m.type === 'video').length}</span>
                  )}
                </span>
              )}
            </button>
          </div>

          {/* CENTER DOCK: FAST PAGE JUMP, SCRUBBER & SLIDESHOW */}
          <div className="flex items-center gap-2 sm:gap-3 bg-slate-100/90 px-3 py-1.5 rounded-2xl border border-slate-200 shadow-xs">
            <button
              onClick={() => turnToPage(1)}
              disabled={currentPage <= 1}
              className="p-1 rounded-lg text-slate-500 hover:text-slate-900 disabled:opacity-20 cursor-pointer transition-colors"
              title="Về trang đầu"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>

            {/* Interactive Page Scrubber Slider */}
            <div className="hidden lg:flex items-center gap-2">
              <input
                type="range"
                min={1}
                max={totalPages}
                value={currentPage}
                onChange={(e) => turnToPage(parseInt(e.target.value))}
                className="w-24 xl:w-32 h-1.5 bg-slate-300 rounded-lg appearance-none cursor-pointer accent-sky-600"
                title={`Kéo thanh trượt: Trang ${currentPage} / ${totalPages} (${Math.round((currentPage / totalPages) * 100)}%)`}
              />
            </div>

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
              className="p-1 rounded-lg text-slate-500 hover:text-slate-900 disabled:opacity-20 cursor-pointer transition-colors"
              title="Đến trang cuối"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>

            {/* Auto Slideshow Play/Pause */}
            <button
              onClick={() => setIsAutoPlaying(!isAutoPlaying)}
              className={`p-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${isAutoPlaying ? 'bg-emerald-600 text-white animate-pulse shadow-xs' : 'text-slate-500 hover:text-slate-900'}`}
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

            {/* Zoom Controls up to 400% */}
            <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-0.5 border border-slate-200">
              <button
                onClick={() => {
                  const nextZoom = Math.max(50, zoomLevel - 25);
                  setZoomLevel(nextZoom);
                  if (nextZoom <= 100) setPanOffset({ x: 0, y: 0 });
                }}
                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                title="Thu nhỏ (-25%)"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  setZoomLevel(100);
                  setPanOffset({ x: 0, y: 0 });
                }}
                className="text-[11px] font-bold text-slate-700 px-1 min-w-[36px] text-center hover:text-sky-600 hover:underline cursor-pointer"
                title="Nhấp để đặt lại 100%"
              >
                {zoomLevel}%
              </button>
              <button
                onClick={() => setZoomLevel(Math.min(400, zoomLevel + 25))}
                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                title="Phóng to đến 400% (+25%)"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </footer>
      )}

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
                            saveMaterialReadingState(material.id, { bookmarks: filtered }).catch(console.warn);
                            if (onUpdateMaterial) onUpdateMaterial({ ...material, bookmarks: filtered });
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
                  {safePages.map(page => (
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
                          <img 
                            src={page.imageUrl} 
                            alt={`Trang ${page.pageNumber}`} 
                            loading="lazy"
                            decoding="async"
                            className="max-w-full max-h-full object-contain" 
                          />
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
      <ClassroomCurtainOverlay active={isCurtainActive} onClose={() => setIsCurtainActive(false)} />
      <WhiteboardModal isOpen={isWhiteboardOpen} onClose={() => setIsWhiteboardOpen(false)} />
      <TextToSpeechModal 
        isOpen={isTtsOpen} 
        onClose={() => setIsTtsOpen(false)} 
      />
      <DiceAndTeamsModal isOpen={isDiceTeamsOpen} onClose={() => setIsDiceTeamsOpen(false)} students={students} />

      {/* 🌟 SPOTLIGHT, BLACKOUT & SHORTCUTS OVERLAYS */}
      <SpotlightOverlay active={isSpotlightActive} onClose={() => setIsSpotlightActive(false)} />
      <BlackoutOverlay active={isBlackoutActive} onClose={() => setIsBlackoutActive(false)} />
      <KeyboardShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />

      {/* 🎧 AUDIO & VIDEO MEDIA PLAYER FLOATING SUITE */}
      <MaterialMediaPlayer
        mediaFiles={mediaFiles}
        onAddMedia={handleAddMedia}
        onUpdateMedia={handleUpdateMedia}
        onRemoveMedia={handleRemoveMedia}
        isPresenterMode={isPresenterMode}
        isOpen={isMediaPlayerOpen}
        onClose={() => setIsMediaPlayerOpen(false)}
      />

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
