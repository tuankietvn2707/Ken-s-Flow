import { createPortal } from 'react-dom';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Palette, Sparkles, Check, ToggleLeft, ToggleRight, FolderHeart, Star, ShieldCheck, Sun, Layers, ArrowRight } from 'lucide-react';
import { SharpStar, NationalDaySubStyle } from './dashboard/NationalDayThemeBanner';
import { toast } from 'sonner';

export interface ThemeSettings {
  isNationalDayEnabled: boolean;
  subStyle: NationalDaySubStyle;
  activeThemeId: 'national-day' | 'default' | 'tet' | 'christmas';
  enableFireworks?: boolean;
}

interface ThemeSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  themeSettings: ThemeSettings;
  setThemeSettings: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  studentName?: string;
  onNavigateToProfile?: () => void;
}

export function ThemeSettingsModal({
  isOpen,
  onClose,
  themeSettings,
  setThemeSettings,
  studentName,
  onNavigateToProfile
}: ThemeSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'settings' | 'storage'>('settings');

  const handleToggleFireworks = () => {
    setThemeSettings(prev => {
      const nextEnabled = prev.enableFireworks === false ? true : false;
      const updated = { ...prev, enableFireworks: nextEnabled };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      toast.success(nextEnabled ? 'Đã bật pháo hoa!' : 'Đã tắt pháo hoa!');
      return updated;
    });
  };

  const handleToggleNationalDay = () => {
    setThemeSettings(prev => {
      const nextEnabled = !prev.isNationalDayEnabled;
      const nextThemeId = nextEnabled ? 'national-day' : 'default';
      const updated = {
        ...prev,
        isNationalDayEnabled: nextEnabled,
        activeThemeId: nextThemeId as any
      };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      toast.success(nextEnabled ? 'Đã bật Chủ đề Quốc Khánh 2/9!' : 'Đã chuyển về Giao diện Tiêu chuẩn');
      return updated;
    });
  };

  const handleSelectSubStyle = (style: NationalDaySubStyle) => {
    setThemeSettings(prev => {
      const updated = { ...prev, subStyle: style, isNationalDayEnabled: true, activeThemeId: 'national-day' as const };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      toast.success('Đã cập nhật kiểu hiển thị Lễ Quốc Khánh!');
      return updated;
    });
  };

  const handleApplyThemeFromStorage = (themeId: 'national-day' | 'default' | 'tet' | 'christmas') => {
    setThemeSettings(prev => {
      const isNatDay = themeId === 'national-day';
      const updated: ThemeSettings = {
        ...prev,
        activeThemeId: themeId,
        isNationalDayEnabled: isNatDay
      };
      localStorage.setItem('tutorflow_theme_settings', JSON.stringify(updated));
      
      if (themeId === 'national-day') {
        toast.success('Đã áp dụng Chủ đề Lễ Quốc Khánh 2/9 thành công!');
      } else if (themeId === 'default') {
        toast.success('Đã áp dụng Giao diện Tiêu chuẩn TutorFlow!');
      } else if (themeId === 'tet') {
        toast.info('Chủ đề Tết Nguyên Đán đã được chọn vào bộ nhớ tạm!');
      } else {
        toast.info('Chủ đề Giáng Sinh đã được chọn vào bộ nhớ tạm!');
      }
      return updated;
    });
  };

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
          <div className={`h-2.5 w-full ${themeSettings.isNationalDayEnabled ? 'bg-gradient-to-r from-red-600 via-amber-400 to-rose-600' : 'bg-gradient-to-r from-indigo-600 via-sky-400 to-indigo-600'}`} />

          {/* Modal Header */}
          <div className={`p-6 border-b flex items-center justify-between ${themeSettings.isNationalDayEnabled ? 'bg-gradient-to-tr from-red-50/60 via-amber-50/40 to-slate-50 border-red-100/80' : 'bg-gradient-to-tr from-slate-50 to-white border-slate-200'}`}>
            <div className="flex items-center gap-3.5">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-md border-2 shrink-0 ${themeSettings.isNationalDayEnabled ? 'bg-gradient-to-br from-red-600 to-amber-500 text-white border-amber-300/60' : 'bg-white text-indigo-600 border-indigo-100'}`}>
                <Palette className={`w-6 h-6 ${themeSettings.isNationalDayEnabled ? 'text-amber-200' : 'text-indigo-600'}`} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-lg text-slate-900 tracking-tight">Cài Đặt & Kho Lưu Trữ Theme</h3>
                  {themeSettings.isNationalDayEnabled && (
                    <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-red-100 text-red-700 rounded-full border border-red-200">
                      2/9 Special
                    </span>
                  )}
                  {studentName && (
                    <span className="px-2 py-0.5 text-[10px] font-extrabold text-sky-700 bg-sky-100 rounded-full border border-sky-200">
                      🎓 {studentName}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Tùy chỉnh giao diện, bật/tắt theme Lễ Quốc Khánh & quản lý kho theme TutorFlow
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
                  ? themeSettings.isNationalDayEnabled ? 'bg-white text-red-700 border-red-200 shadow-xs border-b-white -mb-[1px]' : 'bg-white text-indigo-700 border-indigo-200 shadow-xs border-b-white -mb-[1px]'
                  : 'bg-transparent text-slate-500 border-transparent hover:text-slate-800'
              }`}
            >
              <Sparkles className={`w-4 h-4 ${themeSettings.isNationalDayEnabled ? 'text-amber-500' : 'text-indigo-500'}`} />
              <span>Cài Đặt Theme</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('storage')}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-black rounded-t-2xl border-t-2 border-x-2 transition-all cursor-pointer ${
                activeTab === 'storage'
                  ? themeSettings.isNationalDayEnabled ? 'bg-white text-red-700 border-red-200 shadow-xs border-b-white -mb-[1px]' : 'bg-white text-indigo-700 border-indigo-200 shadow-xs border-b-white -mb-[1px]'
                  : 'bg-transparent text-slate-500 border-transparent hover:text-slate-800'
              }`}
            >
              <FolderHeart className={`w-4 h-4 ${themeSettings.isNationalDayEnabled ? 'text-red-500' : 'text-indigo-500'}`} />
              <span>Kho Lưu Trữ Theme</span>
            </button>
          </div>

          {/* Modal Content */}
          <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
            {activeTab === 'settings' && (
              <div className="space-y-6">
                {/* Switcher Card for National Day Theme */}
                <div className={`p-5 rounded-2xl border-2 shadow-xs flex items-center justify-between gap-4 ${
                  themeSettings.isNationalDayEnabled
                    ? 'bg-gradient-to-br from-red-50/80 via-white to-amber-50/50 border-red-200/80'
                    : 'bg-white border-slate-200'
                }`}>
                  <div className="flex items-center gap-3.5">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${
                      themeSettings.isNationalDayEnabled
                        ? 'bg-red-600 text-amber-300 border border-amber-300/50'
                        : 'bg-slate-100 text-slate-400 border border-slate-200'
                    }`}>
                      <SharpStar className={`w-6 h-6 ${themeSettings.isNationalDayEnabled ? 'text-amber-300 fill-amber-300 animate-pulse' : 'text-slate-400 fill-slate-300'}`} />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                        <span>Chủ Đề Quốc Khánh 2/9</span>
                        {themeSettings.isNationalDayEnabled && (
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-100 text-amber-800 rounded-md border border-amber-200">
                            Mừng Quốc Khánh
                          </span>
                        )}
                      </h4>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">
                        {themeSettings.isNationalDayEnabled
                          ? 'Đang bật giao diện Cờ Đỏ Sao Vàng chào mừng ngày 2/9'
                          : 'Đang tắt (sử dụng giao diện Tiêu chuẩn TutorFlow)'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleNationalDay}
                    className={`flex items-center gap-2 px-4 py-2 rounded-2xl font-black text-xs transition-all duration-200 cursor-pointer shadow-sm border-2 ${
                      themeSettings.isNationalDayEnabled
                        ? 'bg-red-600 text-amber-300 border-amber-300/60 shadow-red-600/20 hover:bg-red-700'
                        : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {themeSettings.isNationalDayEnabled ? (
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

                
                {/* Switcher Card for Fireworks */}
                <div className={`p-5 rounded-2xl border-2 shadow-xs flex items-center justify-between gap-4 ${
                  themeSettings.enableFireworks !== false
                    ? 'bg-gradient-to-br from-indigo-50/80 via-white to-blue-50/50 border-indigo-200/80'
                    : 'bg-white border-slate-200'
                }`}>
                  <div className="flex items-center gap-3.5">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${
                      themeSettings.enableFireworks !== false
                        ? 'bg-indigo-600 text-white border border-indigo-300/50'
                        : 'bg-slate-100 text-slate-400 border border-slate-200'
                    }`}>
                      <Sparkles className={`w-6 h-6 ${themeSettings.enableFireworks !== false ? 'text-yellow-300 animate-pulse' : 'text-slate-400'}`} />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                        <span>Hiệu ứng Pháo hoa</span>
                      </h4>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">
                        {themeSettings.enableFireworks !== false
                          ? 'Đang bật hiệu ứng pháo hoa trang trí'
                          : 'Đang tắt hiệu ứng pháo hoa'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleFireworks}
                    className={`flex items-center gap-2 px-4 py-2 rounded-2xl font-black text-xs transition-all duration-200 cursor-pointer shadow-sm border-2 ${
                      themeSettings.enableFireworks !== false
                        ? 'bg-indigo-600 text-white border-indigo-400/60 hover:bg-indigo-700'
                        : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {themeSettings.enableFireworks !== false ? (
                      <>
                        <ToggleRight className="w-5 h-5 text-white" />
                        Đang Bật
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-5 h-5" />
                        Đang Tắt
                      </>
                    )}
                  </button>
                </div>

                {/* Sub-style Selection Options (when enabled) */}
                {themeSettings.isNationalDayEnabled && (
                  <div className="space-y-3 pt-2">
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

                {/* Live Preview Card */}
                <div className="space-y-2 pt-2">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Sun className="w-4 h-4 text-amber-500" />
                    <span>Xem Trước Giao Diện Thực Tế</span>
                  </span>

                  <div className={`p-5 rounded-3xl border-2 transition-all relative overflow-hidden ${
                    themeSettings.isNationalDayEnabled
                      ? 'bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 border-amber-300 shadow-lg text-white'
                      : 'bg-white border-slate-200 shadow-xs text-slate-900'
                  }`}>
                    <div className="flex items-center justify-between relative z-10">
                      <div className="flex items-center gap-3">
                        {themeSettings.isNationalDayEnabled ? (
                          <div className="p-2.5 bg-amber-400 text-red-950 rounded-2xl shadow-md border border-amber-200 shrink-0">
                            <SharpStar className="w-6 h-6 fill-red-950 text-red-950" />
                          </div>
                        ) : (
                          <div className="p-2.5 bg-sky-100 text-sky-600 rounded-2xl border border-sky-200 shrink-0">
                            <Sparkles className="w-6 h-6" />
                          </div>
                        )}
                        <div>
                          <p className={`font-black text-sm ${themeSettings.isNationalDayEnabled ? 'text-amber-200' : 'text-slate-900'}`}>
                            {themeSettings.isNationalDayEnabled
                              ? '🇻🇳 Chào Mừng Quốc Khánh 2/9 - '
                              : '📘 TutorFlow - Cổng Quản Lý Gia Sư & Lớp Học'}
                          </p>
                          <p className={`text-xs mt-0.5 ${themeSettings.isNationalDayEnabled ? 'text-amber-100/90' : 'text-slate-500'}`}>
                            {themeSettings.isNationalDayEnabled
                              ? 'Kiểu hiển thị: ' + (themeSettings.subStyle === 'classic-red' ? '🔴 Cờ Đỏ Sao Vàng Classic' : themeSettings.subStyle === 'crimson-gold' ? '🌟 Đỏ Crimson 3D' : '⚪ Theme Trắng Cờ Hoa')
                              : 'Giao diện gốc tiêu chuẩn TutorFlow'}
                          </p>
                        </div>
                      </div>

                      <span className={`px-3 py-1 rounded-xl font-extrabold text-xs border ${
                        themeSettings.isNationalDayEnabled
                          ? 'bg-amber-300 text-red-950 border-amber-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}>
                        {themeSettings.isNationalDayEnabled ? 'Active Theme' : 'Standard'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'storage' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-sm">Kho Lưu Trữ Theme System</h4>
                    <p className="text-xs text-slate-500 font-medium">Danh sách các chủ đề giao diện đã được lưu trữ & chuẩn bị sẵn</p>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl">
                    4 Themes khả dụng
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Theme 1: National Day */}
                  <div className={`p-4 rounded-3xl border-2 transition-all flex flex-col justify-between space-y-4 ${
                    themeSettings.activeThemeId === 'national-day' && themeSettings.isNationalDayEnabled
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
                      {themeSettings.activeThemeId === 'national-day' && themeSettings.isNationalDayEnabled ? (
                        <span className="px-2.5 py-1 bg-red-600 text-amber-300 text-[10px] font-black rounded-lg shadow-xs flex items-center gap-1">
                          <Check className="w-3 h-3" /> ĐANG DÙNG
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-lg">
                          Kho Theme
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      Theme chào mừng ngày Quốc khánh Việt Nam 2/9 với ngôi sao vàng 5 cánh sắc nét, banner và biểu đồ màu cờ sắc thắm.
                    </p>

                    <button
                      type="button"
                      onClick={() => handleApplyThemeFromStorage('national-day')}
                      disabled={themeSettings.activeThemeId === 'national-day' && themeSettings.isNationalDayEnabled}
                      className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
                        themeSettings.activeThemeId === 'national-day' && themeSettings.isNationalDayEnabled
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                          : 'bg-red-600 text-amber-300 hover:bg-red-700 shadow-md shadow-red-600/20'
                      }`}
                    >
                      <span>{themeSettings.activeThemeId === 'national-day' && themeSettings.isNationalDayEnabled ? 'Đang kích hoạt' : 'Áp dụng Theme này'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Theme 2: Standard Modern Light */}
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
                      <span>{themeSettings.activeThemeId === 'default' && !themeSettings.isNationalDayEnabled ? 'Đang kích hoạt' : 'Sử dụng Giao diện Tiêu chuẩn'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Theme 3: Tet Holiday */}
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

                  {/* Theme 4: Christmas */}
                  <div className="p-4 rounded-3xl border-2 border-slate-200 bg-slate-50/50 flex flex-col justify-between space-y-4 opacity-90">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center border border-emerald-300 shadow-xs">
                          <ShieldCheck className="w-5 h-5 text-emerald-200" />
                        </div>
                        <div>
                          <h5 className="font-extrabold text-slate-900 text-sm">Giáng Sinh & Năm Mới</h5>
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                            Mùa Lễ Hội
                          </span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 bg-slate-200 text-slate-700 text-[10px] font-bold rounded-lg">
                        Lưu trữ
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 leading-relaxed">
                      Chủ đề Mùa Lễ Hội Giáng sinh với bông tuyết nhẹ rơi, màu xanh thông nõn và chuông vàng ngân vang.
                    </p>

                    <button
                      type="button"
                      onClick={() => handleApplyThemeFromStorage('christmas')}
                      className="w-full py-2.5 rounded-xl font-bold text-xs bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 transition-all cursor-pointer"
                    >
                      Chọn trước Giáng Sinh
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
