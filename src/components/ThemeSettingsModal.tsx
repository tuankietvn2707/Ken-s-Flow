import { createPortal } from 'react-dom';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Palette, Sparkles, Check, ToggleLeft, ToggleRight, FolderHeart, Star, ShieldCheck, Sun, Layers, ArrowRight, Snowflake, Trees, Gift, Music, Volume2, VolumeX, Play, Pause, Upload, Trash2, FileSpreadsheet, Download } from 'lucide-react';
import { SharpStar } from './dashboard/NationalDayThemeBanner';
import { ThemeSettings, NationalDaySubStyle, ChristmasSubStyle } from '../types/theme';
import { christmasMusic, BuiltInTrackId } from '../utils/christmasMusic';
import { toast } from 'sonner';

export type { ThemeSettings };

interface ThemeSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  themeSettings: ThemeSettings;
  setThemeSettings: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  studentName?: string;
  onNavigateToProfile?: () => void;
  onExportData?: () => void;
}

export function ThemeSettingsModal({
  isOpen,
  onClose,
  themeSettings,
  setThemeSettings,
  studentName,
  onNavigateToProfile,
  onExportData
}: ThemeSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'settings' | 'storage'>('settings');

  const handleToggleFireworks = () => {
    setThemeSettings(prev => {
      const nextEnabled = prev.enableFireworks === true ? false : true;
      const updated = { ...prev, enableFireworks: nextEnabled };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      toast.success(nextEnabled ? 'Đã bật pháo hoa!' : 'Đã tắt pháo hoa!');
      return updated;
    });
  };

  const handleToggleSnowfall = () => {
    setThemeSettings(prev => {
      const nextEnabled = prev.enableSnowfall === false ? true : false;
      const updated = { ...prev, enableSnowfall: nextEnabled };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      toast.success(nextEnabled ? 'Đã bật hiệu ứng tuyết rơi!' : 'Đã tắt hiệu ứng tuyết rơi!');
      return updated;
    });
  };

  const handleToggleNationalDay = () => {
    setThemeSettings(prev => {
      const nextEnabled = !prev.isNationalDayEnabled;
      const nextThemeId = nextEnabled ? 'national-day' : 'default';
      const updated: ThemeSettings = {
        ...prev,
        isNationalDayEnabled: nextEnabled,
        activeThemeId: nextThemeId
      };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      toast.success(nextEnabled ? 'Đã bật Chủ đề Quốc Khánh 2/9!' : 'Đã chuyển về Giao diện Tiêu chuẩn');
      return updated;
    });
  };

  const handleToggleChristmas = () => {
    setThemeSettings(prev => {
      const isCurrentlyChristmas = prev.activeThemeId === 'christmas';
      const nextThemeId = isCurrentlyChristmas ? 'default' : 'christmas';
      const updated: ThemeSettings = {
        ...prev,
        activeThemeId: nextThemeId,
        isNationalDayEnabled: false,
        enableSnowfall: !isCurrentlyChristmas ? true : prev.enableSnowfall
      };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      toast.success(!isCurrentlyChristmas ? 'Đã kích hoạt Chủ đề Giáng Sinh 2026!' : 'Đã chuyển về Giao diện Tiêu chuẩn');
      return updated;
    });
  };

  const handleSelectSubStyle = (style: NationalDaySubStyle) => {
    setThemeSettings(prev => {
      const updated: ThemeSettings = { ...prev, subStyle: style, isNationalDayEnabled: true, activeThemeId: 'national-day' };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      toast.success('Đã cập nhật kiểu hiển thị Lễ Quốc Khánh!');
      return updated;
    });
  };

  const handleSelectChristmasSubStyle = (style: ChristmasSubStyle) => {
    setThemeSettings(prev => {
      const updated: ThemeSettings = {
        ...prev,
        christmasSubStyle: style,
        activeThemeId: 'christmas',
        isNationalDayEnabled: false
      };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      toast.success('Đã cập nhật kiểu hiển thị Giáng Sinh 2026!');
      return updated;
    });
  };

  const handleApplyThemeFromStorage = (themeId: 'national-day' | 'default' | 'tet' | 'christmas') => {
    setThemeSettings(prev => {
      const isNatDay = themeId === 'national-day';
      const isXmas = themeId === 'christmas';
      const updated: ThemeSettings = {
        ...prev,
        activeThemeId: themeId,
        isNationalDayEnabled: isNatDay,
        enableSnowfall: isXmas ? (prev.enableSnowfall ?? true) : prev.enableSnowfall,
        enableChristmasMusic: isXmas ? (prev.enableChristmasMusic ?? true) : false
      };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      
      if (themeId === 'national-day') {
        toast.success('Đã áp dụng Chủ đề Lễ Quốc Khánh 2/9 thành công!');
        christmasMusic.stop();
      } else if (themeId === 'default') {
        toast.success('Đã áp dụng Giao diện Tiêu chuẩn TutorFlow!');
        christmasMusic.stop();
      } else if (themeId === 'tet') {
        toast.info('Chủ đề Tết Nguyên Đán đã được chọn vào bộ nhớ tạm!');
        christmasMusic.stop();
      } else {
        toast.success('Đã áp dụng Chủ đề Giáng Sinh 2026 rực rỡ sắc màu!');
        if (updated.enableChristmasMusic) {
          const track = updated.christmasMusicTrack || 'jingle-bells';
          christmasMusic.setVolume(updated.christmasMusicVolume ?? 0.35);
          christmasMusic.play(track, updated.customChristmasMusicData);
        }
      }
      return updated;
    });
  };

  // Music handlers for Christmas Theme
  const [isPlayingMusic, setIsPlayingMusic] = useState<boolean>(christmasMusic.getIsPlaying());

  React.useEffect(() => {
    const unsub = christmasMusic.subscribe((playing) => {
      setIsPlayingMusic(playing);
    });
    return unsub;
  }, []);

  const handleToggleChristmasMusic = () => {
    setThemeSettings(prev => {
      const nextVal = !prev.enableChristmasMusic;
      const updated: ThemeSettings = { ...prev, enableChristmasMusic: nextVal };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      if (nextVal) {
        const track = updated.christmasMusicTrack || 'jingle-bells';
        christmasMusic.setVolume(updated.christmasMusicVolume ?? 0.35);
        christmasMusic.play(track, updated.customChristmasMusicData);
        toast.success('Đã bật nhạc nền Giáng Sinh (Tự động phát khi vào web)!');
      } else {
        christmasMusic.stop();
        toast.info('Đã tắt nhạc nền Giáng Sinh');
      }
      return updated;
    });
  };

  const handleChangeTrack = (track: 'jingle-bells' | 'we-wish-you' | 'silent-night' | 'custom') => {
    setThemeSettings(prev => {
      const updated: ThemeSettings = { ...prev, christmasMusicTrack: track };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      if (updated.enableChristmasMusic) {
        christmasMusic.setVolume(updated.christmasMusicVolume ?? 0.35);
        christmasMusic.play(track, updated.customChristmasMusicData);
      }
      toast.success(`Đã chọn bài: ${
        track === 'jingle-bells' ? 'Jingle Bells' : 
        track === 'we-wish-you' ? 'We Wish You A Merry Xmas' : 
        track === 'silent-night' ? 'Silent Night' : 'Nhạc tự tải'
      }`);
      return updated;
    });
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = parseFloat(e.target.value);
    christmasMusic.setVolume(newVol);
    setThemeSettings(prev => {
      const updated = { ...prev, christmasMusicVolume: newVol };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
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
      setThemeSettings(prev => {
        const updated: ThemeSettings = {
          ...prev,
          christmasMusicTrack: 'custom',
          customChristmasMusicName: file.name,
          customChristmasMusicData: base64Audio,
          enableChristmasMusic: true
        };
        try {
          localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
        } catch (storageErr) {
          console.warn('LocalStorage quota limit reached, audio retained in memory', storageErr);
        }
        christmasMusic.setVolume(updated.christmasMusicVolume ?? 0.35);
        christmasMusic.play('custom', base64Audio);
        toast.success(`Đã lưu tệp nhạc "${file.name}" và bắt đầu phát!`);
        return updated;
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveCustomAudio = () => {
    setThemeSettings(prev => {
      const updated: ThemeSettings = {
        ...prev,
        christmasMusicTrack: 'jingle-bells',
        customChristmasMusicName: undefined,
        customChristmasMusicData: undefined
      };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      if (updated.enableChristmasMusic) {
        christmasMusic.play('jingle-bells');
      }
      toast.info('Đã xóa nhạc tự tải, chuyển về bài mặc định Jingle Bells');
      return updated;
    });
  };

  const isChristmas = themeSettings.activeThemeId === 'christmas';
  const isNationalDay = themeSettings.activeThemeId === 'national-day' && themeSettings.isNationalDayEnabled;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-[100] flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
        <motion.div
          initial={{ scale: 0.95, y: 15, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.95, y: 15, opacity: 0 }}
          transition={{ type: "spring", duration: 0.45 }}
          className="bg-white rounded-[32px] max-w-2xl w-full shadow-[0_32px_64px_rgba(0,0,0,0.18)] border-2 border-slate-100 overflow-hidden text-left flex flex-col my-8 relative"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Banner Accent */}
          <div className={`h-2.5 w-full ${
            isNationalDay 
              ? 'bg-gradient-to-r from-red-600 via-amber-400 to-rose-600' 
              : isChristmas
                ? 'bg-gradient-to-r from-emerald-600 via-red-500 to-amber-400'
                : 'bg-gradient-to-r from-indigo-600 via-sky-400 to-indigo-600'
          }`} />

          {/* Modal Header */}
          <div className={`p-6 border-b flex items-center justify-between ${
            isNationalDay 
              ? 'bg-gradient-to-tr from-red-50/60 via-amber-50/40 to-slate-50 border-red-100/80' 
              : isChristmas
                ? 'bg-gradient-to-tr from-emerald-50/60 via-red-50/40 to-slate-50 border-emerald-100/80'
                : 'bg-gradient-to-tr from-slate-50 to-white border-slate-200'
          }`}>
            <div className="flex items-center gap-3.5">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-md border-2 shrink-0 ${
                isNationalDay 
                  ? 'bg-gradient-to-br from-red-600 to-amber-500 text-white border-amber-300/60' 
                  : isChristmas
                    ? 'bg-gradient-to-br from-emerald-600 to-red-600 text-white border-emerald-300/60'
                    : 'bg-white text-indigo-600 border-indigo-100'
              }`}>
                {isChristmas ? (
                  <Snowflake className="w-6 h-6 text-white animate-spin" style={{ animationDuration: '8s' }} />
                ) : (
                  <Palette className={`w-6 h-6 ${isNationalDay ? 'text-amber-200' : 'text-indigo-600'}`} />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-lg text-slate-900 tracking-tight">Cài Đặt & Kho Lưu Trữ Theme</h3>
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
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Tùy chỉnh giao diện, chuyển đổi chủ đề Giáng Sinh 2026, Quốc Khánh 2/9 & kho theme TutorFlow
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 hover:bg-slate-200/60 text-slate-400 hover:text-slate-700 rounded-full transition-all border-none bg-transparent cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tab Navigation */}
          <div className="px-6 pt-4 bg-slate-50/80 border-b border-slate-200/60 flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-black rounded-t-2xl border-t-2 border-x-2 transition-all cursor-pointer ${
                activeTab === 'settings'
                  ? isNationalDay 
                    ? 'bg-white text-red-700 border-red-200 shadow-xs border-b-white -mb-[1px]' 
                    : isChristmas
                      ? 'bg-white text-emerald-700 border-emerald-200 shadow-xs border-b-white -mb-[1px]'
                      : 'bg-white text-indigo-700 border-indigo-200 shadow-xs border-b-white -mb-[1px]'
                  : 'bg-transparent text-slate-500 border-transparent hover:text-slate-800'
              }`}
            >
              <Sparkles className={`w-4 h-4 ${isNationalDay ? 'text-amber-500' : isChristmas ? 'text-emerald-500' : 'text-indigo-500'}`} />
              <span>Cài Đặt Theme</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('storage')}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-black rounded-t-2xl border-t-2 border-x-2 transition-all cursor-pointer ${
                activeTab === 'storage'
                  ? isNationalDay 
                    ? 'bg-white text-red-700 border-red-200 shadow-xs border-b-white -mb-[1px]' 
                    : isChristmas
                      ? 'bg-white text-emerald-700 border-emerald-200 shadow-xs border-b-white -mb-[1px]'
                      : 'bg-white text-indigo-700 border-indigo-200 shadow-xs border-b-white -mb-[1px]'
                  : 'bg-transparent text-slate-500 border-transparent hover:text-slate-800'
              }`}
            >
              <FolderHeart className={`w-4 h-4 ${isNationalDay ? 'text-red-500' : isChristmas ? 'text-red-500' : 'text-indigo-500'}`} />
              <span>Kho Lưu Trữ Theme</span>
            </button>
          </div>

          {/* Modal Content */}
          <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
            {activeTab === 'settings' && (
              <div className="space-y-5">
                {/* Switcher Card for Christmas 2026 Theme */}
                <div className={`p-5 rounded-2xl border-2 shadow-xs flex items-center justify-between gap-4 ${
                  isChristmas
                    ? 'bg-gradient-to-br from-emerald-50 via-teal-50/40 to-red-50/40 border-emerald-300 ring-2 ring-emerald-400/20'
                    : 'bg-white border-slate-200'
                }`}>
                  <div className="flex items-center gap-3.5">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${
                      isChristmas
                        ? 'bg-gradient-to-br from-emerald-600 to-teal-700 text-white border border-emerald-300/50'
                        : 'bg-slate-100 text-slate-400 border border-slate-200'
                    }`}>
                      <Snowflake className={`w-6 h-6 ${isChristmas ? 'text-white animate-spin' : 'text-slate-400'}`} style={{ animationDuration: '6s' }} />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                        <span>Chủ Đề Giáng Sinh 2026</span>
                        {isChristmas && (
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md border border-emerald-200 flex items-center gap-1">
                            🎄 ĐANG BẬT
                          </span>
                        )}
                      </h4>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">
                        {isChristmas
                          ? 'Đang bật giao diện Giáng sinh ấm áp với tuyết rơi, thông xanh và viền bento kẹo gậy'
                          : 'Kích hoạt không khí mùa đông lễ hội 2026 cho dashboard'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleChristmas}
                    className={`flex items-center gap-2 px-4 py-2 rounded-2xl font-black text-xs transition-all duration-200 cursor-pointer shadow-sm border-2 ${
                      isChristmas
                        ? 'bg-emerald-600 text-white border-emerald-300 shadow-emerald-600/20 hover:bg-emerald-700'
                        : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {isChristmas ? (
                      <>
                        <ToggleRight className="w-5 h-5 text-white" />
                        <span>ĐANG BẬT</span>
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-5 h-5 text-slate-400" />
                        <span>ĐANG TẮT</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Switcher Card for Snowfall Effect (when Christmas is active) */}
                {isChristmas && (
                  <div className="p-4 rounded-2xl border-2 bg-slate-50/70 border-slate-200 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center border border-sky-200 shrink-0">
                        <Snowflake className="w-5 h-5 text-sky-600" />
                      </div>
                      <div>
                        <h5 className="font-extrabold text-slate-900 text-xs">Hiệu ứng Bông Tuyết Rơi Nhẹ</h5>
                        <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                          Tuyết bay lượn ngẫu nhiên trên toàn bộ màn hình dashboard
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleSnowfall}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-black text-xs border transition-all cursor-pointer ${
                        themeSettings.enableSnowfall !== false
                          ? 'bg-sky-600 text-white border-sky-400 hover:bg-sky-700'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {themeSettings.enableSnowfall !== false ? (
                        <>
                          <ToggleRight className="w-4 h-4" />
                          <span>Bật tuyết</span>
                        </>
                      ) : (
                        <>
                          <ToggleLeft className="w-4 h-4" />
                          <span>Tắt</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Sub-style Selection Options for Christmas */}
                {isChristmas && (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-black uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                        <Trees className="w-4 h-4 text-emerald-600" />
                        <span>Kiểu Dáng Giáng Sinh 2026 (Sub-style)</span>
                      </label>
                      <span className="text-[11px] text-slate-500 font-semibold">Tự động đồng bộ</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {/* Style 1: Forest Pine */}
                      <button
                        type="button"
                        onClick={() => handleSelectChristmasSubStyle('forest-pine')}
                        className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between h-32 ${
                          (themeSettings.christmasSubStyle || 'forest-pine') === 'forest-pine'
                            ? 'bg-gradient-to-br from-emerald-800 to-teal-900 border-emerald-300 text-white shadow-md ring-2 ring-emerald-300/50 scale-[1.02]'
                            : 'bg-white border-slate-200 text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/30'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Trees className="w-5 h-5 text-emerald-300" />
                          {(themeSettings.christmasSubStyle || 'forest-pine') === 'forest-pine' && (
                            <span className="w-5 h-5 rounded-full bg-emerald-400 text-emerald-950 flex items-center justify-center font-bold text-xs">
                              ✓
                            </span>
                          )}
                        </div>
                        <div>
                          <p className={`font-black text-xs ${(themeSettings.christmasSubStyle || 'forest-pine') === 'forest-pine' ? 'text-emerald-200' : 'text-slate-900'}`}>
                            🌲 Rừng Thông Xanh
                          </p>
                          <p className={`text-[10px] mt-1 line-clamp-2 ${(themeSettings.christmasSubStyle || 'forest-pine') === 'forest-pine' ? 'text-emerald-100' : 'text-slate-500'}`}>
                            Xanh thông nõn dịu mát viền rực rỡ lễ hội
                          </p>
                        </div>
                      </button>

                      {/* Style 2: Festive Red */}
                      <button
                        type="button"
                        onClick={() => handleSelectChristmasSubStyle('festive-red')}
                        className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between h-32 ${
                          themeSettings.christmasSubStyle === 'festive-red'
                            ? 'bg-gradient-to-br from-rose-800 to-red-950 border-amber-300 text-white shadow-md ring-2 ring-amber-300/50 scale-[1.02]'
                            : 'bg-white border-slate-200 text-slate-800 hover:border-red-300 hover:bg-red-50/30'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Gift className="w-5 h-5 text-amber-300" />
                          {themeSettings.christmasSubStyle === 'festive-red' && (
                            <span className="w-5 h-5 rounded-full bg-amber-400 text-red-950 flex items-center justify-center font-bold text-xs">
                              ✓
                            </span>
                          )}
                        </div>
                        <div>
                          <p className={`font-black text-xs ${themeSettings.christmasSubStyle === 'festive-red' ? 'text-amber-200' : 'text-slate-900'}`}>
                            🎁 Đỏ Rượu & Chuông Vàng
                          </p>
                          <p className={`text-[10px] mt-1 line-clamp-2 ${themeSettings.christmasSubStyle === 'festive-red' ? 'text-rose-100' : 'text-slate-500'}`}>
                            Đỏ ấm áp giáng sinh phối nơ ruy băng vàng
                          </p>
                        </div>
                      </button>

                      {/* Style 3: Winter Silver */}
                      <button
                        type="button"
                        onClick={() => handleSelectChristmasSubStyle('winter-silver')}
                        className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between h-32 ${
                          themeSettings.christmasSubStyle === 'winter-silver'
                            ? 'bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 border-sky-300 text-white shadow-md ring-2 ring-sky-300/50 scale-[1.02]'
                            : 'bg-white border-slate-200 text-slate-800 hover:border-sky-300 hover:bg-sky-50/30'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Snowflake className="w-5 h-5 text-sky-300" />
                          {themeSettings.christmasSubStyle === 'winter-silver' && (
                            <span className="w-5 h-5 rounded-full bg-sky-400 text-slate-950 flex items-center justify-center font-bold text-xs">
                              ✓
                            </span>
                          )}
                        </div>
                        <div>
                          <p className={`font-black text-xs ${themeSettings.christmasSubStyle === 'winter-silver' ? 'text-sky-200' : 'text-slate-900'}`}>
                            ❄️ Băng Tuyết Bạc
                          </p>
                          <p className={`text-[10px] mt-1 line-clamp-2 ${themeSettings.christmasSubStyle === 'winter-silver' ? 'text-sky-100' : 'text-slate-500'}`}>
                            Trắng tuyết tinh khôi viền băng lấp lánh
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {/* Christmas Background Music & Upload Section */}
                {isChristmas && (
                  <div className="p-4 sm:p-5 rounded-2xl border-2 bg-gradient-to-br from-emerald-50/70 via-teal-50/40 to-slate-50 border-emerald-200/80 shadow-xs space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/30 shrink-0 border border-emerald-400">
                          <Music className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h5 className="font-extrabold text-slate-900 text-xs sm:text-sm">Âm Nhạc Nền Giáng Sinh</h5>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                              Tự động phát
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                            Giai điệu Giáng sinh du dương, lưu tự động phát khi truy cập web
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleToggleChristmasMusic}
                        className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-black text-xs border transition-all cursor-pointer shadow-xs shrink-0 ${
                          themeSettings.enableChristmasMusic !== false
                            ? 'bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-700'
                            : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {themeSettings.enableChristmasMusic !== false ? (
                          <>
                            <ToggleRight className="w-4 h-4" />
                            <span>Bật Nhạc</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-4 h-4" />
                            <span>Tắt</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Track Selection & Volume Slider (when music is active) */}
                    {themeSettings.enableChristmasMusic !== false && (
                      <div className="space-y-3 pt-2 border-t border-emerald-200/60">
                        {/* Track list tabs */}
                        <div>
                          <label className="text-[11px] font-black uppercase tracking-wider text-emerald-900 block mb-1.5">
                            Chọn Giai Điệu Bài Hát:
                          </label>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {/* Track 1 */}
                            <button
                              type="button"
                              onClick={() => handleChangeTrack('jingle-bells')}
                              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                                (themeSettings.christmasMusicTrack || 'jingle-bells') === 'jingle-bells'
                                  ? 'bg-emerald-700 text-white border-emerald-800 shadow-xs'
                                  : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50'
                              }`}
                            >
                              <div className="flex items-center justify-between w-full mb-1">
                                <span className="text-xs font-black">🔔 Jingle Bells</span>
                                {(themeSettings.christmasMusicTrack || 'jingle-bells') === 'jingle-bells' && isPlayingMusic && (
                                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                                )}
                              </div>
                              <span className="text-[10px] opacity-80 line-clamp-1">Hộp nhạc ấm cúng</span>
                            </button>

                            {/* Track 2 */}
                            <button
                              type="button"
                              onClick={() => handleChangeTrack('we-wish-you')}
                              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                                themeSettings.christmasMusicTrack === 'we-wish-you'
                                  ? 'bg-emerald-700 text-white border-emerald-800 shadow-xs'
                                  : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50'
                              }`}
                            >
                              <div className="flex items-center justify-between w-full mb-1">
                                <span className="text-xs font-black">🎄 We Wish You</span>
                                {themeSettings.christmasMusicTrack === 'we-wish-you' && isPlayingMusic && (
                                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                                )}
                              </div>
                              <span className="text-[10px] opacity-80 line-clamp-1">Rộn ràng lễ hội</span>
                            </button>

                            {/* Track 3 */}
                            <button
                              type="button"
                              onClick={() => handleChangeTrack('silent-night')}
                              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                                themeSettings.christmasMusicTrack === 'silent-night'
                                  ? 'bg-emerald-700 text-white border-emerald-800 shadow-xs'
                                  : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50'
                              }`}
                            >
                              <div className="flex items-center justify-between w-full mb-1">
                                <span className="text-xs font-black">✨ Silent Night</span>
                                {themeSettings.christmasMusicTrack === 'silent-night' && isPlayingMusic && (
                                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                                )}
                              </div>
                              <span className="text-[10px] opacity-80 line-clamp-1">Đêm thánh êm đềm</span>
                            </button>

                            {/* Track 4: Custom Upload */}
                            <button
                              type="button"
                              onClick={() => {
                                if (themeSettings.customChristmasMusicData) {
                                  handleChangeTrack('custom');
                                }
                              }}
                              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                                themeSettings.christmasMusicTrack === 'custom'
                                  ? 'bg-emerald-700 text-white border-emerald-800 shadow-xs'
                                  : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50'
                              }`}
                            >
                              <div className="flex items-center justify-between w-full mb-1">
                                <span className="text-xs font-black">🎵 Tự Tải Lên</span>
                                {themeSettings.christmasMusicTrack === 'custom' && isPlayingMusic && (
                                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                                )}
                              </div>
                              <span className="text-[10px] opacity-80 line-clamp-1">
                                {themeSettings.customChristmasMusicName ? 'Tệp đã tải' : 'Chưa có file'}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* File Upload Zone */}
                        <div className="p-3 rounded-xl bg-white border border-emerald-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                              <Upload className="w-4 h-4" />
                            </div>
                            <div className="overflow-hidden">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {themeSettings.customChristmasMusicName ? (
                                  <span className="text-emerald-700">✓ Đang dùng: {themeSettings.customChristmasMusicName}</span>
                                ) : (
                                  'Tải lên tệp nhạc Giáng sinh của bạn (MP3, WAV...)'
                                )}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                Lưu an toàn trên trình duyệt và tự động phát khi truy cập web
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <label className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer transition-colors shadow-xs flex items-center gap-1.5">
                              <Upload className="w-3.5 h-3.5" />
                              <span>{themeSettings.customChristmasMusicName ? 'Đổi tệp' : 'Chọn tệp'}</span>
                              <input 
                                type="file" 
                                accept="audio/*" 
                                className="hidden" 
                                onChange={handleMusicFileUpload} 
                              />
                            </label>

                            {themeSettings.customChristmasMusicName && (
                              <button
                                type="button"
                                onClick={handleRemoveCustomAudio}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 transition-colors cursor-pointer"
                                title="Xóa nhạc tự tải và quay về mặc định"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Volume Slider */}
                        <div className="flex items-center gap-3 pt-1">
                          <div className="text-slate-500 shrink-0">
                            {(themeSettings.christmasMusicVolume ?? 0.35) > 0 ? (
                              <Volume2 className="w-4 h-4 text-emerald-700" />
                            ) : (
                              <VolumeX className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          <span className="text-xs font-bold text-slate-700 shrink-0">Âm lượng:</span>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.05"
                            value={themeSettings.christmasMusicVolume ?? 0.35}
                            onChange={handleVolumeChange}
                            className="w-full accent-emerald-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                          />
                          <span className="text-xs font-mono font-bold text-slate-600 min-w-9 text-right shrink-0">
                            {Math.round((themeSettings.christmasMusicVolume ?? 0.35) * 100)}%
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Switcher Card for National Day Theme */}
                <div className={`p-5 rounded-2xl border-2 shadow-xs flex items-center justify-between gap-4 ${
                  isNationalDay
                    ? 'bg-gradient-to-br from-red-50/80 via-white to-amber-50/50 border-red-200/80'
                    : 'bg-white border-slate-200'
                }`}>
                  <div className="flex items-center gap-3.5">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${
                      isNationalDay
                        ? 'bg-red-600 text-amber-300 border border-amber-300/50'
                        : 'bg-slate-100 text-slate-400 border border-slate-200'
                    }`}>
                      <SharpStar className={`w-6 h-6 ${isNationalDay ? 'text-amber-300 fill-amber-300 animate-pulse' : 'text-slate-400 fill-slate-300'}`} />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                        <span>Chủ Đề Quốc Khánh 2/9</span>
                        {isNationalDay && (
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-100 text-amber-800 rounded-md border border-amber-200">
                            Mừng Quốc Khánh
                          </span>
                        )}
                      </h4>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">
                        {isNationalDay
                          ? 'Đang bật giao diện Cờ Đỏ Sao Vàng chào mừng ngày 2/9'
                          : 'Đang tắt (sử dụng giao diện khác)'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleNationalDay}
                    className={`flex items-center gap-2 px-4 py-2 rounded-2xl font-black text-xs transition-all duration-200 cursor-pointer shadow-sm border-2 ${
                      isNationalDay
                        ? 'bg-red-600 text-amber-300 border-amber-300/60 shadow-red-600/20 hover:bg-red-700'
                        : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {isNationalDay ? (
                      <>
                        <ToggleRight className="w-5 h-5 text-amber-300" />
                        <span>ĐANG BẬT</span>
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-5 h-5 text-slate-400" />
                        <span>ĐANG TẮT</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Sub-style Selection Options for 2/9 (when enabled) */}
                {isNationalDay && (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-black uppercase tracking-wider text-red-900 flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-red-600" />
                        <span>Kiểu Dáng Hiển Thị (Sub-style 2/9)</span>
                      </label>
                      <span className="text-[11px] text-slate-500 font-semibold">Tự động đồng bộ hệ thống</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {/* Style 1: Classic Red */}
                      <button
                        type="button"
                        onClick={() => handleSelectSubStyle('classic-red')}
                        className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between h-32 ${
                          themeSettings.subStyle === 'classic-red'
                            ? 'bg-gradient-to-br from-red-600 to-rose-700 border-amber-400 text-white shadow-md ring-2 ring-amber-300/50 scale-[1.02]'
                            : 'bg-white border-slate-200 text-slate-800 hover:border-red-300 hover:bg-red-50/30'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <SharpStar className={`w-5 h-5 ${themeSettings.subStyle === 'classic-red' ? 'text-amber-300 fill-amber-300' : 'text-red-600 fill-red-600'}`} />
                          {themeSettings.subStyle === 'classic-red' && (
                            <span className="w-5 h-5 rounded-full bg-amber-400 text-red-900 flex items-center justify-center font-bold text-xs">
                              ✓
                            </span>
                          )}
                        </div>
                        <div>
                          <p className={`font-black text-xs ${themeSettings.subStyle === 'classic-red' ? 'text-amber-200' : 'text-slate-900'}`}>
                            🔴 Cờ Đỏ Sao Vàng
                          </p>
                          <p className={`text-[10px] mt-1 line-clamp-2 ${themeSettings.subStyle === 'classic-red' ? 'text-red-100' : 'text-slate-500'}`}>
                            Đỏ truyền thống rực rỡ với ngôi sao vàng 5 cánh sắc nét
                          </p>
                        </div>
                      </button>

                      {/* Style 2: Crimson Gold 3D */}
                      <button
                        type="button"
                        onClick={() => handleSelectSubStyle('crimson-gold')}
                        className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between h-32 ${
                          themeSettings.subStyle === 'crimson-gold'
                            ? 'bg-gradient-to-br from-red-800 via-rose-900 to-amber-900 border-amber-400 text-white shadow-md ring-2 ring-amber-300/50 scale-[1.02]'
                            : 'bg-white border-slate-200 text-slate-800 hover:border-red-300 hover:bg-red-50/30'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <SharpStar className={`w-5 h-5 ${themeSettings.subStyle === 'crimson-gold' ? 'text-amber-300 fill-amber-300' : 'text-amber-600 fill-amber-500'}`} />
                          {themeSettings.subStyle === 'crimson-gold' && (
                            <span className="w-5 h-5 rounded-full bg-amber-400 text-red-900 flex items-center justify-center font-bold text-xs">
                              ✓
                            </span>
                          )}
                        </div>
                        <div>
                          <p className={`font-black text-xs ${themeSettings.subStyle === 'crimson-gold' ? 'text-amber-200' : 'text-slate-900'}`}>
                            🌟 Đỏ Crimson & Viền Vàng 3D
                          </p>
                          <p className={`text-[10px] mt-1 line-clamp-2 ${themeSettings.subStyle === 'crimson-gold' ? 'text-amber-100/90' : 'text-slate-500'}`}>
                            Tông màu đỏ đầm mạ viền nổi vàng 3D sang trọng
                          </p>
                        </div>
                      </button>

                      {/* Style 3: Clean White */}
                      <button
                        type="button"
                        onClick={() => handleSelectSubStyle('clean-white')}
                        className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between h-32 ${
                          themeSettings.subStyle === 'clean-white'
                            ? 'bg-gradient-to-br from-slate-900 to-red-950 border-amber-400 text-white shadow-md ring-2 ring-amber-300/50 scale-[1.02]'
                            : 'bg-white border-slate-200 text-slate-800 hover:border-red-300 hover:bg-red-50/30'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <SharpStar className={`w-5 h-5 ${themeSettings.subStyle === 'clean-white' ? 'text-amber-300 fill-amber-300' : 'text-red-500 fill-red-500'}`} />
                          {themeSettings.subStyle === 'clean-white' && (
                            <span className="w-5 h-5 rounded-full bg-amber-400 text-red-900 flex items-center justify-center font-bold text-xs">
                              ✓
                            </span>
                          )}
                        </div>
                        <div>
                          <p className={`font-black text-xs ${themeSettings.subStyle === 'clean-white' ? 'text-amber-200' : 'text-slate-900'}`}>
                            ⚪ Theme Trắng Cờ Hoa
                          </p>
                          <p className={`text-[10px] mt-1 line-clamp-2 ${themeSettings.subStyle === 'clean-white' ? 'text-slate-200' : 'text-slate-500'}`}>
                            Nền trắng tinh khôi điểm nhấn cờ hoa Quốc khánh
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>
                )}
                
                {/* Switcher Card for Fireworks */}
                {isNationalDay && (
                  <div className={`p-4 rounded-2xl border-2 shadow-xs flex items-center justify-between gap-4 ${
                    themeSettings.enableFireworks === true
                      ? 'bg-gradient-to-br from-indigo-50/80 via-white to-blue-50/50 border-indigo-200/80'
                      : 'bg-white border-slate-200'
                  }`}>
                    <div className="flex items-center gap-3.5">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${
                        themeSettings.enableFireworks === true
                          ? 'bg-indigo-600 text-white border border-indigo-300/50'
                          : 'bg-slate-100 text-slate-400 border border-slate-200'
                      }`}>
                        <Sparkles className={`w-5 h-5 ${themeSettings.enableFireworks === true ? 'text-yellow-300 animate-pulse' : 'text-slate-400'}`} />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-xs flex items-center gap-1.5">
                          <span>Hiệu ứng Pháo hoa 2/9</span>
                        </h4>
                        <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                          {themeSettings.enableFireworks === true
                            ? 'Đang bật hiệu ứng pháo hoa trang trí'
                            : 'Đang tắt hiệu ứng pháo hoa'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleFireworks}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-black text-xs border transition-all cursor-pointer ${
                        themeSettings.enableFireworks === true
                          ? 'bg-indigo-600 text-white border-indigo-400 hover:bg-indigo-700'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {themeSettings.enableFireworks === true ? (
                        <>
                          <ToggleRight className="w-4 h-4 text-white" />
                          <span>Đang Bật</span>
                        </>
                      ) : (
                        <>
                          <ToggleLeft className="w-4 h-4" />
                          <span>Đang Tắt</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Live Preview Card */}
                <div className="space-y-2 pt-2">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Sun className="w-4 h-4 text-amber-500" />
                    <span>Xem Trước Giao Diện Thực Tế</span>
                  </span>

                  <div className={`p-5 rounded-3xl border-2 transition-all relative overflow-hidden ${
                    isChristmas
                      ? 'bg-gradient-to-r from-emerald-800 via-teal-800 to-rose-900 border-emerald-300 shadow-lg text-white'
                      : isNationalDay
                        ? 'bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 border-amber-300 shadow-lg text-white'
                        : 'bg-white border-slate-200 shadow-xs text-slate-900'
                  }`}>
                    <div className="flex items-center justify-between relative z-10">
                      <div className="flex items-center gap-3">
                        {isChristmas ? (
                          <div className="p-2.5 bg-emerald-500 text-white rounded-2xl shadow-md border border-emerald-300 shrink-0">
                            <Snowflake className="w-6 h-6 animate-spin" style={{ animationDuration: '6s' }} />
                          </div>
                        ) : isNationalDay ? (
                          <div className="p-2.5 bg-amber-400 text-red-950 rounded-2xl shadow-md border border-amber-200 shrink-0">
                            <SharpStar className="w-6 h-6 fill-red-950 text-red-950" />
                          </div>
                        ) : (
                          <div className="p-2.5 bg-sky-100 text-sky-600 rounded-2xl border border-sky-200 shrink-0">
                            <Sparkles className="w-6 h-6" />
                          </div>
                        )}
                        <div>
                          <p className={`font-black text-sm ${isChristmas ? 'text-emerald-100' : isNationalDay ? 'text-amber-200' : 'text-slate-900'}`}>
                            {isChristmas
                              ? '🎄 Giáng Sinh & Chào Đón 2026 - TutorFlow'
                              : isNationalDay
                                ? '🇻🇳 Chào Mừng Quốc Khánh 2/9 - TutorFlow'
                                : '📘 TutorFlow - Cổng Quản Lý Gia Sư & Lớp Học'}
                          </p>
                          <p className={`text-xs mt-0.5 ${isChristmas ? 'text-emerald-200/90' : isNationalDay ? 'text-amber-100/90' : 'text-slate-500'}`}>
                            {isChristmas
                              ? 'Mùa Lễ Hội 2026: ' + ((themeSettings.christmasSubStyle || 'forest-pine') === 'forest-pine' ? '🌲 Rừng Thông Xanh' : themeSettings.christmasSubStyle === 'festive-red' ? '🎁 Đỏ Rượu & Chuông Vàng' : '❄️ Băng Tuyết Bạc')
                              : isNationalDay
                                ? 'Kiểu hiển thị: ' + (themeSettings.subStyle === 'classic-red' ? '🔴 Cờ Đỏ Sao Vàng Classic' : themeSettings.subStyle === 'crimson-gold' ? '🌟 Đỏ Crimson 3D' : '⚪ Theme Trắng Cờ Hoa')
                                : 'Giao diện gốc tiêu chuẩn TutorFlow'}
                          </p>
                        </div>
                      </div>

                      <span className={`px-3 py-1 rounded-xl font-extrabold text-xs border ${
                        isChristmas
                          ? 'bg-emerald-300 text-emerald-950 border-emerald-200'
                          : isNationalDay
                            ? 'bg-amber-300 text-red-950 border-amber-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}>
                        {isChristmas ? 'Christmas Active' : isNationalDay ? 'National Day' : 'Standard'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Account Data Backup & Excel Export Card */}
                {onExportData && (
                  <div className="p-5 rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-teal-50/30 to-white shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-emerald-600/30">
                          <FileSpreadsheet className="w-5 h-5 stroke-[2.2]" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-extrabold text-sm text-slate-900 tracking-tight">
                              Sao Lưu & Xuất Dữ Liệu Excel
                            </h4>
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                              .xlsx
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 font-medium mt-1 leading-relaxed">
                            Xuất toàn bộ thông tin học viên, nhật ký buổi học, doanh thu, công nợ và sổ thu chi ra file Excel đa trang tính để backup và theo dõi ngoại tuyến.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onExportData();
                        }}
                        className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm shadow-emerald-600/20 shrink-0 cursor-pointer border-none"
                      >
                        <Download className="w-4 h-4 stroke-[2.5]" />
                        <span>Xuất File Excel Ngay</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'storage' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-sm">Kho Lưu Trữ Theme System</h4>
                    <p className="text-xs text-slate-500 font-medium">Chọn nhanh các chủ đề đã được lưu trữ & thiết kế sẵn</p>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl">
                    4 Themes sẵn sàng
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Theme 1: Christmas 2026 */}
                  <div className={`p-4 rounded-3xl border-2 transition-all flex flex-col justify-between space-y-4 ${
                    isChristmas
                      ? 'bg-gradient-to-br from-emerald-50 via-teal-50/40 to-white border-emerald-400 ring-2 ring-emerald-400/30 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-emerald-300'
                  }`}>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center border border-emerald-300 shadow-xs">
                          <Snowflake className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h5 className="font-extrabold text-slate-900 text-sm">Giáng Sinh 2026</h5>
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                            Mùa Lễ Hội
                          </span>
                        </div>
                      </div>
                      {isChristmas ? (
                        <span className="px-2.5 py-1 bg-emerald-600 text-white text-[10px] font-black rounded-lg shadow-xs flex items-center gap-1">
                          <Check className="w-3 h-3" /> ĐANG DÙNG
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-lg border border-emerald-200">
                          Hot 2026
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      Chủ đề Mùa Đông Giáng Sinh 2026 với bông tuyết nhẹ rơi, màu xanh cây thông, viền bento card kẹo gậy và ánh chuông vàng ngân vang.
                    </p>

                    <button
                      type="button"
                      onClick={() => handleApplyThemeFromStorage('christmas')}
                      disabled={isChristmas}
                      className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
                        isChristmas
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20'
                      }`}
                    >
                      <span>{isChristmas ? 'Đang kích hoạt' : 'Áp dụng Giáng Sinh 2026'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Theme 2: National Day */}
                  <div className={`p-4 rounded-3xl border-2 transition-all flex flex-col justify-between space-y-4 ${
                    isNationalDay
                      ? 'bg-gradient-to-br from-red-50 via-amber-50/50 to-white border-red-300 ring-2 ring-red-400/30'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-red-600 text-amber-300 flex items-center justify-center border border-amber-300/50 shadow-xs">
                          <SharpStar className="w-5 h-5 text-amber-300 fill-amber-300" />
                        </div>
                        <div>
                          <h5 className="font-extrabold text-slate-900 text-sm">Mừng Quốc Khánh 2/9</h5>
                          <span className="text-[10px] font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-md">
                            Cờ Đỏ Sao Vàng
                          </span>
                        </div>
                      </div>
                      {isNationalDay ? (
                        <span className="px-2.5 py-1 bg-red-600 text-amber-300 text-[10px] font-black rounded-lg shadow-xs flex items-center gap-1">
                          <Check className="w-3 h-3" /> ĐANG DÙNG
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-lg">
                          Kho Lưu Trữ
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      Theme chào mừng ngày Quốc khánh Việt Nam 2/9 với ngôi sao vàng 5 cánh sắc nét, banner và biểu đồ màu cờ sắc thắm.
                    </p>

                    <button
                      type="button"
                      onClick={() => handleApplyThemeFromStorage('national-day')}
                      disabled={isNationalDay}
                      className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
                        isNationalDay
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                          : 'bg-red-600 text-amber-300 hover:bg-red-700 shadow-md shadow-red-600/20'
                      }`}
                    >
                      <span>{isNationalDay ? 'Đang kích hoạt' : 'Áp dụng Quốc Khánh'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Theme 3: Standard Modern Light */}
                  <div className={`p-4 rounded-3xl border-2 transition-all flex flex-col justify-between space-y-4 ${
                    themeSettings.activeThemeId === 'default' && !themeSettings.isNationalDayEnabled
                      ? 'bg-gradient-to-br from-sky-50 via-indigo-50/50 to-white border-sky-300 ring-2 ring-sky-400/30'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-sky-500 text-white flex items-center justify-center border border-sky-300 shadow-xs">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <div>
                          <h5 className="font-extrabold text-slate-900 text-sm">Giao Diện Tiêu Chuẩn</h5>
                          <span className="text-[10px] font-bold text-sky-600 bg-sky-100 px-2 py-0.5 rounded-md">
                            Modern Light
                          </span>
                        </div>
                      </div>
                      {themeSettings.activeThemeId === 'default' && !themeSettings.isNationalDayEnabled ? (
                        <span className="px-2.5 py-1 bg-sky-600 text-white text-[10px] font-black rounded-lg shadow-xs flex items-center gap-1">
                          <Check className="w-3 h-3" /> ĐANG DÙNG
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-lg">
                          Giao diện gốc
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      Giao diện mặc định thanh lịch của TutorFlow với tone màu xanh Sky & Indigo hiện đại, tối giản và dịu mắt.
                    </p>

                    <button
                      type="button"
                      onClick={() => handleApplyThemeFromStorage('default')}
                      disabled={themeSettings.activeThemeId === 'default' && !themeSettings.isNationalDayEnabled}
                      className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
                        themeSettings.activeThemeId === 'default' && !themeSettings.isNationalDayEnabled
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                          : 'bg-sky-600 text-white hover:bg-sky-700 shadow-md shadow-sky-600/20'
                      }`}
                    >
                      <span>{themeSettings.activeThemeId === 'default' && !themeSettings.isNationalDayEnabled ? 'Đang kích hoạt' : 'Sử dụng Tiêu Chuẩn'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Theme 4: Tet Holiday */}
                  <div className="p-4 rounded-3xl border-2 border-slate-200 bg-slate-50/50 flex flex-col justify-between space-y-4 opacity-90">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center border border-amber-300 shadow-xs">
                          <Star className="w-5 h-5 text-amber-200" />
                        </div>
                        <div>
                          <h5 className="font-extrabold text-slate-900 text-sm">Tết Nguyên Đán</h5>
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md">
                            Đỏ Mai Vàng
                          </span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 bg-slate-200 text-slate-700 text-[10px] font-bold rounded-lg">
                        Lưu trữ
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 leading-relaxed">
                      Chủ đề Tết Nguyên Đán rực rỡ sắc xuân với hoa mai vàng, phong bao lì xì và thông điệp may mắn đầu năm.
                    </p>

                    <button
                      type="button"
                      onClick={() => handleApplyThemeFromStorage('tet')}
                      className="w-full py-2.5 rounded-xl font-bold text-xs bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 transition-all cursor-pointer"
                    >
                      Chọn trước cho dịp Tết
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="p-5 bg-slate-50/90 border-t border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500">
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
