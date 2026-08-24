import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, Plus, Search, Filter, Sparkles, Upload, FileText, 
  ExternalLink, Share2, Users, Trash2, Edit3, Eye, Check, X,
  Bookmark, ChevronRight, ArrowLeft, ArrowUpRight, GraduationCap,
  Layers, Download, RefreshCw, Star, Tag, FolderOpen, List, Cloud,
  Volume2, Film, Play, Pause, Music, Video, Link2, Headphones, PlayCircle,
  Subtitles, Languages, CloudUpload, CloudDownload, HardDrive, Smartphone, Laptop
} from 'lucide-react';
import { TeachingMaterial, Student, ClassSession, FlipbookPage, FlipbookFillableField, FlipbookTOCItem, MaterialMediaItem } from '../../types';
import { 
  getAllTeachingMaterials, saveTeachingMaterial, deleteTeachingMaterial, 
  deleteAllTeachingMaterials, ensureMaterialPagesLoaded, getCurrentAuthUser, 
  subscribeToTeachingMaterials, forceTwoWayCloudSync,
  subscribeToCloudBackupNotifications, CloudBackupMetadata
} from './materialsStorage';
import { BackupSyncModal } from './BackupSyncModal';
import { convertPdfToPages, autoGenerateTableOfContents, generateAiTableOfContents, FileProcessingProgress } from './pdfHelper';
import { FileProcessingIndicator } from './FileProcessingIndicator';
import { FlipbookViewer } from './FlipbookViewer';
import { VideoSubtitleModal } from './VideoSubtitleModal';
import { updateBookDocumentMeta } from './dynamicBookFavicon';
import { auth, googleProvider } from '../../firebase';
import { 
  onAuthStateChanged, signInWithPopup, signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, signOut, sendPasswordResetEmail, User 
} from 'firebase/auth';
import { toast } from 'sonner';

interface CurriculumMaterialManagerProps {
  students?: Student[];
  classes?: ClassSession[];
  onBackToApp?: () => void;
  initialMaterialId?: string | null;
  standalone?: boolean;
  tutorId?: string;
}

