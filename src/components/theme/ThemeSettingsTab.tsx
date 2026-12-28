import React from 'react';
import TetBanner from '../dashboard/TetBanner';
import {
  Download,
  FileSpreadsheet,
  Gift,
  Layers,
  Music,
  Snowflake,
  Sparkles,
  Sun,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Trees,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SharpStar } from '../dashboard/NationalDayThemeBanner';
import { ChristmasSubStyle, NationalDaySubStyle, ThemeSettings } from '../../types/theme';

interface ThemeSettingsTabProps {
  themeSettings: ThemeSettings;
  isChristmas: boolean;
  isNationalDay: boolean;
  isPlayingMusic: boolean;
  onToggleChristmas: () => void;
  onToggleSnowfall: () => void;
  onSelectChristmasSubStyle: (style: ChristmasSubStyle) => void;
  onToggleChristmasMusic: () => void;
  onChangeTrack: (track: 'jingle-bells' | 'we-wish-you' | 'silent-night' | 'custom') => void;
  onMusicFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveCustomAudio: () => void;
  onVolumeChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onToggleNationalDay: () => void;
  onSelectSubStyle: (style: NationalDaySubStyle) => void;
  onToggleFireworks: () => void;
  onExportData?: () => void;
  onCloseModal: () => void;
}

