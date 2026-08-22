import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Subtitles, Upload, FileText, Plus, Trash2, Check, X, 
  Sparkles, Download, Clock, Languages, HelpCircle, Play, Eye,
  Loader2, Wand2, RefreshCw, AlertCircle
} from 'lucide-react';
import { MaterialMediaItem, MediaSubtitleCue } from '../../types';
import { parseSubtitleText, exportToVTT, formatMediaTime } from './subtitleHelper';
import { toast } from 'sonner';

interface VideoSubtitleModalProps {
  mediaItem: MaterialMediaItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedItem: MaterialMediaItem) => void;
}

export const VideoSubtitleModal: React.FC<VideoSubtitleModalProps> = ({
  mediaItem,
  isOpen,
  onClose,
  onSave
}) => {
  const [tab, setTab] = useState<'ai' | 'editor' | 'paste' | 'upload'>('editor');
  const [rawText, setRawText] = useState<string>('');
  const [cues, setCues] = useState<MediaSubtitleCue[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [previewFilter, setPreviewFilter] = useState<string>('');
  
  // AI generation states
  const [isGeneratingAI, setIsGeneratingAI] = useState<boolean>(false);
  const [aiTopicHint, setAiTopicHint] = useState<string>('');

  // Handle Escape key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isGeneratingAI) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, isGeneratingAI]);

  useEffect(() => {
    if (mediaItem) {
      if (mediaItem.subtitleCues && mediaItem.subtitleCues.length > 0) {
        setCues(mediaItem.subtitleCues);
        setRawText(mediaItem.subtitleRawText || exportToVTT(mediaItem.subtitleCues));
        setFileName(mediaItem.subtitleFileName || `${mediaItem.title}.vtt`);
        setTab('editor');
      } else if (mediaItem.subtitleRawText) {
        setRawText(mediaItem.subtitleRawText);
        const parsed = parseSubtitleText(mediaItem.subtitleRawText);
        setCues(parsed);
        setFileName(mediaItem.subtitleFileName || `${mediaItem.title}.vtt`);
        setTab('editor');
      } else {
        // Default empty state -> show AI tab first for instant 1-click generation!
        setCues([]);
        setRawText('');
        setFileName('');
        setTab('ai');
      }
    }
  }, [mediaItem, isOpen]);

  if (!isOpen || !mediaItem) return null;

  // AI Auto Subtitle Generation
  const handleGenerateAISubtitles = async (autoSave: boolean = false) => {
    setIsGeneratingAI(true);
    try {
      toast.info('Đang phân tích bài giảng và tự động tạo phụ đề song ngữ bằng AI...');
      
      const response = await fetch('/api/generate-subtitles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: mediaItem.title,
          context: aiTopicHint || undefined,
          rawScript: rawText || undefined,
          duration: 60
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Không thể tạo phụ đề bằng AI.');
      }

      const data = await response.json();
      const generatedCues: MediaSubtitleCue[] = (data.cues || []).map((c: any, idx: number) => ({
        id: c.id || `cue-${Date.now()}-${idx}`,
        start: typeof c.start === 'number' ? c.start : parseFloat(c.start) || idx * 4,
        end: typeof c.end === 'number' ? c.end : parseFloat(c.end) || (idx + 1) * 4,
        text: String(c.text || ''),
        translation: c.translation ? String(c.translation) : ''
      }));

      if (generatedCues.length === 0) {
        throw new Error('AI không phản hồi đủ câu phụ đề. Vui lòng thử lại.');
      }

      setCues(generatedCues);
      const generatedVtt = exportToVTT(generatedCues);
      setRawText(generatedVtt);
      setFileName(`${mediaItem.title}-subtitles.vtt`);
      setTab('editor');

      if (autoSave) {
        const updatedMedia: MaterialMediaItem = {
          ...mediaItem,
          subtitleFileName: `${mediaItem.title}-subtitles.vtt`,
          subtitleRawText: generatedVtt,
          subtitleCues: generatedCues
        };
        onSave(updatedMedia);
        toast.success(`Đã tạo và tự động lưu ${generatedCues.length} câu phụ đề cho video "${mediaItem.title}"!`);
      } else {
        toast.success(`Đã tạo thành công ${generatedCues.length} câu phụ đề song ngữ! Nhấn "Lưu & Áp Dụng" để hoàn tất.`);
      }
    } catch (err: any) {
      console.error('AI subtitle error:', err);
      toast.error(err.message || 'Lỗi khi tạo phụ đề tự động bằng AI.');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  // Handle uploading .srt, .vtt, .txt
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = reader.result as string;
      setRawText(content);
      const parsed = parseSubtitleText(content);
      setCues(parsed);
      setFileName(file.name);
      setTab('editor');
      toast.success(`Đã nhận diện ${parsed.length} câu phụ đề từ tệp ${file.name}!`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Handle parse from pasted text
  const handleParsePastedText = () => {
    if (!rawText.trim()) {
      toast.error('Vui lòng nhập nội dung phụ đề trước!');
      return;
    }
    const parsed = parseSubtitleText(rawText);
    if (parsed.length === 0) {
      toast.error('Không nhận diện được mốc thời gian. Hãy xem hướng dẫn định dạng mẫu hoặc dùng AI!');
      return;
    }
    setCues(parsed);
    setTab('editor');
    toast.success(`Đã chuyển đổi thành công ${parsed.length} câu phụ đề!`);
  };

  // Insert sample template
  const handleInsertSample = () => {
    const sample = `WEBVTT

1
00:00:01.000 --> 00:00:04.500
Hello and welcome to today's English lesson!
|| Xin chào và chào mừng các em đến với bài học hôm nay!

2
00:00:05.000 --> 00:00:09.200
Today we are going to learn about Unit 1 topic and vocabulary.
|| Hôm nay chúng ta sẽ cùng học về chủ đề và từ vựng của Bài 1.

3
00:00:10.000 --> 00:00:14.000
Please open your textbook and listen carefully.
|| Hãy mở sách giáo trình và lắng nghe thật cẩn thận nhé.`;
    setRawText(sample);
    const parsed = parseSubtitleText(sample);
    setCues(parsed);
    toast.info('Đã nạp mẫu phụ đề song ngữ tiếng Anh - tiếng Việt!');
  };

  // Add new cue line
  const handleAddCue = () => {
    const lastCue = cues[cues.length - 1];
    const newStart = lastCue ? lastCue.end + 0.5 : 0;
    const newEnd = newStart + 4;
    const newCue: MediaSubtitleCue = {
      id: `cue-${Date.now()}`,
      start: newStart,
      end: newEnd,
      text: 'New English caption sentence...',
      translation: ''
    };
    setCues([...cues, newCue]);
  };

  // Update a single cue
  const handleUpdateCue = (id: string, updates: Partial<MediaSubtitleCue>) => {
    setCues(cues.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  // Remove a single cue
  const handleRemoveCue = (id: string) => {
    setCues(cues.filter(c => c.id !== id));
  };

  // Save all subtitles to media item
  const handleSaveSubtitles = () => {
    const updatedRawText = rawText || exportToVTT(cues);
    const updatedMedia: MaterialMediaItem = {
      ...mediaItem,
      subtitleFileName: fileName || `${mediaItem.title}-subtitles.vtt`,
      subtitleRawText: updatedRawText,
      subtitleCues: cues
    };
    onSave(updatedMedia);
    toast.success(`Đã lưu ${cues.length} câu phụ đề cho video "${mediaItem.title}"!`);
    onClose();
  };

  // Clear all subtitles
  const handleClearSubtitles = () => {
    if (confirm('Bạn có chắc muốn xóa toàn bộ phụ đề của video này?')) {
      const updatedMedia: MaterialMediaItem = {
        ...mediaItem,
        subtitleFileName: undefined,
        subtitleRawText: undefined,
        subtitleCues: []
      };
      onSave(updatedMedia);
      setCues([]);
      setRawText('');
      toast.success('Đã xóa phụ đề.');
      onClose();
    }
  };

  // Download VTT file
  const handleDownloadVTT = () => {
    if (cues.length === 0) return;
    const content = exportToVTT(cues);
    const blob = new Blob([content], { type: 'text/vtt;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mediaItem.title || 'video'}-subtitles.vtt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Đã tải tệp .vtt về máy.');
  };

  const filteredCues = cues.filter(c => {
    if (!previewFilter.trim()) return true;
    const q = previewFilter.toLowerCase();
    return c.text.toLowerCase().includes(q) || (c.translation && c.translation.toLowerCase().includes(q));
  });

  return (
    <div 
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fadeIn pointer-events-auto select-text"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isGeneratingAI) {
          onClose();
        }
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl border border-slate-200/90 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden text-slate-800 pointer-events-auto"
      >
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shadow-xs">
              <Subtitles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900">Quản Lý Phụ Đề Video (Captions)</h3>
                <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-200/60">
                  {cues.length} câu phụ đề
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate max-w-md">
                Video: <strong className="text-slate-700">{mediaItem.title}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleGenerateAISubtitles(true)}
              disabled={isGeneratingAI}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer transition-all disabled:opacity-50"
              title="Tự động tạo phụ đề song ngữ và lưu ngay lập tức bằng AI"
            >
              {isGeneratingAI ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang tạo AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>✨ AI Tạo & Lưu Phụ Đề</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer transition-colors"
              title="Đóng cửa sổ (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* TABS NAVIGATION */}
        <div className="flex items-center justify-between px-5 py-2.5 bg-slate-100/70 border-b border-slate-200/60 text-xs overflow-x-auto">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('ai')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                tab === 'ai'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-purple-700 hover:bg-purple-50 font-bold'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>✨ AI Tạo Phụ Đề Tự Động</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('editor')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                tab === 'editor'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Timeline ({cues.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('paste')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                tab === 'paste'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Dán Văn Bản</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('upload')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                tab === 'upload'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Tải Tệp (.srt, .vtt)</span>
            </button>
          </div>

          {cues.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadVTT}
              className="hidden sm:flex items-center gap-1 px-2.5 py-1 text-slate-600 hover:text-indigo-600 hover:bg-white rounded-lg transition-colors cursor-pointer"
              title="Tải tệp .vtt về máy"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="text-[11px] font-bold">Xuất file .vtt</span>
            </button>
          )}
        </div>

        {/* TAB AI: SMART AUTO GENERATOR */}
        {tab === 'ai' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-50 via-indigo-50/50 to-pink-50 border border-purple-200/80 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Wand2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-purple-950">Tạo Phụ Đề Song Ngữ Tự Động Bằng AI (Gemini)</h4>
                  <p className="text-slate-600 text-xs mt-0.5">
                    Hệ thống AI sẽ tự động phân tích tiêu đề <strong>"{mediaItem.title}"</strong>, trích xuất đoạn hội thoại tiếng Anh chuẩn xác và dịch nghĩa tiếng Việt kèm canh mốc thời gian hiển thị hoàn hảo.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <label className="text-xs font-bold text-slate-700">
                  Gợi ý thêm về chủ đề bài giảng (Tùy chọn):
                </label>
                <input
                  type="text"
                  value={aiTopicHint}
                  onChange={(e) => setAiTopicHint(e.target.value)}
                  placeholder="Ví dụ: Report Unit 1, Bài giới thiệu bản thân, Từ vựng Daily Routine..."
                  className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Phụ đề tiếng Anh + Bản dịch tiếng Việt song ngữ</span>
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleGenerateAISubtitles(false)}
                    disabled={isGeneratingAI}
                    className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-purple-200 text-purple-700 font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all disabled:opacity-50"
                  >
                    {isGeneratingAI ? <Loader2 className="w-4 h-4 animate-spin text-purple-600" /> : <Sparkles className="w-4 h-4 text-purple-600" />}
                    <span>Xem Thử Phụ Đề AI</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleGenerateAISubtitles(true)}
                    disabled={isGeneratingAI}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-md shadow-purple-500/20 transition-all disabled:opacity-50"
                  >
                    {isGeneratingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4 text-emerald-300" />}
                    <span>Tạo & Lưu Ngay Lập Tức</span>
                  </button>
                </div>
              </div>
            </div>

            {cues.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-emerald-800">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="font-bold text-xs">Video hiện đã có {cues.length} câu phụ đề. Bạn có thể sang tab Timeline để kiểm tra hoặc tạo lại mới.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('editor')}
                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Xem Timeline
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 1: INTERACTIVE CUES TIMELINE EDITOR */}
        {tab === 'editor' && (
          <div className="flex-1 overflow-hidden flex flex-col p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Tìm kiếm câu thoại hoặc từ vựng..."
                  value={previewFilter}
                  onChange={(e) => setPreviewFilter(e.target.value)}
                  className="w-full pl-3 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab('ai')}
                  className="px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors border border-purple-200"
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                  <span>Tạo lại bằng AI</span>
                </button>

                <button
                  type="button"
                  onClick={handleAddCue}
                  className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors border border-indigo-200/60"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Thêm câu</span>
                </button>
              </div>
            </div>

            {/* Cue List */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[50vh]">
              {filteredCues.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-3">
                  <Subtitles className="w-10 h-10 mx-auto text-slate-300 stroke-1" />
                  <p className="text-xs">Chưa có câu phụ đề nào.</p>
                  <button
                    type="button"
                    onClick={() => handleGenerateAISubtitles(true)}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Tự Động Tạo Phụ Đề Bằng AI Ngay</span>
                  </button>
                </div>
              ) : (
                filteredCues.map((cue, idx) => (
                  <div
                    key={cue.id}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-indigo-300 transition-all flex flex-col sm:flex-row gap-2.5 text-xs group"
                  >
                    {/* Timestamp Badges */}
                    <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-1 min-w-[110px] p-2 bg-white rounded-xl border border-slate-100 text-slate-600 shrink-0">
                      <span className="text-[10px] font-mono font-bold text-slate-400">#{idx + 1}</span>
                      <div className="flex items-center gap-1 font-mono text-[11px] font-bold text-indigo-700">
                        <Clock className="w-3 h-3 text-indigo-500" />
                        <span>{formatMediaTime(cue.start)} - {formatMediaTime(cue.end)}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <span>{Math.max(0.5, cue.end - cue.start).toFixed(1)}s</span>
                      </div>
                    </div>

                    {/* Text Inputs */}
                    <div className="flex-1 space-y-1.5 min-w-0">
                      {/* English text */}
                      <input
                        type="text"
                        value={cue.text}
                        onChange={(e) => handleUpdateCue(cue.id, { text: e.target.value })}
                        placeholder="Nội dung tiếng Anh (VD: Good morning class!)..."
                        className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-slate-800 font-medium outline-none focus:border-indigo-500"
                      />

                      {/* Optional Vietnamese translation */}
                      <div className="flex items-center gap-1.5">
                        <Languages className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <input
                          type="text"
                          value={cue.translation || ''}
                          onChange={(e) => handleUpdateCue(cue.id, { translation: e.target.value })}
                          placeholder="Dịch nghĩa tiếng Việt (Tùy chọn: Chào cả lớp!)..."
                          className="w-full bg-white border border-emerald-100 rounded-xl px-2.5 py-1 text-slate-700 text-[11px] outline-none focus:border-emerald-500 placeholder:text-slate-400"
                        />
                      </div>
                    </div>

                    {/* Delete cue */}
                    <div className="flex sm:flex-col items-center justify-end gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleRemoveCue(cue.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                        title="Xóa câu này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 2: PASTE TRANSCRIPT TEXT */}
        {tab === 'paste' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-slate-800">Dán Kịch Bản / Phụ Đề Theo Thời Gian</h4>
                <p className="text-[11px] text-slate-500">
                  Hỗ trợ các định dạng mốc thời gian như: <code className="bg-slate-100 px-1 py-0.5 rounded text-indigo-600 font-mono">[00:15] Hello everyone</code> hoặc <code className="bg-slate-100 px-1 py-0.5 rounded text-indigo-600 font-mono">00:00:05 --&gt; 00:00:10</code>
                </p>
              </div>

              <button
                type="button"
                onClick={handleInsertSample}
                className="px-2.5 py-1 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold flex items-center gap-1 cursor-pointer transition-colors border border-purple-200"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Chèn văn bản mẫu</span>
              </button>
            </div>

            <textarea
              rows={9}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`[00:02] Good morning students. Welcome to unit 1! || Chào các em, chào mừng đến bài 1!\n[00:08] Please listen carefully to the conversation.\n[00:15] Can you repeat after me? || Các em có thể lặp lại theo cô không?`}
              className="w-full font-mono text-xs bg-slate-50 border border-slate-200 rounded-2xl p-3 text-slate-800 outline-none focus:border-indigo-500 focus:bg-white resize-y"
            />

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-400">
                Mẹo: Dùng dấu <code className="font-bold text-indigo-600 font-mono">||</code> ở giữa để thêm nghĩa tiếng Việt (Song ngữ).
              </span>

              <button
                type="button"
                onClick={handleParsePastedText}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
              >
                <Check className="w-4 h-4" />
                <span>Phân Tích & Chuyển Sang Phụ Đề</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: UPLOAD FILE */}
        {tab === 'upload' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
            <div className="border-2 border-dashed border-indigo-200 rounded-3xl p-8 text-center bg-indigo-50/40 hover:bg-indigo-50/70 transition-all flex flex-col items-center justify-center space-y-3 cursor-pointer relative">
              <input
                type="file"
                accept=".vtt,.srt,.txt"
                onChange={handleFileUpload}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shadow-xs">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800">Nhấp hoặc kéo thả tệp phụ đề vào đây</p>
                <p className="text-slate-500 mt-1">Hỗ trợ các tệp: <strong>.SRT, .VTT, .TXT</strong> (chuẩn phụ đề quốc tế)</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-600 space-y-1 text-[11px]">
              <div className="font-bold text-slate-800 flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5 text-indigo-500" />
                <span>Lợi ích của việc nạp phụ đề video:</span>
              </div>
              <p>• Học viên có thể vừa xem video vừa theo dõi phụ đề tiếng Anh và nghĩa tiếng Việt song ngữ.</p>
              <p>• Bật/Tắt nút CC trực tiếp trên màn hình phát video.</p>
              <p>• Nhấp vào bất kỳ câu nào trong danh sách kịch bản để video tự động tua nhanh tới thời điểm đó.</p>
            </div>
          </div>
        )}

        {/* FOOTER ACTIONS */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50">
          <div>
            {cues.length > 0 && (
              <button
                type="button"
                onClick={handleClearSubtitles}
                className="px-3 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa hết phụ đề</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isGeneratingAI}
              className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={handleSaveSubtitles}
              disabled={isGeneratingAI}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer shadow-md shadow-indigo-500/20 transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>Lưu & Áp Dụng Phụ Đề</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
