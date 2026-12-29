import { PortalThemeSwitch } from './theme/PortalThemeSwitch';
import { themeNames } from '../utils/portalTheme';
import { createPortal } from 'react-dom';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Palette, Sparkles, FolderHeart, ShieldCheck, Snowflake } from 'lucide-react';
import { ThemeSettings, NationalDaySubStyle, ChristmasSubStyle } from '../types/theme';
import { christmasMusic } from '../utils/christmasMusic';
import { toast } from 'sonner';
import { TetLightSwitch } from './theme/TetLightSwitch';
import { TetSettings } from './theme/TetSettings';
import { ThemeSettingsTab } from './theme/ThemeSettingsTab';
import { ThemeStorageTab } from './theme/ThemeStorageTab';
import { persistThemeSettings } from '../utils/storageHygiene';

export type { ThemeSettings };

interface ThemeSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  themeSettings: ThemeSettings;
  setThemeSettings: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  studentName?: string;
  followsTutorTheme?: boolean;
  onNavigateToProfile?: () => void;
  onExportData?: () => void;
}

export function ThemeSettingsModal({
  isOpen,
  onClose,
  themeSettings,
  setThemeSettings,
  studentName,
  followsTutorTheme = false,
  onNavigateToProfile,
  onExportData,
}: ThemeSettingsModalProps) {
  const themeKey = onNavigateToProfile ? 'tutorflow_student_theme_settings' : 'tutorflow_theme_settings';
  const [activeTab, setActiveTab] = useState<'settings' | 'storage'>('settings');
  const [isPlayingMusic, setIsPlayingMusic] = useState<boolean>(christmasMusic.getIsPlaying());

  React.useEffect(() => {
    const unsub = christmasMusic.subscribe((playing) => {
      setIsPlayingMusic(playing);
    });
    return unsub;
  }, []);

  const closeRef = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement;
    closeRef.current?.focus({ preventScroll: true });
    return () => { if (previous instanceof HTMLElement) previous.focus({ preventScroll: true }); };
  }, [isOpen]);

  const handleToggleFireworks = () => {
    setThemeSettings((prev) => {
      const nextEnabled = prev.enableFireworks === true ? false : true;
      const updated = { ...prev, enableFireworks: nextEnabled };
      persistThemeSettings(themeKey, updated);
      toast.success(nextEnabled ? 'Đã bật pháo hoa!' : 'Đã tắt pháo hoa!');
      return updated;
    });
  };

  const handleToggleSnowfall = () => {
    setThemeSettings((prev) => {
      const nextEnabled = prev.enableSnowfall === false ? true : false;
      const updated = { ...prev, enableSnowfall: nextEnabled };
      persistThemeSettings(themeKey, updated);
      toast.success(nextEnabled ? 'Đã bật hiệu ứng tuyết rơi!' : 'Đã tắt hiệu ứng tuyết rơi!');
      return updated;
    });
  };

  const handleToggleNationalDay = () => {
    setThemeSettings((prev) => {
      const nextEnabled = !prev.isNationalDayEnabled;
      const updated: ThemeSettings = {
        ...prev,
        isNationalDayEnabled: nextEnabled,
        activeThemeId: nextEnabled ? 'national-day' : 'default',
      };
      persistThemeSettings(themeKey, updated);
      toast.success(nextEnabled ? 'Đã bật Chủ đề Quốc Khánh 2/9!' : 'Đã chuyển về Giao diện Tiêu chuẩn');
      return updated;
    });
  };

  const handleToggleChristmas = () => {
    setThemeSettings((prev) => {
      const isCurrentlyChristmas = prev.activeThemeId === 'christmas';
      const updated: ThemeSettings = {
        ...prev,
        activeThemeId: isCurrentlyChristmas ? 'default' : 'christmas',
        isNationalDayEnabled: false,
        enableSnowfall: !isCurrentlyChristmas ? true : prev.enableSnowfall,
      };
      persistThemeSettings(themeKey, updated);
      toast.success(!isCurrentlyChristmas ? 'Đã kích hoạt Chủ đề Giáng Sinh 2026!' : 'Đã chuyển về Giao diện Tiêu chuẩn');
      return updated;
    });
  };

  const handleSelectSubStyle = (style: NationalDaySubStyle) => {
    setThemeSettings((prev) => {
      const updated: ThemeSettings = {
        ...prev,
        subStyle: style,
        isNationalDayEnabled: true,
        activeThemeId: 'national-day',
      };
      persistThemeSettings(themeKey, updated);
      toast.success('Đã cập nhật kiểu hiển thị Lễ Quốc Khánh!');
      return updated;
    });
  };

  const handleSelectChristmasSubStyle = (style: ChristmasSubStyle) => {
    setThemeSettings((prev) => {
      const updated: ThemeSettings = {
        ...prev,
        christmasSubStyle: style,
        activeThemeId: 'christmas',
        isNationalDayEnabled: false,
      };
      persistThemeSettings(themeKey, updated);
      toast.success('Đã cập nhật kiểu hiển thị Giáng Sinh 2026!');
      return updated;
    });
  };

  const handleApplyThemeFromStorage = (themeId: 'national-day' | 'default' | 'tet' | 'christmas') => {
    setThemeSettings((prev) => {
      const isNatDay = themeId === 'national-day';
      const isXmas = themeId === 'christmas';
      const updated: ThemeSettings = {
        ...prev,
        activeThemeId: themeId,
        isNationalDayEnabled: isNatDay,
        enableSnowfall: isXmas ? prev.enableSnowfall ?? true : prev.enableSnowfall,
        enableChristmasMusic: isXmas ? prev.enableChristmasMusic ?? true : false,
      };
      persistThemeSettings(themeKey, updated);

      if (themeId === 'national-day') {
        toast.success('Đã áp dụng Chủ đề Lễ Quốc Khánh 2/9 thành công!');
        christmasMusic.stop();
      } else if (themeId === 'default') {
        toast.success('Đã áp dụng Giao diện Tiêu chuẩn TutorFlow!');
        christmasMusic.stop();
      } else if (themeId === 'tet') {
        toast.success('Đã áp dụng chủ đề Tết Nguyên Đán!');
        christmasMusic.stop();
      } else {
        toast.success('Đã áp dụng Chủ đề Giáng Sinh 2026 rực rỡ sắc màu!');
        if (updated.enableChristmasMusic) {
          christmasMusic.setVolume(updated.christmasMusicVolume ?? 0.35);
          christmasMusic.play(updated.christmasMusicTrack || 'jingle-bells', updated.customChristmasMusicData);
        }
      }
      return updated;
    });
  };

  const handleTetOption = (option: 'showTetBanner' | 'enableTetMotion') => {
    setThemeSettings((prev) => {
      const updated = { ...prev, [option]: prev[option] === false };
      persistThemeSettings(themeKey, updated);
      return updated;
    });
  };

  const handleToggleChristmasMusic = () => {
    setThemeSettings((prev) => {
      const nextVal = !prev.enableChristmasMusic;
      const updated: ThemeSettings = { ...prev, enableChristmasMusic: nextVal };
      persistThemeSettings(themeKey, updated);
      if (nextVal) {
        christmasMusic.setVolume(updated.christmasMusicVolume ?? 0.35);
        christmasMusic.play(updated.christmasMusicTrack || 'jingle-bells', updated.customChristmasMusicData);
        toast.success('Đã bật nhạc nền Giáng Sinh (Tự động phát khi vào web)!');
      } else {
        christmasMusic.stop();
        toast.info('Đã tắt nhạc nền Giáng Sinh');
      }
      return updated;
    });
  };

  const handleChangeTrack = (track: 'jingle-bells' | 'we-wish-you' | 'silent-night' | 'custom') => {
    setThemeSettings((prev) => {
      const updated: ThemeSettings = { ...prev, christmasMusicTrack: track };
      persistThemeSettings(themeKey, updated);
      if (updated.enableChristmasMusic) {
        christmasMusic.setVolume(updated.christmasMusicVolume ?? 0.35);
        christmasMusic.play(track, updated.customChristmasMusicData);
      }
      toast.success(
        `Đã chọn bài: ${
          track === 'jingle-bells'
            ? 'Jingle Bells'
            : track === 'we-wish-you'
            ? 'We Wish You A Merry Xmas'
            : track === 'silent-night'
            ? 'Silent Night'
            : 'Nhạc tự tải'
        }`
      );
      return updated;
    });
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = parseFloat(e.target.value);
    christmasMusic.setVolume(newVol);
    setThemeSettings((prev) => {
      const updated = { ...prev, christmasMusicVolume: newVol };
      persistThemeSettings(themeKey, updated);
      return updated;
    });
  };

  const handleMusicFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      toast.error('Vui lòng chọn tệp âm thanh hợp lệ (MP3, WAV, M4A, OGG...)');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error('Dung lượng tệp tối đa khuyến nghị là 8MB để đảm bảo web luôn tải nhanh mượt');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Audio = event.target?.result as string;
      setThemeSettings((prev) => {
        const updated: ThemeSettings = {
          ...prev,
          christmasMusicTrack: 'custom',
          customChristmasMusicName: file.name,
          customChristmasMusicData: base64Audio,
          enableChristmasMusic: true,
        };
        persistThemeSettings(themeKey, updated);
        christmasMusic.setVolume(updated.christmasMusicVolume ?? 0.35);
        christmasMusic.play('custom', base64Audio);
        toast.success(`Đã lưu tệp nhạc "${file.name}" và bắt đầu phát!`);
        return updated;
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveCustomAudio = () => {
    setThemeSettings((prev) => {
      const updated: ThemeSettings = {
        ...prev,
        christmasMusicTrack: 'jingle-bells',
        customChristmasMusicName: undefined,
        customChristmasMusicData: undefined,
      };
      persistThemeSettings(themeKey, updated);
      if (updated.enableChristmasMusic) christmasMusic.play('jingle-bells');
      toast.info('Đã xóa nhạc tự tải, chuyển về bài mặc định Jingle Bells');
      return updated;
    });
  };

  const isChristmas = themeSettings.activeThemeId === 'christmas';
  const isNationalDay = themeSettings.activeThemeId === 'national-day' && themeSettings.isNationalDayEnabled;

  if (followsTutorTheme) {
    if (!isOpen) return null;
    return createPortal(
      <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/55 p-4" onClick={onClose}>
        <section role="dialog" aria-modal="true" aria-labelledby="shared-theme-name"
          className="max-w-sm w-full rounded-3xl bg-white p-6 text-slate-900 shadow-xl"
          onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm font-bold text-emerald-800">
              <Palette size={18}/> Giao diện từ giáo viên
            </span>
            <button autoFocus type="button" onClick={onClose} aria-label="Đóng" className="cursor-pointer rounded-full p-2 hover:bg-slate-100"><X size={18}/></button>
          </div>
          <h2 id="shared-theme-name" className="text-xl font-black mt-2">{themeNames[themeSettings.activeThemeId]}</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Cổng học viên tự đổi giao diện theo giáo viên. Khi giáo viên tắt đồng bộ, giao diện bạn chọn trước đó sẽ trở lại.
          </p>
          <button type="button" onClick={onNavigateToProfile}
            className="cursor-pointer mt-5 rounded-xl bg-emerald-800 text-white text-sm font-bold px-4 py-3 w-full">Xem hồ sơ học viên</button>
        </section>
      </div>, document.body
    );
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="theme-overlay fixed inset-0 z-[150] flex items-center justify-center p-2 sm:p-4"
          onKeyDown={e => {
            if (e.key === 'Escape') onClose();
            if (e.key !== 'Tab') return;
            const focusable = (e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('button:enabled, select:enabled, input:enabled, a[href]');
            const first = focusable[0], last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
            if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
          }}
          onClick={onClose}
        >
          <div aria-hidden="true" className="theme-scrim pointer-events-none absolute inset-0" />
          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="theme-modal-title"
            initial={{ scale: 0.95, y: 15, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 15, opacity: 0 }}
            transition={{ type: 'spring', duration: 0.45 }}
            data-tet-light={!onNavigateToProfile && themeSettings.activeThemeId === 'tet'
              ? (themeSettings.tetNight ? 'night' : 'day') : undefined}
            className="theme-dialog bg-white max-h-[94dvh] rounded-[32px] max-w-2xl w-full shadow-[0_32px_64px_rgba(0,0,0,0.18)] border-2 border-slate-100 overflow-hidden text-left flex flex-col my-auto relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`shrink-0 h-2.5 w-full ${
                isNationalDay || themeSettings.activeThemeId === 'tet'
                  ? 'bg-gradient-to-r from-red-600 via-amber-400 to-rose-600'
                  : isChristmas
                  ? 'bg-gradient-to-r from-emerald-600 via-red-500 to-amber-400'
                  : 'bg-gradient-to-r from-indigo-600 via-sky-400 to-indigo-600'
              }`}
            />

            <div
              className={`shrink-0 p-3 sm:p-6 border-b flex items-center justify-between ${
                isNationalDay
                  ? 'bg-gradient-to-tr from-red-50/60 via-amber-50/40 to-slate-50 border-red-100/80'
                  : isChristmas
                  ? 'bg-gradient-to-tr from-emerald-50/60 via-red-50/40 to-slate-50 border-emerald-100/80'
                  : 'bg-gradient-to-tr from-slate-50 to-white border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-md border-2 shrink-0 ${
                    isNationalDay
                      ? 'bg-gradient-to-br from-red-600 to-amber-500 text-white border-amber-300/60'
                      : isChristmas
                      ? 'bg-gradient-to-br from-emerald-600 to-red-600 text-white border-emerald-300/60'
                      : 'bg-white text-indigo-600 border-indigo-100'
                  }`}
                >
                  {isChristmas ? (
                    <Snowflake className="w-6 h-6 text-white animate-spin" style={{ animationDuration: '8s' }} />
                  ) : (
                    <Palette className={`w-6 h-6 ${isNationalDay ? 'text-amber-200' : 'text-indigo-600'}`} />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 id="theme-modal-title" className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight">Cài Đặt & Kho Lưu Trữ Theme</h3>
                    {isNationalDay && (
                      <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-red-100 text-red-700 rounded-full border border-red-200">
                        2/9 Special
                      </span>
                    )}
                    {isChristmas && (
                      <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 rounded-full border border-emerald-200 flex items-center gap-1">
                        🎄 Noel 2026
                      </span>
                    )}
                    {studentName && (
                      <span className="px-2 py-0.5 text-[10px] font-extrabold text-sky-700 bg-sky-100 rounded-full border border-sky-200">
                        🎓 {studentName}
                      </span>
                    )}
                  </div>
                  <p className="hidden sm:block text-xs text-slate-500 font-medium mt-0.5">
                    Tùy chỉnh giao diện và chọn chủ đề trong kho theme TutorFlow
                  </p>
                </div>
              </div>

              <button
                type="button"
                ref={closeRef}
                aria-label="Đóng cài đặt giao diện"
                onClick={onClose}
                className="p-2 hover:bg-slate-200/60 text-slate-400 hover:text-slate-700 rounded-full transition-all border-none bg-transparent cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="shrink-0 px-2 sm:px-6 pt-2 sm:pt-4 bg-slate-50/80 border-b border-slate-200/60 flex gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={`flex items-center gap-2 px-2 sm:px-4 py-2.5 text-xs font-black rounded-t-2xl border-t-2 border-x-2 transition-all cursor-pointer ${
                  activeTab === 'settings'
                    ? isNationalDay
                      ? 'bg-white text-red-700 border-red-200 shadow-xs border-b-white -mb-[1px]'
                      : isChristmas
                      ? 'bg-white text-emerald-700 border-emerald-200 shadow-xs border-b-white -mb-[1px]'
                      : 'bg-white text-indigo-700 border-indigo-200 shadow-xs border-b-white -mb-[1px]'
                    : 'bg-transparent text-slate-500 border-transparent hover:text-slate-800'
                }`}
              >
                <Sparkles
                  className={`w-4 h-4 ${
                    isNationalDay ? 'text-amber-500' : isChristmas ? 'text-emerald-500' : 'text-indigo-500'
                  }`}
                />
                <span>Cài Đặt Theme</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('storage')}
                className={`flex items-center gap-2 px-2 sm:px-4 py-2.5 text-xs font-black rounded-t-2xl border-t-2 border-x-2 transition-all cursor-pointer ${
                  activeTab === 'storage'
                    ? isNationalDay
                      ? 'bg-white text-red-700 border-red-200 shadow-xs border-b-white -mb-[1px]'
                      : isChristmas
                      ? 'bg-white text-emerald-700 border-emerald-200 shadow-xs border-b-white -mb-[1px]'
                      : 'bg-white text-indigo-700 border-indigo-200 shadow-xs border-b-white -mb-[1px]'
                    : 'bg-transparent text-slate-500 border-transparent hover:text-slate-800'
                }`}
              >
                <FolderHeart
                  className={`w-4 h-4 ${
                    isNationalDay ? 'text-red-500' : isChristmas ? 'text-red-500' : 'text-indigo-500'
                  }`}
                />
                <span>Kho Lưu Trữ Theme</span>
              </button>
            </div>

            <div className="p-3 sm:p-6 space-y-4 min-h-0 max-h-[70dvh] overflow-y-auto overscroll-contain">
              {!onNavigateToProfile && <PortalThemeSwitch theme={themeSettings.activeThemeId} />}
              {activeTab === 'settings' ? (
                <>
                  <TetSettings
                    settings={themeSettings}
                    lightSwitch={!onNavigateToProfile && <TetLightSwitch settings={themeSettings} setSettings={setThemeSettings} />}
                    onToggle={() => handleApplyThemeFromStorage(themeSettings.activeThemeId === 'tet' ? 'default' : 'tet')}
                    onChange={handleTetOption}
                  />
                  <ThemeSettingsTab
                    themeSettings={themeSettings}
                    isChristmas={isChristmas}
                    isNationalDay={isNationalDay}
                    isPlayingMusic={isPlayingMusic}
                    onToggleChristmas={handleToggleChristmas}
                    onToggleSnowfall={handleToggleSnowfall}
                    onSelectChristmasSubStyle={handleSelectChristmasSubStyle}
                    onToggleChristmasMusic={handleToggleChristmasMusic}
                    onChangeTrack={handleChangeTrack}
                    onMusicFileUpload={handleMusicFileUpload}
                    onRemoveCustomAudio={handleRemoveCustomAudio}
                    onVolumeChange={handleVolumeChange}
                    onToggleNationalDay={handleToggleNationalDay}
                    onSelectSubStyle={handleSelectSubStyle}
                    onToggleFireworks={handleToggleFireworks}
                    onExportData={onExportData}
                    onCloseModal={onClose}
                  />
                </>
              ) : (
                <ThemeStorageTab
                  themeSettings={themeSettings}
                  isChristmas={isChristmas}
                  isNationalDay={isNationalDay}
                  includeTet
                  onApplyTheme={handleApplyThemeFromStorage}
                />
              )}
            </div>

            <div className="shrink-0 p-3 sm:p-5 bg-slate-50/90 border-t border-slate-200/80 flex items-center justify-between">
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Đã lưu tự động vào trình duyệt</span>
              </div>

              <div className="flex items-center gap-2">
                {onNavigateToProfile && (
                  <button
                    type="button"
                    onClick={onNavigateToProfile}
                    className="px-4 py-2.5 bg-sky-50 hover:bg-sky-100 text-sky-700 font-extrabold text-xs rounded-2xl shadow-xs transition-all border border-sky-200 cursor-pointer"
                  >
                    Xem Hồ Sơ Học Viên
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-2xl shadow-sm transition-all border-none cursor-pointer"
                >
                  Đóng Cài Đặt
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