export const ThemeSettingsTab: React.FC<ThemeSettingsTabProps> = ({
  themeSettings,
  isChristmas,
  isNationalDay,
  isPlayingMusic,
  onToggleChristmas,
  onToggleSnowfall,
  onSelectChristmasSubStyle,
  onToggleChristmasMusic,
  onChangeTrack,
  onMusicFileUpload,
  onRemoveCustomAudio,
  onVolumeChange,
  onToggleNationalDay,
  onSelectSubStyle,
  onToggleFireworks,
  onExportData,
  onCloseModal,
}) => {
  return (
    <div className="space-y-5">
      {/* Switcher Card for Christmas 2026 Theme */}
      <div
        className={`p-5 rounded-2xl border-2 shadow-xs flex items-center justify-between gap-4 ${
          isChristmas
            ? 'bg-gradient-to-br from-emerald-50 via-teal-50/40 to-red-50/40 border-emerald-300 ring-2 ring-emerald-400/20'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-3.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${
              isChristmas
                ? 'bg-gradient-to-br from-emerald-600 to-teal-700 text-white border border-emerald-300/50'
                : 'bg-slate-100 text-slate-400 border border-slate-200'
            }`}
          >
            <Snowflake
              className={`w-6 h-6 ${isChristmas ? 'text-white animate-spin' : 'text-slate-400'}`}
              style={{ animationDuration: '6s' }}
            />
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
          onClick={onToggleChristmas}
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

      {/* Snowfall Effect */}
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
            onClick={onToggleSnowfall}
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

      {/* Christmas Sub-styles */}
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
            <button
              type="button"
              onClick={() => onSelectChristmasSubStyle('forest-pine')}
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
                <p
                  className={`font-black text-xs ${
                    (themeSettings.christmasSubStyle || 'forest-pine') === 'forest-pine'
                      ? 'text-emerald-200'
                      : 'text-slate-900'
                  }`}
                >
                  🌲 Rừng Thông Xanh
                </p>
                <p
                  className={`text-[10px] mt-1 line-clamp-2 ${
                    (themeSettings.christmasSubStyle || 'forest-pine') === 'forest-pine'
                      ? 'text-emerald-100'
                      : 'text-slate-500'
                  }`}
                >
                  Xanh thông nõn dịu mát viền rực rỡ lễ hội
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectChristmasSubStyle('festive-red')}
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
                <p
                  className={`font-black text-xs ${
                    themeSettings.christmasSubStyle === 'festive-red' ? 'text-amber-200' : 'text-slate-900'
                  }`}
                >
                  🎁 Đỏ Rượu & Chuông Vàng
                </p>
                <p
                  className={`text-[10px] mt-1 line-clamp-2 ${
                    themeSettings.christmasSubStyle === 'festive-red' ? 'text-rose-100' : 'text-slate-500'
                  }`}
                >
                  Đỏ ấm áp giáng sinh phối nơ ruy băng vàng
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectChristmasSubStyle('winter-silver')}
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
                <p
                  className={`font-black text-xs ${
                    themeSettings.christmasSubStyle === 'winter-silver' ? 'text-sky-200' : 'text-slate-900'
                  }`}
                >
                  ❄️ Băng Tuyết Bạc
                </p>
                <p
                  className={`text-[10px] mt-1 line-clamp-2 ${
                    themeSettings.christmasSubStyle === 'winter-silver' ? 'text-sky-100' : 'text-slate-500'
                  }`}
                >
                  Trắng tuyết tinh khôi viền băng lấp lánh
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Christmas Background Music */}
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
              onClick={onToggleChristmasMusic}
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

          {themeSettings.enableChristmasMusic !== false && (
            <div className="space-y-3 pt-2 border-t border-emerald-200/60">
              <div>
                <label className="text-[11px] font-black uppercase tracking-wider text-emerald-900 block mb-1.5">
                  Chọn Giai Điệu Bài Hát:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeTrack('jingle-bells')}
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

                  <button
                    type="button"
                    onClick={() => onChangeTrack('we-wish-you')}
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

                  <button
                    type="button"
                    onClick={() => onChangeTrack('silent-night')}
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

                  <button
                    type="button"
                    onClick={() => {
                      if (themeSettings.customChristmasMusicData) {
                        onChangeTrack('custom');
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
                    <input type="file" accept="audio/*" className="hidden" onChange={onMusicFileUpload} />
                  </label>

                  {themeSettings.customChristmasMusicName && (
                    <button
                      type="button"
                      onClick={onRemoveCustomAudio}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 transition-colors cursor-pointer"
                      title="Xóa nhạc tự tải và quay về mặc định"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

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
                  onChange={onVolumeChange}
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
      <div
        className={`p-5 rounded-2xl border-2 shadow-xs flex items-center justify-between gap-4 ${
          isNationalDay
            ? 'bg-gradient-to-br from-red-50/80 via-white to-amber-50/50 border-red-200/80'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-3.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${
              isNationalDay
                ? 'bg-red-600 text-amber-300 border border-amber-300/50'
                : 'bg-slate-100 text-slate-400 border border-slate-200'
            }`}
          >
            <SharpStar
              className={`w-6 h-6 ${
                isNationalDay ? 'text-amber-300 fill-amber-300 animate-pulse' : 'text-slate-400 fill-slate-300'
              }`}
            />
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
          onClick={onToggleNationalDay}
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

      {/* Sub-style Selection Options for 2/9 */}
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
            <button
              type="button"
              onClick={() => onSelectSubStyle('classic-red')}
              className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between h-32 ${
                themeSettings.subStyle === 'classic-red'
                  ? 'bg-gradient-to-br from-red-600 to-rose-700 border-amber-400 text-white shadow-md ring-2 ring-amber-300/50 scale-[1.02]'
                  : 'bg-white border-slate-200 text-slate-800 hover:border-red-300 hover:bg-red-50/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <SharpStar
                  className={`w-5 h-5 ${
                    themeSettings.subStyle === 'classic-red'
                      ? 'text-amber-300 fill-amber-300'
                      : 'text-red-600 fill-red-600'
                  }`}
                />
                {themeSettings.subStyle === 'classic-red' && (
                  <span className="w-5 h-5 rounded-full bg-amber-400 text-red-900 flex items-center justify-center font-bold text-xs">
                    ✓
                  </span>
                )}
              </div>
              <div>
                <p
                  className={`font-black text-xs ${
                    themeSettings.subStyle === 'classic-red' ? 'text-amber-200' : 'text-slate-900'
                  }`}
                >
                  🔴 Cờ Đỏ Sao Vàng
                </p>
                <p
                  className={`text-[10px] mt-1 line-clamp-2 ${
                    themeSettings.subStyle === 'classic-red' ? 'text-red-100' : 'text-slate-500'
                  }`}
                >
                  Đỏ truyền thống rực rỡ với ngôi sao vàng 5 cánh sắc nét
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectSubStyle('crimson-gold')}
              className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between h-32 ${
                themeSettings.subStyle === 'crimson-gold'
                  ? 'bg-gradient-to-br from-red-800 via-rose-900 to-amber-900 border-amber-400 text-white shadow-md ring-2 ring-amber-300/50 scale-[1.02]'
                  : 'bg-white border-slate-200 text-slate-800 hover:border-red-300 hover:bg-red-50/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <SharpStar
                  className={`w-5 h-5 ${
                    themeSettings.subStyle === 'crimson-gold'
                      ? 'text-amber-300 fill-amber-300'
                      : 'text-amber-600 fill-amber-500'
                  }`}
                />
                {themeSettings.subStyle === 'crimson-gold' && (
                  <span className="w-5 h-5 rounded-full bg-amber-400 text-red-900 flex items-center justify-center font-bold text-xs">
                    ✓
                  </span>
                )}
              </div>
              <div>
                <p
                  className={`font-black text-xs ${
                    themeSettings.subStyle === 'crimson-gold' ? 'text-amber-200' : 'text-slate-900'
                  }`}
                >
                  🌟 Đỏ Crimson & Viền Vàng 3D
                </p>
                <p
                  className={`text-[10px] mt-1 line-clamp-2 ${
                    themeSettings.subStyle === 'crimson-gold' ? 'text-amber-100/90' : 'text-slate-500'
                  }`}
                >
                  Tông màu đỏ đầm mạ viền nổi vàng 3D sang trọng
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectSubStyle('clean-white')}
              className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between h-32 ${
                themeSettings.subStyle === 'clean-white'
                  ? 'bg-gradient-to-br from-slate-900 to-red-950 border-amber-400 text-white shadow-md ring-2 ring-amber-300/50 scale-[1.02]'
                  : 'bg-white border-slate-200 text-slate-800 hover:border-red-300 hover:bg-red-50/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <SharpStar
                  className={`w-5 h-5 ${
                    themeSettings.subStyle === 'clean-white'
                      ? 'text-amber-300 fill-amber-300'
                      : 'text-red-500 fill-red-500'
                  }`}
                />
                {themeSettings.subStyle === 'clean-white' && (
                  <span className="w-5 h-5 rounded-full bg-amber-400 text-red-900 flex items-center justify-center font-bold text-xs">
                    ✓
                  </span>
                )}
              </div>
              <div>
                <p
                  className={`font-black text-xs ${
                    themeSettings.subStyle === 'clean-white' ? 'text-amber-200' : 'text-slate-900'
                  }`}
                >
                  ⚪ Theme Trắng Cờ Hoa
                </p>
                <p
                  className={`text-[10px] mt-1 line-clamp-2 ${
                    themeSettings.subStyle === 'clean-white' ? 'text-slate-200' : 'text-slate-500'
                  }`}
                >
                  Nền trắng tinh khôi điểm nhấn cờ hoa Quốc khánh
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Switcher Card for Fireworks */}
      {isNationalDay && (
        <div
          className={`p-4 rounded-2xl border-2 shadow-xs flex items-center justify-between gap-4 ${
            themeSettings.enableFireworks === true
              ? 'bg-gradient-to-br from-indigo-50/80 via-white to-blue-50/50 border-indigo-200/80'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${
                themeSettings.enableFireworks === true
                  ? 'bg-indigo-600 text-white border border-indigo-300/50'
                  : 'bg-slate-100 text-slate-400 border border-slate-200'
              }`}
            >
              <Sparkles
                className={`w-5 h-5 ${
                  themeSettings.enableFireworks === true ? 'text-yellow-300 animate-pulse' : 'text-slate-400'
                }`}
              />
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
            onClick={onToggleFireworks}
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

        {themeSettings.activeThemeId === 'tet' ? (
          <div className="tet-dashboard">
            {themeSettings.showTetBanner !== false ? (
              <TetBanner motionEnabled={false} />
            ) : (
              <p className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 font-bold text-red-800">
                Khai Xuân Đón Lộc · Đã ẩn banner
              </p>
            )}
          </div>
        ) : (
          <div
            className={`p-5 rounded-3xl border-2 transition-all relative overflow-hidden ${
              isChristmas
                ? 'bg-gradient-to-r from-emerald-800 via-teal-800 to-rose-900 border-emerald-300 shadow-lg text-white'
                : isNationalDay
                ? 'bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 border-amber-300 shadow-lg text-white'
                : 'bg-white border-slate-200 shadow-xs text-slate-900'
            }`}
          >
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
                  <p
                    className={`font-black text-sm ${
                      isChristmas ? 'text-emerald-100' : isNationalDay ? 'text-amber-200' : 'text-slate-900'
                    }`}
                  >
                    {isChristmas
                      ? '🎄 Giáng Sinh & Chào Đón 2026 - TutorFlow'
                      : isNationalDay
                      ? '🇻🇳 Chào Mừng Quốc Khánh 2/9 - TutorFlow'
                      : '📘 TutorFlow - Cổng Quản Lý Gia Sư & Lớp Học'}
                  </p>
                  <p
                    className={`text-xs mt-0.5 ${
                      isChristmas ? 'text-emerald-200/90' : isNationalDay ? 'text-amber-100/90' : 'text-slate-500'
                    }`}
                  >
                    {isChristmas
                      ? 'Mùa Lễ Hội 2026: ' +
                        ((themeSettings.christmasSubStyle || 'forest-pine') === 'forest-pine'
                          ? '🌲 Rừng Thông Xanh'
                          : themeSettings.christmasSubStyle === 'festive-red'
                          ? '🎁 Đỏ Rượu & Chuông Vàng'
                          : '❄️ Băng Tuyết Bạc')
                      : isNationalDay
                      ? 'Kiểu hiển thị: ' +
                        (themeSettings.subStyle === 'classic-red'
                          ? '🔴 Cờ Đỏ Sao Vàng Classic'
                          : themeSettings.subStyle === 'crimson-gold'
                          ? '🌟 Đỏ Crimson 3D'
                          : '⚪ Theme Trắng Cờ Hoa')
                      : 'Giao diện gốc tiêu chuẩn TutorFlow'}
                  </p>
                </div>
              </div>

              <span
                className={`px-3 py-1 rounded-xl font-extrabold text-xs border ${
                  isChristmas
                    ? 'bg-emerald-300 text-emerald-950 border-emerald-200'
                    : isNationalDay
                    ? 'bg-amber-300 text-red-950 border-amber-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {isChristmas ? 'Christmas Active' : isNationalDay ? 'National Day' : 'Standard'}
              </span>
            </div>
          </div>
        )}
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
                  <h4 className="font-extrabold text-sm text-slate-900 tracking-tight">Sao Lưu & Xuất Dữ Liệu Excel</h4>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                    .xlsx
                  </span>
                </div>
                <p className="text-xs text-slate-600 font-medium mt-1 leading-relaxed">
                  Xuất toàn bộ thông tin học viên, nhật ký buổi học, doanh thu, công nợ và sổ thu chi ra file Excel đa
                  trang tính để backup và theo dõi ngoại tuyến.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onCloseModal();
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
  );
};
