import React, { useState, useEffect } from 'react';
import { 
  Cloud, CloudUpload, CloudDownload, CheckCircle2, AlertCircle, 
  Loader2, RefreshCw, Smartphone, Laptop, Sparkles, BookOpen, 
  Layers, HardDrive, ArrowRight, ShieldCheck, X
} from 'lucide-react';
import { 
  CloudBackupMetadata, CloudBackupProgress, CloudRestoreProgress,
  performFullCloudBackup, performFullCloudRestore, getLatestBackupMetadata,
  getDeviceName, getDeviceId
} from './materialsStorage';
import { TeachingMaterial } from '../../types';
import { toast } from 'sonner';

interface BackupSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'overview' | 'backup' | 'restore';
  tutorId?: string;
  onSyncComplete?: (materials: TeachingMaterial[]) => void;
  pendingRemoteBackup?: CloudBackupMetadata | null;
}

export const BackupSyncModal: React.FC<BackupSyncModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'overview',
  tutorId,
  onSyncComplete,
  pendingRemoteBackup
}) => {
  const [mode, setMode] = useState<'overview' | 'backup' | 'restore'>(initialMode);
  const [latestBackup, setLatestBackup] = useState<CloudBackupMetadata | null>(pendingRemoteBackup || null);
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);

  // Backup State
  const [backupProgress, setBackupProgress] = useState<CloudBackupProgress>({
    status: 'idle',
    percent: 0,
    message: '',
    currentBookIndex: 0,
    totalBooks: 0,
    currentBookTitle: '',
    processedPages: 0,
    totalAllPages: 0
  });

  // Restore State
  const [restoreProgress, setRestoreProgress] = useState<CloudRestoreProgress>({
    status: 'idle',
    percent: 0,
    message: '',
    currentBookIndex: 0,
    totalBooks: 0,
    currentBookTitle: '',
    processedPages: 0,
    totalAllPages: 0
  });

  const [completedMetadata, setCompletedMetadata] = useState<CloudBackupMetadata | null>(null);
  const currentDeviceName = getDeviceName();

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      loadMetadata();
      if (initialMode === 'backup') {
        startBackup();
      } else if (initialMode === 'restore') {
        startRestore();
      }
    }
  }, [isOpen, initialMode]);

  const loadMetadata = async () => {
    setIsLoadingMeta(true);
    try {
      const meta = await getLatestBackupMetadata(tutorId);
      if (meta) setLatestBackup(meta);
    } catch (e) {
      console.warn('Load metadata error:', e);
    } finally {
      setIsLoadingMeta(false);
    }
  };

  // 1. Start Backup Action
  const startBackup = async () => {
    setMode('backup');
    setBackupProgress({
      status: 'scanning',
      percent: 5,
      message: 'Khởi tạo tiến trình sao lưu...',
      currentBookIndex: 0,
      totalBooks: 0,
      currentBookTitle: '',
      processedPages: 0,
      totalAllPages: 0
    });

    try {
      const result = await performFullCloudBackup((p) => {
        setBackupProgress(p);
      }, tutorId);
      setCompletedMetadata(result);
      setLatestBackup(result);
      toast.success('🎉 Đã sao lưu toàn bộ sách lên Firebase Storage & Cloud thành công!');
    } catch (err: any) {
      console.error('Backup error:', err);
      setBackupProgress(prev => ({
        ...prev,
        status: 'error',
        error: err?.message || 'Có lỗi xảy ra trong quá trình sao lưu.'
      }));
      toast.error(err?.message || 'Sao lưu thất bại');
    }
  };

  // 2. Start Restore Action
  const startRestore = async () => {
    setMode('restore');
    setRestoreProgress({
      status: 'fetching',
      percent: 10,
      message: 'Đang kết nối đám mây...',
      currentBookIndex: 0,
      totalBooks: 0,
      currentBookTitle: '',
      processedPages: 0,
      totalAllPages: 0
    });

    try {
      const syncedMaterials = await performFullCloudRestore((p) => {
        setRestoreProgress(p);
      }, tutorId);
      
      toast.success(`✨ Đã nạp thành công ${syncedMaterials.length} giáo trình vào thiết bị!`);
      if (onSyncComplete) {
        onSyncComplete(syncedMaterials);
      }
    } catch (err: any) {
      console.error('Restore error:', err);
      setRestoreProgress(prev => ({
        ...prev,
        status: 'error',
        error: err?.message || 'Có lỗi xảy ra trong quá trình đồng bộ.'
      }));
      toast.error(err?.message || 'Đồng bộ thất bại');
    }
  };

  if (!isOpen) return null;

  const isBusy = (mode === 'backup' && backupProgress.status !== 'completed' && backupProgress.status !== 'error' && backupProgress.status !== 'idle') ||
                 (mode === 'restore' && restoreProgress.status !== 'completed' && restoreProgress.status !== 'error' && restoreProgress.status !== 'idle');

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-sky-50 via-indigo-50/40 to-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-500 text-white flex items-center justify-center shadow-md shadow-sky-500/20">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-800 flex items-center gap-2">
                Sao lưu & Đồng bộ Đa thiết bị
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700 uppercase tracking-wider">
                  Live Cloud
                </span>
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Thiết bị hiện tại: <strong className="text-slate-700">{currentDeviceName}</strong>
              </p>
            </div>
          </div>
          {!isBusy && (
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* MODE: OVERVIEW */}
          {mode === 'overview' && (
            <div className="space-y-5">
              
              {/* Notification of Remote Backup if available */}
              {pendingRemoteBackup && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/5 border-2 border-amber-300 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/20">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-black text-amber-900">
                        Phát hiện bản sao lưu mới từ {pendingRemoteBackup.deviceName || 'thiết bị khác'}!
                      </h4>
                      <p className="text-xs text-amber-700 font-medium">
                        Bao gồm <strong>{pendingRemoteBackup.bookCount} giáo trình</strong> ({pendingRemoteBackup.totalPages} trang) • {pendingRemoteBackup.formattedTime || 'Vừa xong'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={startRestore}
                    className="w-full sm:w-auto px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md shadow-amber-500/20 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
                  >
                    Đồng bộ ngay
                  </button>
                </div>
              )}

              {/* Action Cards: Backup & Restore */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* 1. Backup Card */}
                <div className="p-5 rounded-2xl border-2 border-sky-100 hover:border-sky-300 bg-sky-50/40 hover:bg-sky-50 transition-all flex flex-col justify-between group">
                  <div className="space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-sky-500 text-white flex items-center justify-center shadow-md shadow-sky-500/20">
                      <CloudUpload className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-black text-slate-800">
                      Sao lưu lên Đám mây
                    </h4>
                    <p className="text-xs text-slate-500 leading-relaxed font-medium">
                      Tải toàn bộ giáo trình, ảnh trang sách chất lượng cao và file âm thanh lên Firebase Storage.
                    </p>
                  </div>
                  <button
                    onClick={startBackup}
                    className="mt-4 w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs shadow-md shadow-sky-500/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                  >
                    <CloudUpload className="w-4 h-4" />
                    Sao lưu thiết bị này
                  </button>
                </div>

                {/* 2. Restore Card */}
                <div className="p-5 rounded-2xl border-2 border-indigo-100 hover:border-indigo-300 bg-indigo-50/40 hover:bg-indigo-50 transition-all flex flex-col justify-between group">
                  <div className="space-y-2.5">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
                      <CloudDownload className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-black text-slate-800">
                      Đồng bộ về máy
                    </h4>
                    <p className="text-xs text-slate-500 leading-relaxed font-medium">
                      Kéo toàn bộ sách đã sao lưu từ đám mây (do máy khác hoặc thiết bị trước tải lên) về máy này.
                    </p>
                  </div>
                  <button
                    onClick={startRestore}
                    className="mt-4 w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                  >
                    <CloudDownload className="w-4 h-4" />
                    Đồng bộ từ Cloud
                  </button>
                </div>

              </div>

              {/* Latest Cloud Backup Info Box */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5 uppercase tracking-wider">
                    <HardDrive className="w-3.5 h-3.5 text-slate-500" />
                    Thông tin bản sao lưu trên Đám mây
                  </h4>
                  <button
                    onClick={loadMetadata}
                    disabled={isLoadingMeta}
                    className="text-[11px] text-sky-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${isLoadingMeta ? 'animate-spin' : ''}`} />
                    Làm mới
                  </button>
                </div>

                {latestBackup ? (
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200/60 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Thời gian sao lưu:</span>
                      <strong className="text-slate-800">{latestBackup.formattedTime || latestBackup.timestamp}</strong>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Thiết bị tải lên:</span>
                      <strong className="text-sky-700 flex items-center gap-1">
                        {latestBackup.deviceName?.includes('iPhone') || latestBackup.deviceName?.includes('Android') ? (
                          <Smartphone className="w-3.5 h-3.5 text-slate-600" />
                        ) : (
                          <Laptop className="w-3.5 h-3.5 text-slate-600" />
                        )}
                        {latestBackup.deviceName || 'Đám mây'}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Quy mô sao lưu:</span>
                      <span className="font-bold text-slate-700">
                        {latestBackup.bookCount} giáo trình • {latestBackup.totalPages} trang sách
                      </span>
                    </div>

                    {/* Book thumbnails list */}
                    {latestBackup.books && latestBackup.books.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 space-y-1.5">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                          Danh sách giáo trình trong bản sao lưu:
                        </span>
                        <div className="max-h-28 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                          {latestBackup.books.map((b, idx) => (
                            <div key={b.id || idx} className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-slate-50 text-slate-700">
                              <span className="font-semibold truncate max-w-[260px] flex items-center gap-1.5">
                                <BookOpen className="w-3 h-3 text-sky-500 shrink-0" />
                                {b.title}
                              </span>
                              <span className="text-[11px] text-slate-400 shrink-0 font-medium">
                                {b.pageCount} trang
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-4 bg-white rounded-xl border border-slate-200/60 text-xs text-slate-400">
                    Chưa tìm thấy bản sao lưu nào. Hãy nhấn <strong>Sao lưu thiết bị này</strong> để tạo bản sao lưu đầu tiên!
                  </div>
                )}
              </div>

              {/* Security info */}
              <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Toàn bộ sách và file âm thanh được bảo mật và mã hoá trên Firebase Cloud Storage.</span>
              </div>

            </div>
          )}

          {/* MODE: BACKUP IN PROGRESS / FINISHED */}
          {mode === 'backup' && (
            <div className="space-y-6 py-2">
              
              {/* Status Header */}
              <div className="text-center space-y-2">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-3xl bg-sky-100 text-sky-600 shadow-md shadow-sky-500/10 mb-1">
                  {backupProgress.status === 'completed' ? (
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 animate-in zoom-in" />
                  ) : backupProgress.status === 'error' ? (
                    <AlertCircle className="w-8 h-8 text-rose-600 animate-in zoom-in" />
                  ) : (
                    <CloudUpload className="w-7 h-7 animate-bounce" />
                  )}
                </div>
                <h4 className="text-base font-black text-slate-800">
                  {backupProgress.status === 'completed' 
                    ? '🎉 Sao lưu hoàn tất thành công!' 
                    : backupProgress.status === 'error'
                    ? 'Lỗi trong quá trình sao lưu'
                    : 'Đang sao lưu sách lên Firebase Storage...'}
                </h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto font-medium">
                  {backupProgress.message}
                </p>
              </div>

              {/* Progress Bar & Percentage */}
              <div className="space-y-2 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">
                    {backupProgress.currentBookTitle ? `Đang xử lý: ${backupProgress.currentBookTitle}` : 'Tiến trình tổng thể'}
                  </span>
                  <span className="font-black text-sky-600 text-sm">
                    {backupProgress.percent}%
                  </span>
                </div>

                <div className="w-full h-3.5 bg-slate-200 rounded-full overflow-hidden p-0.5 border border-slate-300/50 shadow-inner">
                  <div 
                    className={`h-full rounded-full transition-all duration-300 ${
                      backupProgress.status === 'completed'
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                        : backupProgress.status === 'error'
                        ? 'bg-rose-500'
                        : 'bg-gradient-to-r from-sky-500 via-indigo-500 to-sky-600 animate-pulse'
                    }`}
                    style={{ width: `${Math.max(5, backupProgress.percent)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium pt-1">
                  <span>Sách: {backupProgress.currentBookIndex} / {backupProgress.totalBooks || 1}</span>
                  <span>Trang sách: {backupProgress.processedPages} / {backupProgress.totalAllPages || 1}</span>
                </div>
              </div>

              {/* Error Message if any */}
              {backupProgress.status === 'error' && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {backupProgress.error}
                </div>
              )}

              {/* Summary on Completion */}
              {backupProgress.status === 'completed' && completedMetadata && (
                <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-2.5 text-xs">
                  <div className="font-black text-emerald-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    Đã cập nhật bản sao lưu toàn hệ thống:
                  </div>
                  <ul className="space-y-1 text-emerald-800 font-medium pl-4 list-disc">
                    <li>Đã tải lên toàn bộ <strong>{completedMetadata.bookCount} cuốn giáo trình</strong>.</li>
                    <li>Lưu trữ an toàn <strong>{completedMetadata.totalPages} trang sách</strong> và âm thanh trên Firebase Storage.</li>
                    <li>Thiết bị khác (iPhone, iPad, máy tính khác) sẽ tự động nhận thông báo để đồng bộ ngay lập tức.</li>
                  </ul>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                {backupProgress.status === 'error' && (
                  <button
                    onClick={startBackup}
                    className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs shadow-md shadow-sky-500/20 cursor-pointer"
                  >
                    Thử lại
                  </button>
                )}

                {(backupProgress.status === 'completed' || backupProgress.status === 'error') ? (
                  <button
                    onClick={() => {
                      setMode('overview');
                      onClose();
                    }}
                    className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-md cursor-pointer"
                  >
                    Hoàn tất & Đóng
                  </button>
                ) : (
                  <div className="text-[11px] text-amber-600 font-bold flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Vui lòng không đóng trình duyệt trong khi đang sao lưu...
                  </div>
                )}
              </div>

            </div>
          )}

          {/* MODE: RESTORE IN PROGRESS / FINISHED */}
          {mode === 'restore' && (
            <div className="space-y-6 py-2">
              
              {/* Status Header */}
              <div className="text-center space-y-2">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-3xl bg-indigo-100 text-indigo-600 shadow-md shadow-indigo-500/10 mb-1">
                  {restoreProgress.status === 'completed' ? (
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 animate-in zoom-in" />
                  ) : restoreProgress.status === 'error' ? (
                    <AlertCircle className="w-8 h-8 text-rose-600 animate-in zoom-in" />
                  ) : (
                    <CloudDownload className="w-7 h-7 animate-bounce" />
                  )}
                </div>
                <h4 className="text-base font-black text-slate-800">
                  {restoreProgress.status === 'completed' 
                    ? '✨ Đồng bộ thành công về máy!' 
                    : restoreProgress.status === 'error'
                    ? 'Lỗi trong quá trình đồng bộ'
                    : 'Đang tải sách từ đám mây về thiết bị...'}
                </h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto font-medium">
                  {restoreProgress.message}
                </p>
              </div>

              {/* Progress Bar & Percentage */}
              <div className="space-y-2 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">
                    {restoreProgress.currentBookTitle ? `Đang lưu: ${restoreProgress.currentBookTitle}` : 'Tiến trình đồng bộ'}
                  </span>
                  <span className="font-black text-indigo-600 text-sm">
                    {restoreProgress.percent}%
                  </span>
                </div>

                <div className="w-full h-3.5 bg-slate-200 rounded-full overflow-hidden p-0.5 border border-slate-300/50 shadow-inner">
                  <div 
                    className={`h-full rounded-full transition-all duration-300 ${
                      restoreProgress.status === 'completed'
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                        : restoreProgress.status === 'error'
                        ? 'bg-rose-500'
                        : 'bg-gradient-to-r from-indigo-500 via-sky-500 to-indigo-600 animate-pulse'
                    }`}
                    style={{ width: `${Math.max(5, restoreProgress.percent)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium pt-1">
                  <span>Sách: {restoreProgress.currentBookIndex} / {restoreProgress.totalBooks || 1}</span>
                  <span>Trang: {restoreProgress.processedPages} / {restoreProgress.totalAllPages || 1}</span>
                </div>
              </div>

              {/* Error Message if any */}
              {restoreProgress.status === 'error' && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {restoreProgress.error}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                {restoreProgress.status === 'error' && (
                  <button
                    onClick={startRestore}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 cursor-pointer"
                  >
                    Thử lại
                  </button>
                )}

                {(restoreProgress.status === 'completed' || restoreProgress.status === 'error') ? (
                  <button
                    onClick={() => {
                      setMode('overview');
                      onClose();
                    }}
                    className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-md cursor-pointer"
                  >
                    Xem sách ngay
                  </button>
                ) : (
                  <div className="text-[11px] text-indigo-600 font-bold flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Đang nạp dữ liệu vào bộ nhớ máy...
                  </div>
                )}
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
};
