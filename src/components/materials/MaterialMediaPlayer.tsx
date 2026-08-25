import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, Pause, Volume2, VolumeX, Volume1, SkipForward, SkipBack, 
  Repeat, Music, Film, Headphones, X, ChevronUp, ChevronDown, 
  List, Maximize2, Minimize2, Plus, Upload, Link2, Trash2, Search,
  ExternalLink, Sparkles, Subtitles, Languages, Type, FileText, Check
} from 'lucide-react';
import { MaterialMediaItem, MediaSubtitleCue } from '../../types';
import { getActiveCue, formatMediaTime } from './subtitleHelper';
import { VideoSubtitleModal } from './VideoSubtitleModal';
import { toast } from 'sonner';

interface MaterialMediaPlayerProps {
  mediaFiles: MaterialMediaItem[];
  onAddMedia?: (newMedia: MaterialMediaItem) => void;
  onUpdateMedia?: (updatedMedia: MaterialMediaItem) => void;
  onRemoveMedia?: (id: string) => void;
  isPresenterMode?: boolean;
  isOpen: boolean;
  onClose: () => void;
}

export const MaterialMediaPlayer: React.FC<MaterialMediaPlayerProps> = ({
  mediaFiles = [],
  onAddMedia,
  onUpdateMedia,
  onRemoveMedia,
  isPresenterMode = false,
  isOpen,
  onClose
}) => {
  // Currently active media item
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(
    mediaFiles[0]?.id || null
  );

  // Playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isLooping, setIsLooping] = useState<boolean>(false);

  // Filter tabs: 'all' | 'audio' | 'video'
  const [filterType, setFilterType] = useState<'all' | 'audio' | 'video'>('all');

  // Subtitles state
  const [isCaptionsEnabled, setIsCaptionsEnabled] = useState<boolean>(true);
  const [showTranslation, setShowTranslation] = useState<boolean>(true);
  const [subtitleFontSize, setSubtitleFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [showTranscriptDrawer, setShowTranscriptDrawer] = useState<boolean>(false);
  const [transcriptSearch, setTranscriptSearch] = useState<string>('');

  // Subtitle Modal
  const [editingSubtitleMedia, setEditingSubtitleMedia] = useState<MaterialMediaItem | null>(null);

  // UI Drawer / List view state
  const [isPlaylistExpanded, setIsPlaylistExpanded] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Quick Upload / Add Link in Viewer
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newUrl, setNewUrl] = useState<string>('');
  const [newType, setNewType] = useState<'audio' | 'video'>('audio');

  // Refs
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const activeCueRef = useRef<HTMLDivElement | null>(null);

  // Find active media
  const currentMedia = mediaFiles.find(m => m.id === selectedMediaId) || mediaFiles[0] || null;

  // Keep media ID valid
  useEffect(() => {
    if (!selectedMediaId && mediaFiles.length > 0) {
      setSelectedMediaId(mediaFiles[0].id);
    }
  }, [mediaFiles, selectedMediaId]);

  // Current active subtitle cue
  const activeCue: MediaSubtitleCue | null = (isCaptionsEnabled && currentMedia?.subtitleCues && currentMedia.subtitleCues.length > 0)
    ? getActiveCue(currentMedia.subtitleCues, currentTime)
    : null;

  // Auto-scroll transcript drawer to active cue
  useEffect(() => {
    if (activeCueRef.current && showTranscriptDrawer) {
      activeCueRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeCue?.id, showTranscriptDrawer]);

  // Handle Play/Pause
  const togglePlay = () => {
    if (!currentMedia) return;

    if (currentMedia.type === 'video') {
      if (videoRef.current) {
        if (isPlaying) {
          videoRef.current.pause();
        } else {
          videoRef.current.play().catch(e => console.warn(e));
        }
      }
    } else {
      if (audioRef.current) {
        if (isPlaying) {
          audioRef.current.pause();
        } else {
          audioRef.current.play().catch(e => console.warn(e));
        }
      }
    }
  };

  // Skip forward / backward
  const handleSkipTime = (seconds: number) => {
    const el = currentMedia?.type === 'video' ? videoRef.current : audioRef.current;
    if (el) {
      el.currentTime = Math.max(0, Math.min(el.duration || 0, el.currentTime + seconds));
    }
  };

  // Jump video to specific time (e.g. from transcript)
  const handleJumpToTime = (timeInSecs: number) => {
    const el = currentMedia?.type === 'video' ? videoRef.current : audioRef.current;
    if (el) {
      el.currentTime = timeInSecs;
      setCurrentTime(timeInSecs);
      if (!isPlaying) {
        el.play().catch(e => console.warn(e));
        setIsPlaying(true);
      }
    }
  };

  // Next / Prev track
  const handleNextTrack = () => {
    const currentIndex = mediaFiles.findIndex(m => m.id === selectedMediaId);
    if (currentIndex >= 0 && currentIndex < mediaFiles.length - 1) {
      const nextMedia = mediaFiles[currentIndex + 1];
      setSelectedMediaId(nextMedia.id);
      setIsPlaying(true);
    }
  };

  const handlePrevTrack = () => {
    const currentIndex = mediaFiles.findIndex(m => m.id === selectedMediaId);
    if (currentIndex > 0) {
      const prevMedia = mediaFiles[currentIndex - 1];
      setSelectedMediaId(prevMedia.id);
      setIsPlaying(true);
    }
  };

  // Seek bar click
  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current || !duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const newTime = pos * duration;
    
    const el = currentMedia?.type === 'video' ? videoRef.current : audioRef.current;
    if (el) {
      el.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  // Rate change
  const handleCyclePlaybackRate = () => {
    const rates = [0.75, 1, 1.25, 1.5, 2];
    const nextIdx = (rates.indexOf(playbackRate) + 1) % rates.length;
    const newRate = rates[nextIdx];
    setPlaybackRate(newRate);
    if (audioRef.current) audioRef.current.playbackRate = newRate;
    if (videoRef.current) videoRef.current.playbackRate = newRate;
  };

  // Volume change
  const toggleMute = () => {
    setIsMuted(!isMuted);
    if (audioRef.current) audioRef.current.muted = !isMuted;
    if (videoRef.current) videoRef.current.muted = !isMuted;
  };

  // Handle Quick Upload file
  const handleQuickUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onAddMedia) return;

    const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|mov|mkv)$/i.test(file.name);
    const type: 'audio' | 'video' = isVideo ? 'video' : 'audio';
    const title = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const newItem: MaterialMediaItem = {
        id: `media-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        title,
        type,
        fileData: dataUrl,
        blob: file,
        fileName: file.name,
        fileSize: file.size,
        createdAt: new Date().toISOString()
      };
      onAddMedia(newItem);
      setSelectedMediaId(newItem.id);
      setIsPlaying(true);
      toast.success(`Đã thêm ${type === 'video' ? 'video' : 'audio'}!`);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Handle Quick Add Link
  const handleQuickAddLink = () => {
    if (!newUrl.trim() || !onAddMedia) return;
    const title = newTitle.trim() || `Tệp ${newType === 'video' ? 'Video' : 'Audio'} đính kèm`;
    const newItem: MaterialMediaItem = {
      id: `media-url-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title,
      type: newType,
      url: newUrl.trim(),
      fileName: title,
      createdAt: new Date().toISOString()
    };
    onAddMedia(newItem);
    setSelectedMediaId(newItem.id);
    setNewUrl('');
    setNewTitle('');
    setShowAddForm(false);
    toast.success('Đã thêm link bài nghe/video!');
  };

  // Save updated media with subtitles
  const handleSaveSubtitlesFromModal = (updatedMedia: MaterialMediaItem) => {
    if (onUpdateMedia) {
      onUpdateMedia(updatedMedia);
    }
  };

  // Filtered media list by category and search query
  const audioCount = mediaFiles.filter(m => m.type === 'audio').length;
  const videoCount = mediaFiles.filter(m => m.type === 'video').length;

  const filteredList = mediaFiles.filter(m => {
    if (filterType !== 'all' && m.type !== filterType) return false;
    if (searchQuery.trim()) {
      return m.title.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  const currentMediaSource = currentMedia?.url || currentMedia?.fileData || '';

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-14 right-4 z-50 flex flex-col items-end pointer-events-none select-none">
      {/* Hidden Audio Element */}
      {currentMedia?.type === 'audio' && currentMediaSource && (
        <audio
          ref={audioRef}
          src={currentMediaSource}
          autoPlay={isPlaying}
          loop={isLooping}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onEnded={() => {
            if (!isLooping) {
              handleNextTrack();
            }
          }}
        />
      )}

      {/* Floating Video Window with Live Subtitles Overlay & Transcript */}
      {currentMedia?.type === 'video' && currentMediaSource && (
        <motion.div
          drag
          dragMomentum={false}
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          className="pointer-events-auto mb-3 bg-slate-950/95 backdrop-blur-xl rounded-3xl border border-slate-700/80 shadow-2xl overflow-hidden w-80 sm:w-[420px] transition-all flex flex-col"
        >
          {/* Top Video Header */}
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-900/90 border-b border-slate-800 text-white text-xs cursor-move">
            <div className="flex items-center gap-2 truncate flex-1 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
                <Film className="w-3.5 h-3.5" />
              </div>
              <span className="font-bold truncate text-slate-100">{currentMedia.title}</span>
            </div>

            {/* Video Subtitles & Transcript Control Suite */}
            <div className="flex items-center gap-1 shrink-0 ml-2">
              {/* CC Toggle Button */}
              <button
                onClick={() => setIsCaptionsEnabled(!isCaptionsEnabled)}
                className={`px-2 py-0.8 rounded-lg text-[10px] font-black tracking-wider transition-all cursor-pointer flex items-center gap-1 ${
                  isCaptionsEnabled
                    ? 'bg-sky-500 text-white shadow-xs'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
                title={isCaptionsEnabled ? 'Tắt phụ đề (CC)' : 'Bật phụ đề (CC)'}
              >
                <Subtitles className="w-3 h-3" />
                <span>CC</span>
              </button>

              {/* Translation Toggle (Song ngữ EN/VI) */}
              {isCaptionsEnabled && (
                <button
                  onClick={() => setShowTranslation(!showTranslation)}
                  className={`p-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                    showTranslation
                      ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title={showTranslation ? 'Tắt dịch tiếng Việt' : 'Bật dịch tiếng Việt (Song ngữ)'}
                >
                  <Languages className="w-3 h-3" />
                </button>
              )}

              {/* Subtitle Font Size Cycle */}
              {isCaptionsEnabled && (
                <button
                  onClick={() => {
                    const sizes: ('sm' | 'md' | 'lg')[] = ['sm', 'md', 'lg'];
                    const next = sizes[(sizes.indexOf(subtitleFontSize) + 1) % sizes.length];
                    setSubtitleFontSize(next);
                  }}
                  className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                  title={`Cỡ chữ phụ đề: ${subtitleFontSize.toUpperCase()}`}
                >
                  <Type className="w-3 h-3" />
                </button>
              )}

              {/* Interactive Transcript Drawer Toggle */}
              <button
                onClick={() => setShowTranscriptDrawer(!showTranscriptDrawer)}
                className={`p-1 rounded-lg transition-all cursor-pointer ${
                  showTranscriptDrawer
                    ? 'bg-purple-600 text-white'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
                title="Mở kịch bản / lời thoại bài nghe"
              >
                <FileText className="w-3 h-3" />
              </button>

              {/* Edit Subtitles / Add Subtitles */}
              <button
                onClick={() => setEditingSubtitleMedia(currentMedia)}
                className="p-1 text-slate-400 hover:text-sky-300 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="Tải lên / Chỉnh sửa phụ đề"
              >
                <Sparkles className="w-3 h-3 text-amber-400" />
              </button>
            </div>
          </div>

          {/* Video Container with Dynamic Subtitle Overlay */}
          <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden group">
            <video
              ref={videoRef}
              src={currentMediaSource}
              autoPlay={isPlaying}
              loop={isLooping}
              controls
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
              className="w-full h-full object-contain"
            />

            {/* LIVE SUBTITLES CAPTIONS OVERLAY */}
            {isCaptionsEnabled && activeCue && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="absolute bottom-12 left-4 right-4 pointer-events-none flex flex-col items-center justify-center text-center z-20 transition-all"
              >
                <div className="bg-black/85 backdrop-blur-md px-3.5 py-1.5 rounded-2xl border border-white/15 shadow-2xl max-w-[95%] space-y-0.5">
                  {/* English Subtitle */}
                  <p className={`font-black text-white leading-tight drop-shadow-md ${
                    subtitleFontSize === 'sm' ? 'text-xs' : subtitleFontSize === 'lg' ? 'text-base' : 'text-sm'
                  }`}>
                    {activeCue.text}
                  </p>

                  {/* Vietnamese Translation */}
                  {showTranslation && activeCue.translation && (
                    <p className={`font-semibold text-amber-300 leading-snug drop-shadow-sm ${
                      subtitleFontSize === 'sm' ? 'text-[10px]' : subtitleFontSize === 'lg' ? 'text-xs' : 'text-[11px]'
                    }`}>
                      {activeCue.translation}
                    </p>
                  )}
                </div>
              </motion.div>
            )}

            {/* Empty subtitle hint when none present */}
            {isCaptionsEnabled && (!currentMedia.subtitleCues || currentMedia.subtitleCues.length === 0) && (
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <button
                  onClick={() => setEditingSubtitleMedia(currentMedia)}
                  className="px-2.5 py-1 rounded-xl bg-slate-900/90 text-amber-300 border border-amber-400/40 text-[10px] font-bold flex items-center gap-1 shadow-lg hover:bg-slate-900 cursor-pointer"
                >
                  <Subtitles className="w-3 h-3" />
                  <span>+ Thêm Phụ Đề Cho Video Này</span>
                </button>
              </div>
            )}
          </div>

          {/* INTERACTIVE TRANSCRIPT DRAWER */}
          <AnimatePresence>
            {showTranscriptDrawer && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="border-t border-slate-800 bg-slate-900/95 text-slate-200 text-xs overflow-hidden flex flex-col max-h-56"
              >
                <div className="flex items-center justify-between p-2.5 border-b border-slate-800 bg-slate-950/60">
                  <div className="flex items-center gap-1.5 font-bold text-slate-300">
                    <FileText className="w-3.5 h-3.5 text-purple-400" />
                    <span>Kịch Bản Lời Thoại ({currentMedia.subtitleCues?.length || 0} câu)</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Tìm lời thoại..."
                      value={transcriptSearch}
                      onChange={(e) => setTranscriptSearch(e.target.value)}
                      className="bg-slate-800 text-white placeholder:text-slate-500 px-2 py-0.5 rounded-lg text-[10px] outline-none border border-slate-700 w-28 focus:w-36 transition-all"
                    />
                    <button
                      onClick={() => setEditingSubtitleMedia(currentMedia)}
                      className="text-[10px] text-sky-400 hover:underline font-bold cursor-pointer"
                    >
                      Sửa
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-1.5 divide-y divide-slate-800/50">
                  {(!currentMedia.subtitleCues || currentMedia.subtitleCues.length === 0) ? (
                    <div className="p-4 text-center text-slate-500 space-y-1.5">
                      <p className="text-[11px]">Video này chưa có phụ đề/kịch bản.</p>
                      <button
                        onClick={() => setEditingSubtitleMedia(currentMedia)}
                        className="px-3 py-1 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-[10px] cursor-pointer"
                      >
                        + Tải file .vtt / Dán kịch bản
                      </button>
                    </div>
                  ) : (
                    currentMedia.subtitleCues
                      .filter(c => {
                        if (!transcriptSearch.trim()) return true;
                        const q = transcriptSearch.toLowerCase();
                        return c.text.toLowerCase().includes(q) || (c.translation && c.translation.toLowerCase().includes(q));
                      })
                      .map((cue) => {
                        const isActive = currentTime >= cue.start && currentTime <= cue.end;

                        return (
                          <div
                            key={cue.id}
                            ref={isActive ? activeCueRef : undefined}
                            onClick={() => handleJumpToTime(cue.start)}
                            className={`p-2 rounded-xl transition-all cursor-pointer group flex items-start gap-2 ${
                              isActive
                                ? 'bg-sky-500/20 text-white border border-sky-400/40 shadow-sm font-semibold'
                                : 'hover:bg-slate-800/60 text-slate-300'
                            }`}
                          >
                            <span className="font-mono text-[10px] text-sky-400 bg-slate-800 px-1 py-0.5 rounded shrink-0">
                              {formatMediaTime(cue.start)}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] leading-snug">{cue.text}</p>
                              {showTranslation && cue.translation && (
                                <p className="text-[10px] text-amber-300/90 mt-0.5 leading-tight">{cue.translation}</p>
                              )}
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* EXPANDED PLAYLIST DRAWER WITH DEDICATED AUDIO & VIDEO TABS */}
      <AnimatePresence>
        {isPlaylistExpanded && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.96 }}
            className="pointer-events-auto mb-3 w-80 sm:w-[420px] bg-white/95 backdrop-blur-xl rounded-3xl border border-slate-200/90 shadow-2xl overflow-hidden flex flex-col max-h-[460px] text-slate-800"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-3.5 border-b border-slate-100 bg-slate-50/80">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shadow-xs">
                  <Headphones className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900">Thư Viện Audio & Video</h4>
                  <p className="text-[10px] text-slate-500">{mediaFiles.length} tệp phương tiện</p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="px-2.5 py-1 rounded-xl bg-purple-50 text-purple-600 hover:bg-purple-100 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  title="Thêm file hoặc link"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="text-[10px]">Thêm tệp</span>
                </button>
                <button
                  onClick={() => setIsPlaylistExpanded(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* DEDICATED CATEGORY TABS: TẤT CẢ / AUDIO / VIDEO */}
            <div className="flex items-center justify-between px-3 py-2 bg-slate-100/70 border-b border-slate-200/60 text-xs">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setFilterType('all')}
                  className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer text-xs ${
                    filterType === 'all'
                      ? 'bg-white text-purple-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tất cả ({mediaFiles.length})
                </button>
                <button
                  onClick={() => setFilterType('audio')}
                  className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1 text-xs ${
                    filterType === 'audio'
                      ? 'bg-white text-purple-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Music className="w-3.5 h-3.5 text-purple-600" />
                  <span>Audio ({audioCount})</span>
                </button>
                <button
                  onClick={() => setFilterType('video')}
                  className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1 text-xs ${
                    filterType === 'video'
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Film className="w-3.5 h-3.5 text-sky-600" />
                  <span>Video ({videoCount})</span>
                </button>
              </div>
            </div>

            {/* Quick Add Form */}
            {showAddForm && (
              <div className="p-3 bg-purple-50/80 border-b border-purple-100 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-purple-900">Thêm nhanh file nghe / video:</span>
                  <label className="text-[11px] font-black text-purple-700 hover:underline cursor-pointer flex items-center gap-1">
                    <Upload className="w-3 h-3" />
                    <span>Tải tệp từ máy</span>
                    <input
                      type="file"
                      accept="audio/*,video/*"
                      onChange={handleQuickUploadFile}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="space-y-1.5">
                  <input
                    type="text"
                    placeholder="Dán link audio / video (https://...)..."
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    className="w-full bg-white border border-purple-200 rounded-xl px-2.5 py-1.5 text-xs outline-none focus:border-purple-500 shadow-xs"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      placeholder="Tên bài (VD: Unit 1 Track 2)..."
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="w-full bg-white border border-purple-200 rounded-xl px-2.5 py-1.5 text-xs outline-none focus:border-purple-500 shadow-xs"
                    />
                    <select
                      value={newType}
                      onChange={(e) => setNewType(e.target.value as 'audio' | 'video')}
                      className="w-full bg-white border border-purple-200 rounded-xl px-2 py-1.5 text-xs outline-none font-bold text-slate-700 shadow-xs"
                    >
                      <option value="audio">🎵 Audio MP3</option>
                      <option value="video">🎬 Video Clip</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-end pt-1">
                    <button
                      onClick={handleQuickAddLink}
                      disabled={!newUrl.trim()}
                      className="px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer shadow-xs"
                    >
                      Lưu link
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Search Bar */}
            <div className="p-2.5 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={`Tìm trong ${filterType === 'all' ? 'tất cả tệp' : filterType === 'audio' ? 'danh mục Audio' : 'danh mục Video'}...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-purple-400"
                />
              </div>
            </div>

            {/* Track List */}
            <div className="overflow-y-auto flex-1 p-2 space-y-1 divide-y divide-slate-50">
              {filteredList.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 space-y-1">
                  <p>Không tìm thấy tệp phương tiện phù hợp.</p>
                  {filterType !== 'all' && (
                    <button
                      onClick={() => setFilterType('all')}
                      className="text-purple-600 font-bold hover:underline"
                    >
                      Xem tất cả tệp
                    </button>
                  )}
                </div>
              ) : (
                filteredList.map((media, idx) => {
                  const isSelected = media.id === selectedMediaId;
                  const isItemPlaying = isSelected && isPlaying;
                  const isAudio = media.type === 'audio';
                  const hasSubtitles = Boolean(media.subtitleCues && media.subtitleCues.length > 0);

                  return (
                    <div
                      key={media.id}
                      onClick={() => {
                        setSelectedMediaId(media.id);
                        setIsPlaying(true);
                      }}
                      className={`flex items-center justify-between p-2 rounded-2xl transition-all cursor-pointer group ${
                        isSelected 
                          ? isAudio 
                            ? 'bg-purple-50/90 text-purple-900 font-bold border border-purple-200 shadow-xs'
                            : 'bg-sky-50/90 text-sky-900 font-bold border border-sky-200 shadow-xs'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className="w-4 text-[10px] font-mono text-slate-400 text-center shrink-0">
                          #{idx + 1}
                        </span>

                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform ${
                          isSelected 
                            ? isAudio ? 'bg-purple-600 text-white scale-105' : 'bg-sky-600 text-white scale-105'
                            : isAudio
                              ? 'bg-purple-50 text-purple-600 group-hover:bg-purple-100'
                              : 'bg-sky-50 text-sky-600 group-hover:bg-sky-100'
                        }`}>
                          {isItemPlaying ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : isAudio ? (
                            <Play className="w-3.5 h-3.5 ml-0.5" />
                          ) : (
                            <Film className="w-3.5 h-3.5" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs truncate">{media.title}</p>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-normal mt-0.5">
                            <span className={`uppercase font-bold text-[9px] px-1 py-0.2 rounded ${
                              isAudio ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'
                            }`}>
                              {isAudio ? 'Audio' : 'Video'}
                            </span>

                            {!isAudio && (
                              <span className={`text-[9px] px-1 rounded font-bold ${
                                hasSubtitles 
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' 
                                  : 'bg-slate-100 text-slate-400'
                              }`}>
                                {hasSubtitles ? `CC (${media.subtitleCues?.length})` : 'Chưa có CC'}
                              </span>
                            )}

                            {media.fileSize && (
                              <span>{(media.fileSize / (1024 * 1024)).toFixed(1)} MB</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right actions: Subtitle button (for video) & Remove */}
                      <div className="flex items-center gap-1 shrink-0">
                        {!isAudio && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingSubtitleMedia(media);
                            }}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            title="Quản lý phụ đề cho video này"
                          >
                            <Subtitles className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {onRemoveMedia && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveMedia(media.id);
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-all cursor-pointer"
                            title="Xóa tệp này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAIN FLOATING PLAYER CONTROL BAR */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`pointer-events-auto w-80 sm:w-[420px] rounded-3xl backdrop-blur-xl border shadow-2xl p-3 flex flex-col gap-2 transition-all ${
          isPresenterMode 
            ? 'bg-slate-900/95 border-slate-700 text-white' 
            : 'bg-white/95 border-slate-200/90 text-slate-900'
        }`}
      >
        {/* Track Title & Category Indicator */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isPlaying 
                ? currentMedia?.type === 'video'
                  ? 'bg-gradient-to-tr from-sky-600 to-blue-600 text-white animate-pulse shadow-md shadow-sky-500/20'
                  : 'bg-gradient-to-tr from-purple-600 to-indigo-600 text-white animate-pulse shadow-md shadow-purple-500/20'
                : isPresenterMode 
                  ? 'bg-slate-800 text-slate-300' 
                  : currentMedia?.type === 'video' ? 'bg-sky-100 text-sky-700' : 'bg-purple-100 text-purple-700'
            }`}>
              {currentMedia?.type === 'video' ? <Film className="w-4 h-4" /> : <Music className="w-4 h-4" />}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-black truncate">
                  {currentMedia ? currentMedia.title : 'Chưa có file audio/video'}
                </p>
              </div>
              <div className="flex items-center gap-2 text-[10px]">
                <span className={`font-bold uppercase text-[9px] px-1 rounded ${
                  currentMedia?.type === 'video' ? 'bg-sky-100 text-sky-700' : 'bg-purple-100 text-purple-700'
                }`}>
                  {currentMedia?.type === 'video' ? 'Video' : 'Audio'}
                </span>
                {isPlaying ? (
                  <span className="flex items-center gap-1 text-emerald-500 font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                    Đang phát
                  </span>
                ) : (
                  <span className="text-slate-400">Sẵn sàng</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {/* Toggle Playlist Button */}
            <button
              onClick={() => setIsPlaylistExpanded(!isPlaylistExpanded)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                isPlaylistExpanded 
                  ? 'bg-purple-600 text-white shadow-xs' 
                  : isPresenterMode 
                    ? 'text-slate-300 hover:bg-slate-800' 
                    : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="Danh sách bài nghe & video"
            >
              <List className="w-3.5 h-3.5" />
              <span className="text-[11px] font-black">{mediaFiles.length}</span>
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                isPresenterMode 
                  ? 'text-slate-400 hover:text-white hover:bg-slate-800' 
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
              }`}
              title="Thu nhỏ thanh phát"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Progress Bar & Scrubbing */}
        <div className="space-y-1">
          <div
            ref={progressBarRef}
            onClick={handleSeek}
            className={`h-2 rounded-full cursor-pointer relative overflow-hidden transition-all group ${
              isPresenterMode ? 'bg-slate-800' : 'bg-slate-100'
            }`}
          >
            <div
              className={`h-full rounded-full transition-all duration-100 ${
                currentMedia?.type === 'video'
                  ? 'bg-gradient-to-r from-sky-500 to-blue-600'
                  : 'bg-gradient-to-r from-purple-500 to-indigo-600'
              }`}
              style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-0.5">
            <span>{formatMediaTime(currentTime)}</span>
            <span>{formatMediaTime(duration)}</span>
          </div>
        </div>

        {/* Playback Controls Suite */}
        <div className="flex items-center justify-between gap-1 pt-0.5">
          {/* Rate & Loop */}
          <div className="flex items-center gap-1">
            <button
              onClick={handleCyclePlaybackRate}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer ${
                playbackRate !== 1
                  ? 'bg-purple-600 text-white'
                  : isPresenterMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100'
              }`}
              title="Tốc độ phát âm thanh / video"
            >
              {playbackRate}x
            </button>

            <button
              onClick={() => setIsLooping(!isLooping)}
              className={`p-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                isLooping
                  ? 'bg-purple-600 text-white shadow-xs'
                  : isPresenterMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:bg-slate-100'
              }`}
              title={isLooping ? 'Đang lặp lại bài' : 'Lặp lại bài'}
            >
              <Repeat className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Core Controls: Prev / Play / Next */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleSkipTime(-5)}
              className={`p-1.5 rounded-xl text-xs transition-colors cursor-pointer ${
                isPresenterMode ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="Lùi 5 giây"
            >
              <span className="text-[10px] font-mono font-bold">-5s</span>
            </button>

            <button
              onClick={handlePrevTrack}
              className={`p-1.5 rounded-xl text-xs transition-colors cursor-pointer ${
                isPresenterMode ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="Bài trước"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              onClick={togglePlay}
              className={`w-9 h-9 rounded-2xl flex items-center justify-center shadow-md transition-transform active:scale-95 cursor-pointer text-white ${
                currentMedia?.type === 'video'
                  ? 'bg-gradient-to-r from-sky-600 to-blue-600 shadow-sky-500/25 hover:from-sky-500 hover:to-blue-500'
                  : 'bg-gradient-to-r from-purple-600 to-indigo-600 shadow-purple-500/25 hover:from-purple-500 hover:to-indigo-500'
              }`}
              title={isPlaying ? 'Tạm dừng (Space)' : 'Phát (Space)'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            <button
              onClick={handleNextTrack}
              className={`p-1.5 rounded-xl text-xs transition-colors cursor-pointer ${
                isPresenterMode ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="Bài kế tiếp"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              onClick={() => handleSkipTime(5)}
              className={`p-1.5 rounded-xl text-xs transition-colors cursor-pointer ${
                isPresenterMode ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="Tiến 5 giây"
            >
              <span className="text-[10px] font-mono font-bold">+5s</span>
            </button>
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-1">
            <button
              onClick={toggleMute}
              className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                isMuted
                  ? 'text-rose-500'
                  : isPresenterMode ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-700'
              }`}
              title={isMuted ? 'Bật âm' : 'Tắt tiếng'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </motion.div>

      {/* SUBTITLE MANAGEMENT MODAL */}
      {editingSubtitleMedia && (
        <div className="pointer-events-auto">
          <VideoSubtitleModal
            mediaItem={editingSubtitleMedia}
            isOpen={Boolean(editingSubtitleMedia)}
            onClose={() => setEditingSubtitleMedia(null)}
            onSave={handleSaveSubtitlesFromModal}
          />
        </div>
      )}
    </div>
  );
};