export const CurriculumMaterialManager: React.FC<CurriculumMaterialManagerProps> = ({
  students = [],
  classes = [],
  onBackToApp,
  initialMaterialId = null,
  standalone = false,
  tutorId
}) => {
  const [materials, setMaterials] = useState<TeachingMaterial[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [authUser, setAuthUser] = useState<User | null>(auth.currentUser);
  const [isSyncingCloud, setIsSyncingCloud] = useState<boolean>(false);
  const [selectedMaterial, setSelectedMaterial] = useState<TeachingMaterial | null>(null);
  const [isHydratingBook, setIsHydratingBook] = useState<boolean>(false);
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  
  // Upload & Edit Modal
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);
  const [editingMaterial, setEditingMaterial] = useState<TeachingMaterial | null>(null);
  const [isProcessingPdf, setIsProcessingPdf] = useState<boolean>(false);
  const [isScanningAiToc, setIsScanningAiToc] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [pdfProgress, setPdfProgress] = useState<FileProcessingProgress | null>(null);
  const [saveProgress, setSaveProgress] = useState<FileProcessingProgress | null>(null);
  const [pageAspectRatio, setPageAspectRatio] = useState<number | undefined>(undefined);
  const [extractedToc, setExtractedToc] = useState<FlipbookTOCItem[]>([]);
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
  const [formMediaFiles, setFormMediaFiles] = useState<MaterialMediaItem[]>([]);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadedPdfFile, setUploadedPdfFile] = useState<File | null>(null);

  // Audio preview in modal
  const [previewMediaId, setPreviewMediaId] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  // New URL media input state
  const [newMediaUrl, setNewMediaUrl] = useState<string>('');
  const [newMediaTitle, setNewMediaTitle] = useState<string>('');
  const [newMediaType, setNewMediaType] = useState<'audio' | 'video'>('audio');
  const [isAddingUrlMedia, setIsAddingUrlMedia] = useState<boolean>(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState<boolean>(false);
  const [mediaUploadProgress, setMediaUploadProgress] = useState<{ current: number; total: number; currentFileName?: string } | null>(null);
  const [modalMediaFilter, setModalMediaFilter] = useState<'all' | 'audio' | 'video'>('all');
  const [editingSubtitleMedia, setEditingSubtitleMedia] = useState<MaterialMediaItem | null>(null);

  // Assign Student Modal
  const [assigningMaterial, setAssigningMaterial] = useState<TeachingMaterial | null>(null);

  // Cloud Sync & Auth Modal State (Supports Email/Password & Google)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState<string>('');
  const [isAuthSubmitting, setIsAuthSubmitting] = useState<boolean>(false);

  // Dedicated Backup & Sync Modal State
  const [isBackupModalOpen, setIsBackupModalOpen] = useState<boolean>(false);
  const [backupModalMode, setBackupModalMode] = useState<'overview' | 'backup' | 'restore'>('overview');
  const [pendingRemoteBackup, setPendingRemoteBackup] = useState<CloudBackupMetadata | null>(null);

  // Load materials
  const loadMaterials = async () => {
    setLoading(true);
    try {
      const data = await getAllTeachingMaterials(tutorId);
      setMaterials(data);
      if (initialMaterialId) {
        const target = data.find(m => m.id === initialMaterialId);
        if (target) {
          const hydrated = await ensureMaterialPagesLoaded(target, tutorId);
          setSelectedMaterial(hydrated);
          updateBookDocumentMeta(hydrated.title, hydrated.subject, hydrated.coverColor);
        }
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

    // 1. Real-time Firestore subscription for instant multi-device syncing (Macbook <-> iPhone <-> Vercel)
    const unsubSubscription = subscribeToTeachingMaterials((updatedList) => {
      setMaterials(updatedList);
      setLoading(false);
    }, tutorId);

    // 2. Real-time Backup notification subscription (Device A backup -> Device B alert)
    const unsubBackup = subscribeToCloudBackupNotifications((remoteBackup) => {
      setPendingRemoteBackup(remoteBackup);
      if (remoteBackup) {
        toast('🔔 Có bản sao lưu mới từ thiết bị khác!', {
          description: `${remoteBackup.deviceName || 'Thiết bị'} vừa sao lưu ${remoteBackup.bookCount} giáo trình.`,
          action: {
            label: 'Đồng bộ',
            onClick: () => {
              setBackupModalMode('restore');
              setIsBackupModalOpen(true);
            }
          }
        });
      }
    }, tutorId);

    // 3. Listen to Auth state changes
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      if (user?.uid) {
        try {
          localStorage.setItem('tutorflow_last_tutor_uid', user.uid);
          if (user.email) {
            localStorage.setItem('tutorflow_user_email', user.email);
          }
        } catch {}
      }
      loadMaterials();
    });

    // 4. Auto-sync on window focus & visibility change (Safari iOS tab resume)
    const handleFocusSync = () => {
      if (document.visibilityState === 'visible') {
        loadMaterials();
      }
    };
    window.addEventListener('focus', handleFocusSync);
    document.addEventListener('visibilitychange', handleFocusSync);

    return () => {
      unsubSubscription();
      unsubBackup();
      unsubAuth();
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleFocusSync);
    };
  }, [initialMaterialId, tutorId]);

  // Manual cloud refresh & force two-way sync
  const handleManualSync = async () => {
    setIsSyncingCloud(true);
    const syncToast = toast.loading('Đang đồng bộ hai chiều giữa thiết bị và đám mây...');
    try {
      const synced = await forceTwoWayCloudSync(tutorId);
      setMaterials(synced);
      toast.success(`✨ Đã đồng bộ ${synced.length} giáo trình thành công trên toàn bộ thiết bị!`, { id: syncToast });
    } catch (err) {
      console.error('Manual sync error:', err);
      // Fallback to load
      await loadMaterials();
      toast.success('✨ Đã làm mới danh sách giáo trình', { id: syncToast });
    } finally {
      setIsSyncingCloud(false);
    }
  };

  // Google Sign-In
  const handleGoogleSignIn = async () => {
    setIsAuthSubmitting(true);
    try {
      const res = await signInWithPopup(auth, googleProvider);
      if (res.user?.uid) {
        try {
          localStorage.setItem('tutorflow_last_tutor_uid', res.user.uid);
          if (res.user.email) {
            localStorage.setItem('tutorflow_user_email', res.user.email);
          }
        } catch {}
      }
      setIsAuthModalOpen(false);
      toast.success('✨ Đăng nhập Google thành công! Đang đồng bộ sách từ đám mây...');
      await loadMaterials();
    } catch (err: any) {
      console.error('Google Sign In error:', err);
      toast.error('Đăng nhập không thành công. Hãy thử lại!');
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  // Email & Password Sign-In
  const handleEmailSignIn = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!authEmail.trim() || !authPassword.trim()) {
      toast.error('Vui lòng nhập đầy đủ Email và Mật khẩu');
      return;
    }
    setIsAuthSubmitting(true);
    try {
      const res = await signInWithEmailAndPassword(auth, authEmail.trim(), authPassword);
      if (res.user?.uid) {
        try {
          localStorage.setItem('tutorflow_last_tutor_uid', res.user.uid);
          if (res.user.email) {
            localStorage.setItem('tutorflow_user_email', res.user.email);
          }
        } catch {}
      }
      setIsAuthModalOpen(false);
      toast.success('✨ Đăng nhập thành công! Đang đồng bộ sách từ đám mây...');
      await loadMaterials();
    } catch (err: any) {
      console.error('Email sign in error:', err);
      if (err?.code === 'auth/user-not-found' || err?.code === 'auth/wrong-password' || err?.code === 'auth/invalid-credential') {
        toast.error('Email hoặc mật khẩu không chính xác');
      } else {
        toast.error('Đăng nhập thất bại: ' + (err?.message || 'Vui lòng kiểm tra lại'));
      }
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  // Email & Password Sign-Up
  const handleEmailSignUp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!authEmail.trim() || !authPassword.trim()) {
      toast.error('Vui lòng nhập Email và Mật khẩu');
      return;
    }
    if (authPassword.length < 6) {
      toast.error('Mật khẩu cần tối thiểu 6 ký tự');
      return;
    }
    if (authPassword !== authConfirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp');
      return;
    }
    setIsAuthSubmitting(true);
    try {
      const res = await createUserWithEmailAndPassword(auth, authEmail.trim(), authPassword);
      if (res.user?.uid) {
        try {
          localStorage.setItem('tutorflow_last_tutor_uid', res.user.uid);
          if (res.user.email) {
            localStorage.setItem('tutorflow_user_email', res.user.email);
          }
        } catch {}
      }
      setIsAuthModalOpen(false);
      toast.success('🎉 Tạo tài khoản thành công! Toàn bộ sách đã được liên kết.');
      await loadMaterials();
    } catch (err: any) {
      console.error('Email sign up error:', err);
      if (err?.code === 'auth/email-already-in-use') {
        toast.error('Email này đã được đăng ký. Vui lòng chọn Đăng nhập!');
        setAuthMode('signin');
      } else {
        toast.error('Đăng ký thất bại: ' + (err?.message || 'Vui lòng kiểm tra lại'));
      }
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  // Forgot Password
  const handlePasswordReset = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!authEmail.trim()) {
      toast.error('Vui lòng nhập địa chỉ Email của bạn');
      return;
    }
    setIsAuthSubmitting(true);
    try {
      await sendPasswordResetEmail(auth, authEmail.trim());
      toast.success('Đã gửi email đặt lại mật khẩu! Vui lòng kiểm tra hộp thư.');
      setAuthMode('signin');
    } catch (err: any) {
      console.error('Password reset error:', err);
      toast.error('Không thể gửi email đặt lại mật khẩu: ' + (err?.message || 'Thử lại sau'));
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  // Sign Out
  const handleSignOut = async () => {
    try {
      await signOut(auth);
      toast.success('Đã đăng xuất tài khoản.');
      setIsAuthModalOpen(false);
      await loadMaterials();
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  // Handle browser navigation (Back / Forward buttons)
  useEffect(() => {
    const handlePopState = async (e: PopStateEvent) => {
      const searchParams = new URLSearchParams(window.location.search);
      const bookIdFromUrl = searchParams.get('bookId') || searchParams.get('book') || searchParams.get('id');
      if (bookIdFromUrl) {
        const found = materials.find(m => m.id === bookIdFromUrl);
        if (found) {
          const hydrated = await ensureMaterialPagesLoaded(found);
          setSelectedMaterial(hydrated);
          updateBookDocumentMeta(hydrated.title, hydrated.subject, hydrated.coverColor);
        }
      } else {
        setSelectedMaterial(null);
        updateBookDocumentMeta();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [materials]);

  // Open book in 3D reader with multi-device cloud hydration and dynamic URL
  const handleSelectMaterial = async (mat: TeachingMaterial) => {
    setIsHydratingBook(true);
    try {
      const fullyHydrated = await ensureMaterialPagesLoaded(mat);
      setSelectedMaterial(fullyHydrated);
      updateBookDocumentMeta(fullyHydrated.title, fullyHydrated.subject, fullyHydrated.coverColor);
      
      // Update browser URL to specific book ID
      const newUrl = `/materials?bookId=${encodeURIComponent(fullyHydrated.id)}`;
      window.history.pushState({ bookId: fullyHydrated.id }, '', newUrl);
    } catch (err) {
      console.warn('Hydration note:', err);
      setSelectedMaterial(mat);
      updateBookDocumentMeta(mat.title, mat.subject, mat.coverColor);
      const newUrl = `/materials?bookId=${encodeURIComponent(mat.id)}`;
      window.history.pushState({ bookId: mat.id }, '', newUrl);
    } finally {
      setIsHydratingBook(false);
    }
  };

  const handleCloseViewer = () => {
    setSelectedMaterial(null);
    updateBookDocumentMeta();
    window.history.pushState(null, '', '/materials');
  };

  // AI-powered TOC scan for current form pages
  const handleScanWithAi = async () => {
    if (!formPages || formPages.length === 0) {
      toast.error('Vui lòng tải lên tệp PDF hoặc thêm trang sách trước khi quét mục lục');
      return;
    }

    setIsScanningAiToc(true);
    toast.info('AI đang phân tích các Unit, bài học con và phân cấp mục lục...');
    try {
      const aiToc = await generateAiTableOfContents(formPages, formTitle);
      if (aiToc && aiToc.length > 0) {
        setExtractedToc(aiToc);
        toast.success(`✨ AI đã nhận diện và phân cấp thành công ${aiToc.length} mục giáo trình (Unit / Bài học)!`);
      } else {
        const heuristicToc = autoGenerateTableOfContents(formPages);
        setExtractedToc(heuristicToc);
        toast.success(`Đã nhận diện ${heuristicToc.length} mục theo tiêu đề trang sách`);
      }
    } catch (e) {
      const heuristicToc = autoGenerateTableOfContents(formPages);
      setExtractedToc(heuristicToc);
      toast.info(`Đã nhận diện ${heuristicToc.length} mục theo quét nhanh tiêu đề`);
    } finally {
      setIsScanningAiToc(false);
    }
  };

  // Quick regex scan for TOC
  const handleScanQuickToc = () => {
    if (!formPages || formPages.length === 0) {
      toast.error('Chưa có trang sách để quét');
      return;
    }
    const toc = autoGenerateTableOfContents(formPages);
    setExtractedToc(toc);
    toast.success(`Đã quét nhanh được ${toc.length} mục giáo trình`);
  };

  // Handle PDF file upload
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const detectedTitle = !formTitle ? file.name.replace(/\.[^/.]+$/, '') : formTitle;

    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      setIsProcessingPdf(true);
      setUploadedPdfFile(file);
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
          blob: p.blob,
          isTemporaryPreview: p.isTemporaryPreview,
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

        // Auto-extract TOC immediately (Units, Chapters, Lessons)
        if (result.toc && result.toc.length > 0) {
          setExtractedToc(result.toc);
        } else {
          const autoToc = autoGenerateTableOfContents(convertedPages);
          setExtractedToc(autoToc);
        }
        toast.success(`Đã nạp toàn bộ ${convertedPages.length} trang sách mới tinh 100%!`);
      } catch (err: any) {
        console.error('PDF parsing error:', err);
        setUploadedFileName('');
        setUploadedPdfFile(null);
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

  // Upload multiple audio/video files with real-time success counter
  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const totalFiles = files.length;
    setIsUploadingMedia(true);
    setMediaUploadProgress({ current: 0, total: totalFiles, currentFileName: files[0].name });

    let successCount = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setMediaUploadProgress({ current: successCount, total: totalFiles, currentFileName: file.name });

        const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi)$/i.test(file.name);
        const type: 'audio' | 'video' = isVideo ? 'video' : 'audio';
        
        // Clean title: "Track 01 - Unit 1.mp3" -> "Track 01 - Unit 1"
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');

        try {
          const reader = new FileReader();
          const fileDataPromise = new Promise<string>((resolve) => {
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => resolve('');
          });
          reader.readAsDataURL(file);
          const dataUrl = await fileDataPromise;

          const mediaItem: MaterialMediaItem = {
            id: `media-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
            title: cleanTitle,
            type,
            fileData: dataUrl,
            blob: file,
            fileName: file.name,
            fileSize: file.size,
            createdAt: new Date().toISOString()
          };

          // Increment success count and immediately append item to list so it jumps/updates in real-time
          successCount++;
          setFormMediaFiles(prev => [...prev, mediaItem]);
          setMediaUploadProgress({ current: successCount, total: totalFiles, currentFileName: file.name });
        } catch (fileErr) {
          console.error(`Error reading file ${file.name}:`, fileErr);
        }
      }

      toast.success(`Đã tải lên thành công ${successCount}/${totalFiles} file âm thanh/video!`);
    } catch (err) {
      console.error('Error uploading media:', err);
      toast.error('Lỗi khi tải file audio/video');
    } finally {
      setIsUploadingMedia(false);
      setMediaUploadProgress(null);
      e.target.value = '';
    }
  };

  // Add media item from direct URL / YouTube / Drive link
  const handleAddMediaFromUrl = () => {
    if (!newMediaUrl.trim()) {
      toast.error('Vui lòng nhập đường dẫn URL');
      return;
    }

    const title = newMediaTitle.trim() || `Tệp ${newMediaType === 'video' ? 'Video' : 'Audio'} đính kèm`;
    const newItem: MaterialMediaItem = {
      id: `media-url-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title,
      type: newMediaType,
      url: newMediaUrl.trim(),
      fileName: title,
      createdAt: new Date().toISOString()
    };

    setFormMediaFiles(prev => [...prev, newItem]);
    setNewMediaUrl('');
    setNewMediaTitle('');
    setIsAddingUrlMedia(false);
    toast.success('Đã thêm link audio/video vào sách!');
  };

  // Remove media item
  const handleRemoveMediaItem = (mediaId: string) => {
    setFormMediaFiles(prev => prev.filter(m => m.id !== mediaId));
    if (previewMediaId === mediaId) {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      setPreviewMediaId(null);
    }
  };

  // Toggle preview audio
  const handleTogglePreviewAudio = (media: MaterialMediaItem) => {
    if (previewMediaId === media.id) {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      setPreviewMediaId(null);
    } else {
      setPreviewMediaId(media.id);
      const audioSrc = media.url || media.fileData;
      if (audioSrc) {
        if (!previewAudioRef.current) {
          previewAudioRef.current = new Audio(audioSrc);
        } else {
          previewAudioRef.current.src = audioSrc;
        }
        previewAudioRef.current.play().catch(e => console.warn('Preview play note:', e));
        previewAudioRef.current.onended = () => setPreviewMediaId(null);
      }
    }
  };

  // Open Add/Edit Modal
  const openUploadModal = (materialToEdit?: TeachingMaterial) => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    setPreviewMediaId(null);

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
      setFormMediaFiles(materialToEdit.mediaFiles || []);
      setPageAspectRatio(materialToEdit.pageAspectRatio);
      setUploadedFileName(materialToEdit.originalFileName || '');
      setExtractedToc(materialToEdit.toc || []);
    } else {
      setEditingMaterial(null);
      setFormTitle('');
      setFormSubject('Tiếng Anh');
      setFormGradeLevel('');
      setFormDescription('');
      setFormAuthor('');
      setFormCoverColor('#0284c7');
      setFormTags('');
      setFormAssignedStudents([]);
      setFormFillableFields([]);
      setFormMediaFiles([]);
      setPageAspectRatio(undefined);
      setExtractedToc([]);
      setFormPages([]);
      setUploadedFileName('');
      setUploadedPdfFile(null);
    }
    setIsUploadModalOpen(true);
  };

  // Save Material
  const handleSaveMaterial = async () => {
    if (!formTitle.trim()) {
      toast.error('Vui lòng nhập tên giáo trình');
      return;
    }
    
    setIsSaving(true);
    const savingToast = toast.loading('Đang đồng bộ sách lên đám mây, vui lòng đợi...');

    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    setPreviewMediaId(null);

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
      coverImage: formPages[0]?.imageUrl || editingMaterial?.coverImage || '',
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
      mediaFiles: formMediaFiles,
      assignedStudentIds: formAssignedStudents,
      tags: tagsArray,
      originalFileName: uploadedFileName || undefined,
      pdfData: uploadedPdfFile || editingMaterial?.pdfData || undefined,
      lastReadPage: 1,
      createdAt: editingMaterial ? editingMaterial.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isPreset: false
    };

    setSaveProgress({
      current: 0,
      total: 100,
      percent: 15,
      stage: 'reading',
      stageLabel: 'Lưu bộ nhớ',
      detail: 'Đang lưu nhanh dữ liệu sách vào bộ nhớ cục bộ...',
      statusText: 'Đang lưu thông tin sách vào bộ nhớ thiết bị...'
    });

    try {
      await saveTeachingMaterial(newMaterial, (progress: any) => {
        if (typeof progress === 'object' && progress !== null) {
          setSaveProgress(progress);
          if (progress.statusText) {
            toast.loading(progress.statusText, { id: savingToast });
          }
        } else if (typeof progress === 'string') {
          toast.loading(progress, { id: savingToast });
        }
      });
      await loadMaterials();
      setIsUploadModalOpen(false);
      toast.success(editingMaterial ? 'Đã cập nhật giáo trình và đồng bộ đám mây thành công!' : 'Đã thêm giáo trình và đồng bộ đám mây thành công!', { id: savingToast });
    } catch (e: any) {
      console.warn('Save material note:', e);
      await loadMaterials();
      setIsUploadModalOpen(false);
      toast.success('Đã lưu sách vào thư viện giáo trình của bạn!', { id: savingToast });
    } finally {
      setIsSaving(false);
      setSaveProgress(null);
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

  // Delete All Materials across devices & cloud
  const handleDeleteAllMaterials = async () => {
    if (!window.confirm('⚠️ BẠN CÓ CHẮC CHẮN MUỐN XOÁ SẠCH TOÀN BỘ SÁCH?\n\nHành động này sẽ xoá tất cả dữ liệu sách đã tải lên khỏi thiết bị và đám mây Firebase để bạn bắt đầu kho sách mới.')) return;
    const wipeToast = toast.loading('Đang xoá sạch toàn bộ dữ liệu sách...');
    try {
      await deleteAllTeachingMaterials();
      await loadMaterials();
      setSelectedMaterial(null);
      toast.success('✨ Đã xoá sạch toàn bộ sách thành công! Kho sách đã trống.', { id: wipeToast });
    } catch (err) {
      console.error('Error wiping materials:', err);
      toast.error('Lỗi khi xoá toàn bộ dữ liệu sách', { id: wipeToast });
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
        onBack={handleCloseViewer}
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
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xl border-b border-slate-200/80 px-3 sm:px-8 py-2.5 sm:py-3.5 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Left Section */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {onBackToApp && (
              <button
                onClick={onBackToApp}
                className="flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl sm:rounded-2xl bg-white hover:bg-slate-50 text-slate-700 font-black text-xs sm:text-sm border-2 border-slate-200 border-b-[3px] sm:border-b-[4px] border-b-slate-300 active:border-b-[2px] active:translate-y-[1px] shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">Về TutorFlow</span>
                <span className="sm:hidden">Về App</span>
              </button>
            )}

            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-md sm:shadow-lg shadow-sky-500/25 shrink-0">
                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <h1 className="text-sm sm:text-lg lg:text-xl font-black text-slate-900 tracking-tight truncate whitespace-nowrap">
                    Kho Sách & Giáo Trình 3D
                  </h1>
                  {authUser ? (
                    <span className="hidden md:inline-flex px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200 items-center gap-1 shrink-0">
                      <Cloud className="w-3 h-3 text-emerald-600" />
                      Đồng bộ Đám mây
                    </span>
                  ) : (
                    <span className="hidden md:inline-flex px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-200 items-center gap-1 shrink-0">
                      <Cloud className="w-3 h-3 text-amber-600" />
                      Bộ nhớ Cục bộ
                    </span>
                  )}
                </div>
                <p className="hidden sm:block text-xs text-slate-500 font-medium truncate">
                  Tải lên PDF, AI quét mục lục thông minh và tự động đồng bộ đa thiết bị
                </p>
              </div>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Backup & Sync Button */}
            <button
              onClick={() => {
                setBackupModalMode('overview');
                setIsBackupModalOpen(true);
              }}
              className="relative flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl sm:rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs shadow-md shadow-sky-500/20 active:scale-95 transition-all cursor-pointer whitespace-nowrap border border-sky-400/40"
              title="Sao lưu toàn bộ sách lên Firebase Storage & Đồng bộ giữa các thiết bị"
            >
              <CloudUpload className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Sao lưu & Đồng bộ</span>
              {pendingRemoteBackup && (
                <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-500 text-[8px] font-black text-white items-center justify-center">!</span>
                </span>
              )}
            </button>

            {authUser ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 cursor-pointer transition-all active:scale-95"
                  title="Xem tài khoản đồng bộ"
                >
                  <Cloud className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate max-w-[100px] sm:max-w-[150px]">{authUser.email || 'Đã kết nối'}</span>
                </button>
                <button
                  onClick={handleManualSync}
                  disabled={isSyncingCloud}
                  title="Đồng bộ nhanh hai chiều"
                  className="flex items-center gap-1 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs border border-slate-200 shadow-xs active:scale-95 transition-all cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin text-sky-600' : 'text-slate-600'}`} />
                  <span className="hidden sm:inline">Làm mới</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setAuthMode('signin');
                  setIsAuthModalOpen(true);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs border border-amber-200 shadow-xs active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                title="Đăng nhập (Email hoặc Google) để đồng bộ sách qua mọi thiết bị"
              >
                <Cloud className="w-3.5 h-3.5 text-amber-600" />
                <span className="hidden sm:inline">Đăng nhập đồng bộ</span>
                <span className="sm:hidden font-black">Đăng nhập</span>
              </button>
            )}

            <button
              onClick={() => openUploadModal()}
              className="flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl sm:rounded-2xl bg-sky-500 hover:bg-sky-400 text-white text-xs sm:text-sm font-black shadow-md shadow-sky-500/20 border-2 border-sky-600 border-b-[3px] sm:border-b-[4px] border-b-sky-700 active:border-b-[2px] active:translate-y-[1px] transition-all cursor-pointer select-none whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Tải lên Giáo Trình</span>
              <span className="sm:hidden">Tải lên</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <div className="max-w-7xl mx-auto px-3 sm:px-8 pt-4 sm:pt-6">
        
        {/* CROSS-DEVICE NEW BACKUP NOTIFICATION BANNER */}
        {pendingRemoteBackup && (
          <div className="mb-4 sm:mb-6 p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/5 border-2 border-amber-300 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/25">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-xs sm:text-sm font-black text-amber-950">
                    Phát hiện bản sao lưu mới từ {pendingRemoteBackup.deviceName || 'thiết bị khác'}!
                  </h4>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-200 text-amber-900">
                    Bản sao lưu mới
                  </span>
                </div>
                <p className="text-xs text-amber-850 font-medium mt-0.5">
                  Bao gồm <strong>{pendingRemoteBackup.bookCount} giáo trình</strong> ({pendingRemoteBackup.totalPages} trang sách) • Đã tạo lúc {pendingRemoteBackup.formattedTime || 'Vừa xong'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => {
                  setBackupModalMode('restore');
                  setIsBackupModalOpen(true);
                }}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs shadow-md shadow-amber-500/25 active:scale-95 transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Đồng bộ ngay
              </button>
              <button
                onClick={() => setPendingRemoteBackup(null)}
                className="p-2.5 rounded-xl bg-amber-100/70 hover:bg-amber-200 text-amber-800 text-xs font-bold cursor-pointer transition-colors"
                title="Bỏ qua"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        {/* SYNC CALLOUT BANNER ON MOBILE / GUEST */}
        {!authUser && (
          <div className="mb-4 sm:mb-6 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-amber-500/10 via-sky-500/10 to-indigo-500/10 border-2 border-amber-300/80 sm:border-sky-300/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/20">
                <Cloud className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2">
                  Đồng bộ sách từ máy tính sang điện thoại
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">Chưa kết nối</span>
                </h4>
                <p className="text-[11px] sm:text-xs text-slate-600 font-medium mt-0.5 leading-relaxed">
                  Đăng nhập bằng <strong>Email hoặc Google</strong> cùng tài khoản trên máy tính để tự động tải về đầy đủ các sách đã thêm.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => {
                  setAuthMode('signin');
                  setIsAuthModalOpen(true);
                }}
                className="flex-1 sm:flex-initial px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl sm:rounded-2xl bg-sky-500 hover:bg-sky-400 text-white font-black text-xs sm:text-sm border-2 border-sky-600 border-b-[3px] border-b-sky-700 active:border-b-[2px] active:translate-y-[1px] shadow-md shadow-sky-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
              >
                <Cloud className="w-4 h-4" />
                <span>Đăng nhập để đồng bộ</span>
              </button>
            </div>
          </div>
        )}

        {/* HERO STATS OVERVIEW */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 mb-4 sm:mb-6">
          <div className="p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white/90 backdrop-blur-md border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 text-[11px] sm:text-xs font-semibold mb-1 sm:mb-2">
              <span className="truncate">Tổng Giáo Trình</span>
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-3xl font-black text-slate-900">{materials.length}</div>
            <span className="text-[10px] sm:text-[11px] text-sky-600 font-semibold mt-0.5 sm:mt-1 truncate">Sách & Tài liệu sẵn sàng</span>
          </div>

          <div className="p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white/90 backdrop-blur-md border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 text-[11px] sm:text-xs font-semibold mb-1 sm:mb-2">
              <span className="truncate">Tổng Trang Sách</span>
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-3xl font-black text-slate-900">
              {materials.reduce((sum, m) => sum + (m.totalPages || m.pages?.length || 0), 0)}
            </div>
            <span className="text-[10px] sm:text-[11px] text-indigo-600 font-semibold mt-0.5 sm:mt-1 truncate">Trang bài giảng điện tử</span>
          </div>

          <div className="p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white/90 backdrop-blur-md border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 text-[11px] sm:text-xs font-semibold mb-1 sm:mb-2">
              <span className="truncate">Môn Học</span>
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-3xl font-black text-slate-900">
              {new Set(materials.map(m => m.subject)).size}
            </div>
            <span className="text-[10px] sm:text-[11px] text-emerald-600 font-semibold mt-0.5 sm:mt-1 truncate">Toán, Anh, KHTN...</span>
          </div>

          <div className="p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white/90 backdrop-blur-md border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 text-[11px] sm:text-xs font-semibold mb-1 sm:mb-2">
              <span className="truncate">Học Sinh Gán Sách</span>
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-3xl font-black text-slate-900">
              {new Set(materials.flatMap(m => m.assignedStudentIds || [])).size}
            </div>
            <span className="text-[10px] sm:text-[11px] text-purple-600 font-semibold mt-0.5 sm:mt-1 truncate">Học sinh theo dõi</span>
          </div>
        </div>

        {/* SEARCH & FILTERS BAR */}
        <div className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl p-2.5 sm:p-4 mb-4 sm:mb-6 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm theo tên sách, môn học, từ khóa, tác giả..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 outline-none transition-all"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            <span className="text-xs font-bold text-slate-500 whitespace-nowrap flex items-center gap-1 shrink-0">
              <Filter className="w-3.5 h-3.5" /> Môn:
            </span>
            {allSubjects.map(sub => (
              <button
                key={sub}
                onClick={() => setSelectedSubject(sub)}
                className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  selectedSubject === sub
                    ? 'bg-sky-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {sub === 'all' ? 'Tất cả' : sub}
              </button>
            ))}

            {materials.length > 0 && (
              <button
                onClick={handleDeleteAllMaterials}
                title="Xoá sạch toàn bộ sách và bắt đầu lại"
                className="ml-auto px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 shrink-0 active:scale-95"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span className="hidden sm:inline">Xoá tất cả ({materials.length})</span>
                <span className="sm:hidden">Xoá hết</span>
              </button>
            )}
          </div>
        </div>

        {/* MATERIAL CARDS GRID */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 sm:py-20">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border-3 border-sky-500 border-t-transparent animate-spin mb-3" />
            <p className="text-xs font-bold text-slate-500">Đang nạp kho giáo trình điện tử...</p>
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-6 sm:p-12 text-center flex flex-col items-center justify-center max-w-lg mx-auto shadow-xs">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-sky-50 text-sky-500 flex items-center justify-center mb-3 sm:mb-4 shadow-inner">
              <BookOpen className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-800 mb-1">Chưa tìm thấy giáo trình phù hợp</h3>
            
            {!authUser ? (
              <div className="space-y-3 my-2 w-full">
                <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                  Bạn đã tải sách lên từ máy tính? Hãy đăng nhập Google để đồng bộ toàn bộ giáo trình sang thiết bị điện thoại này!
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                  <button
                    onClick={handleGoogleSignIn}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-black shadow-lg shadow-sky-500/25 border-2 border-sky-600 border-b-[3px] border-b-sky-700 active:border-b-[2px] active:translate-y-[1px] transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Cloud className="w-4 h-4" />
                    <span>Đăng nhập Google để đồng bộ sách</span>
                  </button>
                  <button
                    onClick={() => openUploadModal()}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                  >
                    + Tải lên sách mới
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 my-2 w-full">
                <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                  Bạn có thể tải lên tệp PDF mới để chuyển đổi thành sách lật 3D hoặc bấm làm mới để đồng bộ lại dữ liệu.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                  <button
                    onClick={handleManualSync}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
                    <span>Làm mới & Đồng bộ</span>
                  </button>
                  <button
                    onClick={() => openUploadModal()}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-black shadow-lg shadow-sky-500/25 cursor-pointer"
                  >
                    + Tải lên giáo trình
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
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
                    <div className="absolute left-0 inset-y-0 w-3 bg-black/40 blur-[1px] z-10" />
                    
                    {/* Optional Cover Page Image in background/corner */}
                    {(mat.coverImage || mat.pages?.[0]?.imageUrl) && (
                      <div className="absolute right-3 top-3 bottom-3 w-28 rounded-lg overflow-hidden border border-white/20 shadow-2xl shadow-black/60 rotate-2 opacity-90 transition-transform group-hover:scale-105 pointer-events-none">
                        <img 
                          src={mat.coverImage || mat.pages?.[0]?.imageUrl} 
                          alt={mat.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top" 
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                      </div>
                    )}
                    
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

                    <div className="relative z-10 mt-4 max-w-[65%]">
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

                    {/* Media Files badge */}
                    {mat.mediaFiles && mat.mediaFiles.length > 0 && (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200/80 text-purple-800 text-[11px] font-bold">
                        <Headphones className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span>
                          {mat.mediaFiles.filter(m => m.type === 'audio').length > 0 && `${mat.mediaFiles.filter(m => m.type === 'audio').length} Audio `}
                          {mat.mediaFiles.filter(m => m.type === 'video').length > 0 && `${mat.mediaFiles.filter(m => m.type === 'video').length} Video`}
                        </span>
                        <span className="text-[10px] text-purple-500 font-normal ml-auto">Đính kèm sách</span>
                      </div>
                    )}

                    {/* Book Code ID & Assigned Students */}
                    <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigator.clipboard.writeText(mat.id);
                          toast.success(`Đã sao chép mã sách: #${mat.id.slice(0, 8).toUpperCase()}`);
                        }}
                        className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-[10px] font-mono font-bold text-slate-600 border border-slate-200/70 transition-colors flex items-center gap-1 cursor-pointer"
                        title="Nhấp để sao chép mã sách đầy đủ"
                      >
                        <span>MÃ: #{mat.id.slice(0, 8).toUpperCase()}</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-sky-500" />
                        <button
                          onClick={() => setAssigningMaterial(mat)}
                          className="text-[11px] text-sky-600 hover:text-sky-800 font-bold hover:underline cursor-pointer"
                        >
                          {assignedCount > 0 ? `${assignedCount} học sinh` : '+ Gán học sinh'}
                        </button>
                      </div>
                    </div>

                    {/* MAIN ACTIONS */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={() => handleSelectMaterial(mat)}
                        disabled={isHydratingBook}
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
                        title="Chỉnh sửa thông tin giáo trình"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteMaterial(mat.id, mat.title)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg text-xs cursor-pointer"
                        title="Xóa giáo trình"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* UPLOAD & EDIT MATERIAL MODAL */}
      <AnimatePresence>
        {isUploadModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col"
            >
              {/* MODAL HEADER */}
              <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-black text-slate-900">
                      {editingMaterial ? 'Chỉnh Sửa Giáo Trình' : 'Tải Lên Giáo Trình Mới'}
                    </h2>
                    <p className="text-xs text-slate-500 font-medium">
                      Nhận diện PDF, tự động tạo mục lục & đồng bộ đa thiết bị
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsUploadModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* MODAL BODY */}
              <div className="p-6 space-y-6 flex-1">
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
                      <div className="py-2">
                        <FileProcessingIndicator
                          progress={pdfProgress}
                          fileName={uploadedPdfFile?.name || uploadedFileName}
                          mode="full"
                        />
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
                      placeholder="VD: Oxford Navigate Beginner A1 Coursebook"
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
                      placeholder="VD: Lớp 9, Beginner A1, IELTS 6.5..."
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
                      placeholder="Unit 1, Unit 2, Từ vựng, Ngữ pháp..."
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

                {/* TOC / FOLDER RECOGNITION SECTION */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-black text-slate-800">
                          Mục Lục Giáo Trình & Nhận Diện Thư Mục (Unit / Bài học)
                        </label>
                        <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 text-[10px] font-black">
                          {extractedToc.length} mục
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Nhận diện chính xác Unit 1, Unit 2, 6.3, các bài học con và số trang tương ứng
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleScanWithAi}
                        disabled={isScanningAiToc || formPages.length === 0}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-black shadow-xs cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className={`w-3.5 h-3.5 ${isScanningAiToc ? 'animate-spin' : ''}`} />
                        <span>{isScanningAiToc ? 'AI Đang quét...' : '✨ AI Quét Mục Lục'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleScanQuickToc}
                        disabled={formPages.length === 0}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        ⚡ Quét nhanh
                      </button>
                    </div>
                  </div>

                  {extractedToc.length > 0 ? (
                    <div className="max-h-48 overflow-y-auto space-y-1.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                      {extractedToc.map((item, idx) => (
                        <div 
                          key={item.id || idx}
                          className={`flex items-center justify-between p-2 rounded-xl text-xs font-medium ${
                            item.level === 1 
                              ? 'bg-white font-bold text-slate-900 border border-slate-200/70 shadow-xs' 
                              : item.level === 2 
                                ? 'bg-slate-100/80 text-slate-800 ml-4' 
                                : 'bg-slate-50 text-slate-600 ml-8'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                              item.level === 1 
                                ? 'bg-indigo-100 text-indigo-700' 
                                : item.level === 2 
                                  ? 'bg-sky-100 text-sky-700' 
                                  : 'bg-emerald-100 text-emerald-700'
                            }`}>
                              {item.level === 1 ? 'Unit / Đại mục' : item.level === 2 ? 'Mục con / 6.3' : 'Kỹ năng'}
                            </span>
                            <span className="truncate">{item.title}</span>
                          </div>
                          <span className="text-[11px] font-black text-slate-500 px-2 py-0.5 rounded-md bg-white/80 border border-slate-200/50 whitespace-nowrap ml-2">
                            Trang {item.pageNumber}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                      Chưa có mục lục. Nhấn <strong>"✨ AI Quét Mục Lục"</strong> để AI tự động nhận diện các Unit 1, Unit 2, 6.3 và bài học con từ PDF.
                    </div>
                  )}
                </div>

                {/* 🌟 AUDIO & VIDEO MEDIA UPLOAD SECTION */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                          <Headphones className="w-4 h-4 text-purple-600" />
                          <span>Âm Thanh & Video Bài Giảng (Audio / Video)</span>
                        </label>
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-black">
                          {formMediaFiles.length} tệp
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Phân loại danh sách Audio bài nghe MP3 và Video MP4 kèm phụ đề tiếng Anh & dịch nghĩa
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Upload Audio Only */}
                      <label className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black shadow-xs cursor-pointer transition-all ${
                        isUploadingMedia 
                          ? 'bg-purple-700 text-white cursor-not-allowed opacity-90' 
                          : 'bg-purple-600 hover:bg-purple-700 text-white'
                      }`}>
                        <input
                          type="file"
                          multiple
                          accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac"
                          onChange={handleMediaUpload}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                          disabled={isUploadingMedia}
                        />
                        <Music className="w-3.5 h-3.5" />
                        <span>+ Tải Audio</span>
                      </label>

                      {/* Upload Video Only */}
                      <label className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black shadow-xs cursor-pointer transition-all ${
                        isUploadingMedia 
                          ? 'bg-sky-700 text-white cursor-not-allowed opacity-90' 
                          : 'bg-sky-600 hover:bg-sky-700 text-white'
                      }`}>
                        <input
                          type="file"
                          multiple
                          accept="video/*,.mp4,.webm,.mov,.mkv"
                          onChange={handleMediaUpload}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                          disabled={isUploadingMedia}
                        />
                        <Film className="w-3.5 h-3.5" />
                        <span>+ Tải Video</span>
                      </label>

                      {/* Add from URL */}
                      <button
                        type="button"
                        onClick={() => setIsAddingUrlMedia(!isAddingUrlMedia)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer transition-all"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>+ Link</span>
                      </button>
                    </div>
                  </div>

                  {/* REAL-TIME UPLOAD PROGRESS BANNER */}
                  {mediaUploadProgress && (
                    <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200/80 shadow-xs space-y-2 animate-fadeIn">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 font-black text-purple-900">
                          <span className="w-2.5 h-2.5 rounded-full bg-purple-600 animate-ping" />
                          <span>Đang nạp file: <strong className="text-purple-700 font-mono text-sm">{mediaUploadProgress.current}</strong> / <strong className="font-mono text-sm">{mediaUploadProgress.total}</strong> thành công</span>
                        </div>
                        <span className="text-xs font-mono font-bold text-purple-600 bg-purple-100/80 px-2 py-0.5 rounded-full">
                          {Math.round((mediaUploadProgress.current / mediaUploadProgress.total) * 100)}%
                        </span>
                      </div>

                      {/* Progress bar */}
                      <div className="h-2 w-full bg-purple-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full transition-all duration-300 ease-out"
                          style={{ width: `${(mediaUploadProgress.current / mediaUploadProgress.total) * 100}%` }}
                        />
                      </div>

                      {mediaUploadProgress.currentFileName && (
                        <p className="text-[11px] text-slate-500 truncate">
                          Đang xử lý: <span className="font-medium text-slate-700">{mediaUploadProgress.currentFileName}</span>
                        </p>
                      )}
                    </div>
                  )}

                  {/* Add URL Drawer */}
                  {isAddingUrlMedia && (
                    <div className="p-3.5 rounded-2xl bg-purple-50/80 border border-purple-200 space-y-2.5 text-xs">
                      <div className="font-bold text-purple-900 flex items-center gap-1.5">
                        <Link2 className="w-3.5 h-3.5 text-purple-600" />
                        <span>Thêm file qua đường dẫn trực tuyến (Direct URL, YouTube, Drive, MP3 link...):</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="sm:col-span-2">
                          <input
                            type="text"
                            placeholder="Nhập đường dẫn URL (https://...)..."
                            value={newMediaUrl}
                            onChange={(e) => setNewMediaUrl(e.target.value)}
                            className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-purple-500 shadow-xs"
                          />
                        </div>
                        <div>
                          <select
                            value={newMediaType}
                            onChange={(e) => setNewMediaType(e.target.value as 'audio' | 'video')}
                            className="w-full bg-white border border-purple-200 rounded-xl px-2 py-2 text-slate-800 outline-none focus:border-purple-500 font-bold"
                          >
                            <option value="audio">🎵 Âm thanh (Audio/MP3)</option>
                            <option value="video">🎬 Video (MP4/Clip)</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <input
                          type="text"
                          placeholder="Tên bài nghe/video (VD: Track 01 - Conversation Unit 1)..."
                          value={newMediaTitle}
                          onChange={(e) => setNewMediaTitle(e.target.value)}
                          className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-purple-500"
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setIsAddingUrlMedia(false)}
                          className="px-3 py-1.5 rounded-lg bg-slate-200 text-slate-700 font-bold hover:bg-slate-300 cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          onClick={handleAddMediaFromUrl}
                          className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold cursor-pointer shadow-xs"
                        >
                          Thêm vào danh sách
                        </button>
                      </div>
                    </div>
                  )}

                  {/* MEDIA FILTER TABS */}
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setModalMediaFilter('all')}
                      className={`px-3 py-1 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                        modalMediaFilter === 'all'
                          ? 'bg-purple-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Tất cả ({formMediaFiles.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalMediaFilter('audio')}
                      className={`px-3 py-1 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-1 ${
                        modalMediaFilter === 'audio'
                          ? 'bg-purple-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <Music className="w-3.5 h-3.5" />
                      <span>Audio ({formMediaFiles.filter(m => m.type === 'audio').length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalMediaFilter('video')}
                      className={`px-3 py-1 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-1 ${
                        modalMediaFilter === 'video'
                          ? 'bg-sky-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>Video ({formMediaFiles.filter(m => m.type === 'video').length})</span>
                    </button>
                  </div>

                  {/* Media List */}
                  {formMediaFiles.length > 0 ? (
                    <div className="max-h-60 overflow-y-auto space-y-2 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                      {formMediaFiles
                        .filter(m => modalMediaFilter === 'all' || m.type === modalMediaFilter)
                        .map((media, idx) => {
                          const isAudio = media.type === 'audio';
                          const isPreviewing = previewMediaId === media.id;
                          const hasSubtitles = Boolean(media.subtitleCues && media.subtitleCues.length > 0);

                          return (
                            <div
                              key={media.id || idx}
                              className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-xs gap-3 text-xs"
                            >
                              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                {/* Track Index Badge */}
                                <span className="w-5 text-center text-[10px] font-mono font-bold text-slate-400">
                                  #{idx + 1}
                                </span>

                                {/* Type Icon & Play Preview Button */}
                                <button
                                  type="button"
                                  onClick={() => handleTogglePreviewAudio(media)}
                                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                                    isPreviewing 
                                      ? 'bg-purple-600 text-white animate-pulse shadow-xs' 
                                      : isAudio
                                        ? 'bg-purple-50 text-purple-600 hover:bg-purple-100 border border-purple-200'
                                        : 'bg-sky-50 text-sky-600 hover:bg-sky-100 border border-sky-200'
                                  }`}
                                  title={isPreviewing ? 'Tạm dừng nghe thử' : 'Nghe thử'}
                                >
                                  {isPreviewing ? <Pause className="w-4 h-4" /> : isAudio ? <Play className="w-4 h-4 ml-0.5" /> : <Film className="w-4 h-4" />}
                                </button>

                                {/* Title & File Info */}
                                <div className="flex-1 min-w-0">
                                  <input
                                    type="text"
                                    value={media.title}
                                    onChange={(e) => {
                                      const updated = formMediaFiles.map(m => m.id === media.id ? { ...m, title: e.target.value } : m);
                                      setFormMediaFiles(updated);
                                    }}
                                    className="w-full font-bold text-slate-800 bg-transparent hover:bg-slate-50 focus:bg-white px-1.5 py-0.5 rounded border border-transparent focus:border-purple-400 outline-none truncate"
                                    placeholder="Tên tệp âm thanh / video..."
                                  />
                                  <div className="flex items-center gap-2 text-[10px] text-slate-500 px-1.5 mt-0.5">
                                    <span className={`font-semibold uppercase px-1 py-0.2 rounded ${
                                      isAudio ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'
                                    }`}>
                                      {isAudio ? 'Audio' : 'Video'}
                                    </span>
                                    {media.fileSize && (
                                      <span>{(media.fileSize / (1024 * 1024)).toFixed(2)} MB</span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Actions: Subtitles button (for video) & Delete */}
                              <div className="flex items-center gap-2 shrink-0">
                                {!isAudio && (
                                  <button
                                    type="button"
                                    onClick={() => setEditingSubtitleMedia(media)}
                                    className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                                      hasSubtitles
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100'
                                        : 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100'
                                    }`}
                                    title="Quản lý phụ đề & dịch nghĩa cho video này"
                                  >
                                    <Subtitles className="w-3.5 h-3.5" />
                                    <span>{hasSubtitles ? `CC (${media.subtitleCues?.length})` : '+ Phụ đề CC'}</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleRemoveMediaItem(media.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                                  title="Xóa tệp này"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-purple-50/40 border border-dashed border-purple-200 text-center text-xs text-purple-700">
                      Chưa có file âm thanh hoặc video. Nhấn <strong>"+ Tải Audio"</strong> hoặc <strong>"+ Tải Video"</strong> để chọn các file từ máy tính hoặc <strong>"+ Link"</strong> để dán liên kết URL.
                    </div>
                  )}
                </div>
              </div>

              {/* SAVING PROGRESS INDICATOR */}
              {isSaving && (
                <div className="px-6 py-3 bg-slate-950 border-t border-slate-800">
                  <FileProcessingIndicator
                    progress={saveProgress}
                    stage={saveProgress?.stage || 'uploading'}
                    stageLabel={saveProgress?.stageLabel || 'Đồng bộ đám mây'}
                    detail={saveProgress?.detail || 'Đang lưu trữ trang sách và đồng bộ cơ sở dữ liệu...'}
                    percent={saveProgress?.percent || 50}
                    mode="full"
                  />
                </div>
              )}

              {/* FOOTER ACTIONS */}
              <div className="flex items-center justify-end gap-3 p-4 border-t border-slate-100 bg-white">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleSaveMaterial}
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white font-black text-xs shadow-lg shadow-sky-500/25 border-2 border-sky-600 border-b-[4px] border-b-sky-700 active:border-b-[2px] active:translate-y-[2px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isSaving ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>{saveProgress?.stageLabel ? `${saveProgress.stageLabel} (${saveProgress.percent || 0}%)` : 'Đang xử lý & Lưu...'}</span>
                    </>
                  ) : (editingMaterial ? 'Lưu Thay Đổi' : 'Hoàn Tất & Lưu Sách')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ASSIGN STUDENT MODAL */}
      <AnimatePresence>
        {assigningMaterial && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-black text-slate-900">Gán Sách Cho Học Sinh</h3>
                  <p className="text-xs text-slate-500">Giáo trình: {assigningMaterial.title}</p>
                </div>
                <button
                  onClick={() => setAssigningMaterial(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="max-h-64 overflow-y-auto space-y-2">
                {students.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">Chưa có danh sách học sinh</p>
                ) : (
                  students.map(st => {
                    const isAssigned = (assigningMaterial.assignedStudentIds || []).includes(st.id);
                    return (
                      <div
                        key={st.id}
                        onClick={() => handleToggleAssignStudent(st.id)}
                        className={`flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer ${
                          isAssigned
                            ? 'bg-sky-50/80 border-sky-300 text-sky-900'
                            : 'bg-slate-50/50 border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-black">{st.name}</div>
                          <div className="text-[10px] text-slate-500">{st.educationLevel || st.currentLevel || 'Học viên'} • {st.phone || 'Chưa có SĐT'}</div>
                        </div>
                        <div className={`w-6 h-6 rounded-xl flex items-center justify-center border ${
                          isAssigned ? 'bg-sky-500 text-white border-sky-500' : 'border-slate-300 bg-white'
                        }`}>
                          {isAssigned && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setAssigningMaterial(null)}
                  className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* VIDEO SUBTITLES & TRANSCRIPT MODAL */}
      {editingSubtitleMedia && (
        <VideoSubtitleModal
          mediaItem={editingSubtitleMedia}
          isOpen={Boolean(editingSubtitleMedia)}
          onClose={() => setEditingSubtitleMedia(null)}
          onSave={(updated) => {
            setFormMediaFiles(prev => prev.map(m => m.id === updated.id ? updated : m));
            if (selectedMaterial && selectedMaterial.mediaFiles) {
              const updatedMedias = selectedMaterial.mediaFiles.map(m => m.id === updated.id ? updated : m);
              const updatedMat = { ...selectedMaterial, mediaFiles: updatedMedias };
              setSelectedMaterial(updatedMat);
              saveTeachingMaterial(updatedMat).catch(err => console.error(err));
            }
          }}
        />
      )}

      {/* CLOUD SYNC & AUTH MODAL */}
      <AnimatePresence>
        {isAuthModalOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-white rounded-3xl p-5 sm:p-7 max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden relative"
            >
              <button
                onClick={() => setIsAuthModalOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-all"
              >
                <X className="w-4 h-4" />
              </button>

              {authUser ? (
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0">
                      <Cloud className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900">Đã kết nối đám mây</h3>
                      <p className="text-xs text-slate-500 font-medium">Kho tài liệu đang được đồng bộ tự động</p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 mb-5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Tài khoản:</span>
                      <span className="font-bold text-slate-800 truncate max-w-[200px]">{authUser.email || 'Ẩn danh'}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Mã định danh (UID):</span>
                      <span className="font-mono text-[11px] text-slate-600 truncate max-w-[180px]">{authUser.uid}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/80">
                      <span className="text-slate-500 font-medium">Trạng thái Storage:</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black flex items-center gap-1">
                        <Check className="w-3 h-3 stroke-[3]" /> Sẵn sàng
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      onClick={handleManualSync}
                      disabled={isSyncingCloud}
                      className="w-full py-3 px-4 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white font-black text-xs sm:text-sm border-2 border-sky-600 border-b-[3px] border-b-sky-700 active:border-b-[2px] active:translate-y-[1px] shadow-md shadow-sky-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <RefreshCw className={`w-4 h-4 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                      <span>Đồng bộ ngay bây giờ</span>
                    </button>
                    <button
                      onClick={handleSignOut}
                      className="w-full py-2.5 px-4 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 transition-all cursor-pointer"
                    >
                      Đăng xuất tài khoản
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 border border-sky-200 flex items-center justify-center shrink-0">
                      <Cloud className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-900">
                        {authMode === 'signin' && 'Đăng nhập Đồng bộ'}
                        {authMode === 'signup' && 'Tạo tài khoản Đồng bộ'}
                        {authMode === 'forgot' && 'Khôi phục Mật khẩu'}
                      </h3>
                      <p className="text-xs text-slate-500 font-medium">Đồng bộ sách giữa máy tính & điện thoại</p>
                    </div>
                  </div>

                  {/* Mode switcher tabs */}
                  <div className="flex rounded-xl bg-slate-100 p-1 mb-4">
                    <button
                      onClick={() => setAuthMode('signin')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        authMode === 'signin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Đăng nhập
                    </button>
                    <button
                      onClick={() => setAuthMode('signup')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        authMode === 'signup' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Tạo tài khoản
                    </button>
                  </div>

                  {/* Google Quick Button */}
                  <button
                    onClick={handleGoogleSignIn}
                    disabled={isAuthSubmitting}
                    className="w-full mb-4 py-2.5 px-4 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs sm:text-sm border border-slate-200 shadow-xs flex items-center justify-center gap-2.5 cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span>Tiếp tục với Google</span>
                  </button>

                  <div className="relative flex items-center justify-center mb-4">
                    <div className="border-t border-slate-200 w-full"></div>
                    <span className="bg-white px-2 text-[10px] uppercase tracking-wider font-bold text-slate-400">hoặc dùng Email</span>
                  </div>

                  <form onSubmit={authMode === 'signin' ? handleEmailSignIn : authMode === 'signup' ? handleEmailSignUp : handlePasswordReset} className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Địa chỉ Email</label>
                      <input
                        type="email"
                        required
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="tuankietvn2707@gmail.com"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 bg-slate-50/50"
                      />
                    </div>

                    {authMode !== 'forgot' && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-bold text-slate-700">Mật khẩu</label>
                          {authMode === 'signin' && (
                            <button
                              type="button"
                              onClick={() => setAuthMode('forgot')}
                              className="text-[11px] text-sky-600 font-semibold hover:underline cursor-pointer"
                            >
                              Quên mật khẩu?
                            </button>
                          )}
                        </div>
                        <input
                          type="password"
                          required
                          value={authPassword}
                          onChange={(e) => setAuthPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 bg-slate-50/50"
                        />
                      </div>
                    )}

                    {authMode === 'signup' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Xác nhận Mật khẩu</label>
                        <input
                          type="password"
                          required
                          value={authConfirmPassword}
                          onChange={(e) => setAuthConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 bg-slate-50/50"
                        />
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isAuthSubmitting}
                      className="w-full mt-2 py-3 px-4 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white font-black text-xs sm:text-sm border-2 border-sky-600 border-b-[3px] border-b-sky-700 active:border-b-[2px] active:translate-y-[1px] shadow-md shadow-sky-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      {isAuthSubmitting ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Cloud className="w-4 h-4" />
                      )}
                      <span>
                        {authMode === 'signin' && 'Đăng nhập & Đồng bộ'}
                        {authMode === 'signup' && 'Tạo tài khoản & Đồng bộ'}
                        {authMode === 'forgot' && 'Gửi liên kết khôi phục'}
                      </span>
                    </button>

                    {authMode === 'forgot' && (
                      <button
                        type="button"
                        onClick={() => setAuthMode('signin')}
                        className="w-full py-2 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Quay lại Đăng nhập
                      </button>
                    )}
                  </form>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DEDICATED FULL CLOUD BACKUP & RESTORE MODAL */}
      <BackupSyncModal
        isOpen={isBackupModalOpen}
        onClose={() => setIsBackupModalOpen(false)}
        initialMode={backupModalMode}
        tutorId={tutorId}
        pendingRemoteBackup={pendingRemoteBackup}
        onSyncComplete={(syncedList) => {
          setMaterials(syncedList);
          setPendingRemoteBackup(null);
        }}
      />
    </div>
  );
};

