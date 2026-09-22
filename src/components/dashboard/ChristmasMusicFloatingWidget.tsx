import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Music, Pause, Play, Sliders, Volume2, VolumeX, Disc } from 'lucide-react';
import { christmasMusic } from '../../utils/christmasMusic';
import { ThemeSettings } from '../../types/theme';

interface ChristmasMusicFloatingWidgetProps {
  themeSettings: ThemeSettings;
  setThemeSettings?: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  onOpenSettings?: () => void;
}

export const ChristmasMusicFloatingWidget: React.FC<ChristmasMusicFloatingWidgetProps> = ({
  themeSettings,
  setThemeSettings,
  onOpenSettings
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(christmasMusic.getIsPlaying());
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const unsub = christmasMusic.subscribe((playing) => {
      setIsPlaying(playing);
    });
    return unsub;
  }, []);

  // Format track title for display
  const getTrackName = () => {
    if (themeSettings.christmasMusicTrack === 'custom') {
      return themeSettings.customChristmasMusicName || 'Nhạc tự tải';
    }
    if (themeSettings.christmasMusicTrack === 'we-wish-you') {
      return 'We Wish You A Merry Xmas';
    }
    if (themeSettings.christmasMusicTrack === 'silent-night') {
      return 'Silent Night (Đêm Thánh)';
    }
    return 'Jingle Bells (Hộp Nhạc)';
  };

  const toggleMusic = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPlaying) {
      christmasMusic.stop();
      if (setThemeSettings) {
        setThemeSettings(prev => {
          const next = { ...prev, enableChristmasMusic: false };
          try { localStorage.setItem('tutorflow_theme_settings', JSON.stringify(next)); } catch (err) {}
          return next;
        });
      }
    } else {
      const track = themeSettings.christmasMusicTrack || 'jingle-bells';
      const customUrl = themeSettings.customChristmasMusicData;
      christmasMusic.setVolume(themeSettings.christmasMusicVolume ?? 0.35);
      christmasMusic.play(track, customUrl);
      if (setThemeSettings) {
        setThemeSettings(prev => {
          const next = { ...prev, enableChristmasMusic: true };
          try { localStorage.setItem('tutorflow_theme_settings', JSON.stringify(next)); } catch (err) {}
          return next;
        });
      }
    }
  };

  return (
    <div 
      className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-40 flex items-center select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-center gap-2">
        {/* Sleek Expandable Track Card (Revealed on hover/tap) */}
        <AnimatePresence>
          {isHovered && (
            <motion.div
              initial={{ opacity: 0, x: 12, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 12, scale: 0.95 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="flex items-center gap-2 py-1.5 px-3 rounded-full bg-slate-900/90 hover:bg-slate-900 text-white backdrop-blur-md border border-emerald-500/40 shadow-lg shadow-emerald-950/20 text-xs font-semibold"
            >
              {/* Equalizer animation */}
              <div className="flex items-end gap-0.5 h-3 shrink-0">
                <span className={`w-0.5 rounded-full bg-emerald-400 ${isPlaying ? 'h-full animate-pulse' : 'h-1.5'}`} />
                <span className={`w-0.5 rounded-full bg-amber-300 ${isPlaying ? 'h-2 animate-pulse' : 'h-2'}`} style={{ animationDelay: '0.2s' }} />
                <span className={`w-0.5 rounded-full bg-sky-300 ${isPlaying ? 'h-2.5 animate-pulse' : 'h-1'}`} style={{ animationDelay: '0.4s' }} />
              </div>

              {/* Title */}
              <span className="truncate max-w-[120px] sm:max-w-[150px] text-slate-100 font-bold text-[11px]">
                {getTrackName()}
              </span>

              {/* Quick Settings Icon */}
              {onOpenSettings && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenSettings();
                  }}
                  className="p-1 rounded-full text-slate-300 hover:text-emerald-300 hover:bg-white/10 transition-colors cursor-pointer"
                  title="Cài đặt nhạc & âm lượng"
                >
                  <Sliders className="w-3.5 h-3.5" />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Vinyl Disc (Tin gọn, tinh xảo) */}
        <motion.div
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.93 }}
          onClick={toggleMusic}
          className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-full cursor-pointer flex items-center justify-center transition-shadow shadow-md ${
            isPlaying
              ? 'ring-2 ring-emerald-400/70 shadow-[0_0_16px_rgba(16,185,129,0.45)]'
              : 'ring-1 ring-slate-600/60 opacity-85 hover:opacity-100 shadow-sm'
          }`}
          title={isPlaying ? "Nhạc Giáng Sinh đang phát (Bấm để tạm dừng)" : "Bật phát nhạc Giáng Sinh"}
        >
          {/* Outer Vinyl Grooves (authentic concentric vinyl appearance) */}
          <div 
            className={`absolute inset-0 rounded-full bg-slate-950 border border-slate-700/80 flex items-center justify-center overflow-hidden ${
              isPlaying ? 'animate-spin' : ''
            }`}
            style={{ animationDuration: '5.5s' }}
          >
            {/* Concentric Vinyl Grooves */}
            <div className="absolute inset-1 rounded-full border border-slate-800 pointer-events-none" />
            <div className="absolute inset-2 rounded-full border border-slate-700/50 pointer-events-none" />
            
            {/* Center Record Label */}
            <div className="w-4.5 h-4.5 sm:w-5 sm:h-5 rounded-full bg-gradient-to-tr from-emerald-600 via-teal-500 to-amber-400 p-0.5 flex items-center justify-center shadow-inner border border-amber-200/50">
              <div className="w-1.5 h-1.5 rounded-full bg-slate-950 border border-amber-300/80 shadow-xs" />
            </div>

            {/* Vinyl Sheen Overlay */}
            <div className="absolute inset-0 bg-gradient-to-tr from-white/10 via-transparent to-transparent pointer-events-none" />
          </div>

          {/* Hover Play/Pause Overlay Indicator */}
          <div className={`absolute inset-0 rounded-full flex items-center justify-center transition-all ${
            isHovered 
              ? 'bg-slate-900/60 backdrop-blur-[0.5px] opacity-100' 
              : isPlaying ? 'opacity-0' : 'bg-slate-900/40 opacity-100'
          }`}>
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5 text-white drop-shadow-md" />
            ) : (
              <Play className="w-3.5 h-3.5 text-white ml-0.5 drop-shadow-md" />
            )}
          </div>

          {/* Tiny playing indicator ping */}
          {isPlaying && (
            <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 border border-white" />
            </span>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default ChristmasMusicFloatingWidget;
