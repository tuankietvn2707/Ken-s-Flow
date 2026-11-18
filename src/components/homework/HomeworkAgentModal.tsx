import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Bot,
  Sparkles,
  X,
  CheckCircle2,
  ShieldCheck,
  Wand2,
  Layers,
  MessageSquarePlus,
  FileText,
  Upload,
  Plus,
  RefreshCw,
  AlertCircle,
  BookOpen,
  ArrowRight,
  Check,
  BrainCircuit,
} from 'lucide-react';
import { QuizQuestion } from '../../types';
import { toast } from 'sonner';

export type HomeworkAgentMode =
  | 'build_from_material'
  | 'review_and_fix'
  | 'expand_and_differentiate'
  | 'custom_instruction';

interface AgentStepLog {
  agentName: string;
  status: string;
  detail: string;
}

interface PedagogicalNotes {
  extractedKeyPoints: string[];
  difficultyAssessment: string;
  qualityAuditReport: string;
}

interface HomeworkAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  topic: string;
  onTopicChange?: (newTopic: string) => void;
  initialCount?: number;
  currentQuestions: QuizQuestion[];
  attachedFile?: { name: string; data: string; type: string } | null;
  sourceText?: string;
  onApplyQuestions: (questions: QuizQuestion[], mode: 'append' | 'replace') => void;
}

const AGENT_MODE_CONFIG: {
  id: HomeworkAgentMode;
  title: string;
  badge: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  {
    id: 'build_from_material',
    title: 'Agent Soạn Đề Chuyên Sâu (3 Bước)',
    badge: 'Khuyên dùng',
    description:
      'Phân tích tài liệu/chủ đề -> Thiết kế câu hỏi đa kỹ năng -> Kiểm định 100% đáp án & giải thích.',
    icon: BrainCircuit,
    accent: 'indigo',
  },
  {
    id: 'review_and_fix',
    title: 'Agent Kiểm Định & Sửa Lỗi Đề Hiện Tại',
    badge: 'Chuẩn hóa',
    description:
      'Rà soát các câu hỏi đang có, sửa lỗi chính tả, bổ sung đáp án/lời giải thích còn thiếu hoặc bị lỗi.',
    icon: ShieldCheck,
    accent: 'emerald',
  },
  {
    id: 'expand_and_differentiate',
    title: 'Agent Nhân Bản & Đổi Dạng Bài Tập',
    badge: 'Đa dạng hóa',
    description:
      'Giữ nguyên từ vựng & ngữ pháp mục tiêu nhưng biến đổi sang dạng Sắp xếp câu, Điền đoạn văn, Nghe chép.',
    icon: Layers,
    accent: 'amber',
  },
  {
    id: 'custom_instruction',
    title: 'Giao Nhiệm Vụ Riêng Cho Agent',
    badge: 'Tùy biến',
    description:
      'Nhập yêu cầu sư phạm cụ thể (VD: "Tập trung vào lỗi chia động từ quá khứ của học viên").',
    icon: MessageSquarePlus,
    accent: 'violet',
  },
];

export const HomeworkAgentModal: React.FC<HomeworkAgentModalProps> = ({
  isOpen,
  onClose,
  topic,
  onTopicChange,
  initialCount = 5,
  currentQuestions,
  attachedFile,
  sourceText = '',
  onApplyQuestions,
}) => {
  const [agentMode, setAgentMode] = useState<HomeworkAgentMode>('build_from_material');
  const [localTopic, setLocalTopic] = useState(topic);
  const [questionCount, setQuestionCount] = useState<number>(initialCount || 5);
  const [level, setLevel] = useState<'auto' | 'basic' | 'intermediate' | 'advanced'>('auto');
  const [skillFocus, setSkillFocus] = useState<
    'balanced' | 'vocab_grammar' | 'listening_speaking' | 'sentence_building'
  >('balanced');
  const [customInstruction, setCustomInstruction] = useState('');
  const [localFile, setLocalFile] = useState<{ name: string; data: string; type: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isRunning, setIsRunning] = useState(false);
  const [activePipelineStep, setActivePipelineStep] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState('');

  const [agentResult, setAgentResult] = useState<{
    agentSummary: string;
    pedagogicalNotes: PedagogicalNotes;
    agentSteps: AgentStepLog[];
    questions: QuizQuestion[];
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setLocalTopic(topic || '');
      setQuestionCount(initialCount || 5);
      setErrorMsg('');
      if (currentQuestions.length > 0 && !topic && !attachedFile && !sourceText.trim()) {
        setAgentMode('review_and_fix');
      }
    }
  }, [isOpen, topic, initialCount, currentQuestions.length, attachedFile, sourceText]);

  useEffect(() => {
    if (!isRunning) {
      setActivePipelineStep(0);
      return;
    }
    setActivePipelineStep(1);
    const t1 = setTimeout(() => setActivePipelineStep(2), 2000);
    const t2 = setTimeout(() => setActivePipelineStep(3), 4200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isRunning]);

  if (!isOpen) return null;

  const effectiveFile = localFile || attachedFile || null;

  const normalizeGeneratedQuestions = (rawList: any[]): QuizQuestion[] => {
    return (rawList || []).map((q: any) => {
      const qType = q.type || 'multiple-choice';
      let opts = Array.isArray(q.options) ? q.options : [];
      let qText = q.questionText || '';

      if (qType === 'ordering') {
        if (opts.length === 0 && q.correctText) {
          opts = String(q.correctText)
            .split(/\s+/)
            .map((w: string) =>
              w
                .trim()
                .replace(/^[.,/#!$%^&*;:{}=\-_`~()?]+|[.,/#!$%^&*;:{}=\-_`~()?]+$/g, '')
            )
            .filter(Boolean);
        }
      } else if (qType === 'multiple-choice') {
        while (opts.length < 4) opts.push('');
      } else if (qType === 'listen-fill') {
        opts = [];
        if (!qText || qText.includes('sắp xếp')) {
          qText = 'Lắng nghe và chép lại câu tiếng Anh chính xác:';
        }
      }

      return {
        id: crypto.randomUUID(),
        type: qType,
        questionText: qText,
        options: opts,
        correctOptionIndex: Number(q.correctOptionIndex) || 0,
        correctText: q.correctText || '',
        clozeAnswers: Array.isArray(q.clozeAnswers) ? q.clozeAnswers : [],
        explanation: q.explanation || '',
        audioData: q.audioData || undefined,
      };
    });
  };

  const handleRunAgent = async () => {
    const trimmedTopic = localTopic.trim() || topic.trim() || 'Bài tập tiếng Anh tổng hợp';
    if (onTopicChange && localTopic.trim() && localTopic.trim() !== topic) {
      onTopicChange(localTopic.trim());
    }

    setIsRunning(true);
    setErrorMsg('');
    setAgentResult(null);

    try {
      let payloadFileData = effectiveFile?.data;
      let payloadFileType = effectiveFile?.type;

      if (!payloadFileData && sourceText.trim()) {
        payloadFileData =
          'data:text/plain;charset=utf-8;base64,' +
          btoa(unescape(encodeURIComponent(sourceText.trim())));
        payloadFileType = 'text/plain';
      }

      let lastErr: Error | null = null;
      let responseData: any = null;

      // Built-in automatic retry (up to 2 attempts) for transient network/AI hiccups
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await fetch('/api/agent-homework-assist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              agentMode,
              topic: trimmedTopic,
              fileData: payloadFileData,
              fileType: payloadFileType,
              count: questionCount,
              level,
              skillFocus,
              customInstruction: customInstruction.trim(),
              currentQuestions,
            }),
          });

          const responseText = await response.text();
          let parsed: any;
          try {
            parsed = JSON.parse(responseText);
          } catch {
            throw new Error(
              'Máy chủ AI phản hồi quá thời gian hoặc định dạng không hợp lệ. Đang thử kết nối lại...'
            );
          }

          if (!response.ok) {
            throw new Error(parsed?.error || 'Lỗi khi gọi AI Agent');
          }

          responseData = parsed;
          lastErr = null;
          break;
        } catch (err: any) {
          lastErr = err;
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 800));
          }
        }
      }

      if (lastErr || !responseData) {
        throw lastErr || new Error('Không thể kết nối với AI Agent');
      }

      const formattedQuestions = normalizeGeneratedQuestions(responseData.questions || []);
      setAgentResult({
        agentSummary: responseData.agentSummary || 'Đã hoàn thành nhiệm vụ!',
        pedagogicalNotes: responseData.pedagogicalNotes || {
          extractedKeyPoints: [],
          difficultyAssessment: '',
          qualityAuditReport: '',
        },
        agentSteps: responseData.agentSteps || [],
        questions: formattedQuestions,
      });

      toast.success(`AI Agent đã hoàn thành ${formattedQuestions.length} câu hỏi chuẩn hóa!`);
    } catch (err: any) {
      console.error('Agent Assist error:', err);
      setErrorMsg(err.message || 'Có lỗi xảy ra khi chạy AI Agent.');
      toast.error(err.message || 'Lỗi khi nhờ AI Agent hỗ trợ.');
    } finally {
      setIsRunning(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 bg-slate-900/65 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl border border-indigo-100 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-sky-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/25 shadow-inner">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight">
                  Trợ Lý AI Agent Sư Phạm
                </h3>
                <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-emerald-400/20 text-emerald-100 border border-emerald-300/30 rounded-lg">
                  Multi-Step Agent
                </span>
              </div>
              <p className="text-xs text-indigo-100 font-medium">
                Phân tích tài liệu, thiết kế câu hỏi phân hóa và tự động kiểm định đáp án 3 bước
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer border-none"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/50">
          {/* Step 1: Select Agent Task Mode */}
          <div className="space-y-2.5">
            <label className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Wand2 className="w-3.5 h-3.5 text-indigo-600" />
              1. Chọn nhiệm vụ giao cho Agent
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {AGENT_MODE_CONFIG.map((item) => {
                const Icon = item.icon;
                const isSelected = agentMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAgentMode(item.id)}
                    className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                      isSelected
                        ? 'bg-indigo-50/90 border-indigo-500 ring-2 ring-indigo-500/15 shadow-xs'
                        : 'bg-white border-slate-200/90 hover:border-indigo-200 hover:bg-white'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-black text-slate-900 truncate">
                          {item.title}
                        </span>
                        <span
                          className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md shrink-0 ${
                            isSelected
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Input Context & Parameters */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-4 shadow-2xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-600">
                  Chủ đề bài tập / Nội dung trọng tâm
                </label>
                <input
                  type="text"
                  value={localTopic}
                  onChange={(e) => setLocalTopic(e.target.value)}
                  placeholder="VD: Unit 3 - Present Perfect & Travel Vocabulary..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-600">
                  Số lượng câu hỏi đầu ra
                </label>
                <div className="flex items-center gap-2">
                  {[5, 8, 10, 15].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setQuestionCount(preset)}
                      className={`px-2.5 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                        questionCount === preset
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={questionCount}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setQuestionCount(isNaN(val) ? 5 : Math.min(Math.max(val, 1), 30));
                    }}
                    className="w-14 px-2 py-2 rounded-xl border border-slate-200 text-xs font-black text-center text-slate-800 focus:outline-none focus:border-indigo-400"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-600">
                  Trình độ học viên (CEFR)
                </label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-indigo-400"
                >
                  <option value="auto">Tự động nhận diện theo tài liệu / chủ đề</option>
                  <option value="basic">Cơ bản (Starter / A1 - A2)</option>
                  <option value="intermediate">Trung cấp (Pre-IELTS / B1 - B2)</option>
                  <option value="advanced">Nâng cao (IELTS / C1)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-600">
                  Trọng tâm rèn luyện kỹ năng
                </label>
                <select
                  value={skillFocus}
                  onChange={(e) => setSkillFocus(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-indigo-400"
                >
                  <option value="balanced">Toàn diện 6 dạng bài tập (Khuyên dùng)</option>
                  <option value="vocab_grammar">Chuyên sâu Từ vựng & Ngữ pháp (Trắc nghiệm, Điền từ, Cloze)</option>
                  <option value="listening_speaking">Luyện Nghe & Phát âm (Nghe chép, Ghi âm, Sắp xếp câu)</option>
                  <option value="sentence_building">Luyện Viết câu & Đọc hiểu (Sắp xếp câu, Điền đoạn văn)</option>
                </select>
              </div>
            </div>

            {/* Custom instruction box */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-600 flex items-center justify-between">
                <span>Lời nhắn / Yêu cầu riêng cho Agent (Tùy chọn)</span>
                <span className="text-[10px] text-slate-400 font-medium">
                  Agent sẽ ưu tiên tuân thủ hướng dẫn này
                </span>
              </label>
              <textarea
                rows={2}
                value={customInstruction}
                onChange={(e) => setCustomInstruction(e.target.value)}
                placeholder="VD: Hãy lấy các từ vựng in đậm trong file Word đính kèm để tạo câu hỏi điền từ, và tạo 2 câu sắp xếp từ về thì quá khứ đơn..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 resize-none"
              />
            </div>

            {/* Data Sources Summary Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Nguồn dữ liệu Agent đang đọc:
                </span>

                {effectiveFile ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 text-[11px] font-bold">
                    <FileText className="w-3 h-3" />
                    <span className="truncate max-w-[160px]">{effectiveFile.name}</span>
                    {localFile && (
                      <button
                        type="button"
                        onClick={() => setLocalFile(null)}
                        className="text-rose-500 hover:text-rose-700 bg-transparent border-none p-0 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                ) : null}

                {sourceText.trim() ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    Văn bản đã dán ({sourceText.trim().length} ký tự)
                  </span>
                ) : null}

                {currentQuestions.length > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 border border-purple-200 text-purple-700 text-[11px] font-bold">
                    <BookOpen className="w-3 h-3" />
                    {currentQuestions.length} câu hỏi hiện tại
                  </span>
                ) : null}

                {!effectiveFile && !sourceText.trim() && currentQuestions.length === 0 && (
                  <span className="text-[11px] text-slate-500 italic">
                    Chủ đề bài học
                  </span>
                )}
              </div>

              <div>
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept=".pdf,image/*,.docx,.txt"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        setLocalFile({
                          name: f.name,
                          type: f.type,
                          data: ev.target?.result as string,
                        });
                      };
                      reader.readAsDataURL(f);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer border-none"
                >
                  <Upload className="w-3.5 h-3.5 text-indigo-600" />
                  {effectiveFile ? 'Đổi tài liệu (.pdf, .docx, ảnh)' : 'Đính kèm tài liệu cho Agent'}
                </button>
              </div>
            </div>
          </div>

          {/* Live 3-Step Agent Pipeline Progress */}
          {isRunning && (
            <div className="bg-indigo-950 text-white rounded-2xl p-4 sm:p-5 space-y-3 shadow-lg border border-indigo-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300 animate-spin" />
                  <span className="text-xs font-black uppercase tracking-wider text-indigo-200">
                    Hệ thống 3 Agent đang phối hợp xử lý...
                  </span>
                </div>
                <span className="text-[11px] font-bold text-indigo-300">
                  Bước {activePipelineStep}/3
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    step: 1,
                    title: 'Agent 1 • Phân Tích Học Liệu',
                    desc: 'Đọc file Word/PDF/Ảnh & trích xuất từ vựng, cấu trúc trọng tâm',
                  },
                  {
                    step: 2,
                    title: 'Agent 2 • Thiết Kế Sư Phạm',
                    desc: 'Soạn thảo các dạng câu hỏi tương tác phù hợp trình độ học viên',
                  },
                  {
                    step: 3,
                    title: 'Agent 3 • Kiểm Định Chất Lượng',
                    desc: 'Rà soát 100% đáp án đúng và viết giải thích tiếng Việt',
                  },
                ].map((s) => {
                  const isDone = activePipelineStep > s.step;
                  const isCurrent = activePipelineStep === s.step;
                  return (
                    <div
                      key={s.step}
                      className={`p-3 rounded-xl border transition-all ${
                        isCurrent
                          ? 'bg-indigo-900/90 border-amber-400/60 shadow-sm'
                          : isDone
                          ? 'bg-emerald-950/60 border-emerald-500/40'
                          : 'bg-indigo-900/30 border-indigo-800/60 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-black">
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : isCurrent ? (
                          <RefreshCw className="w-4 h-4 text-amber-300 animate-spin shrink-0" />
                        ) : (
                          <span className="w-4 h-4 rounded-full border border-indigo-400 text-[10px] flex items-center justify-center shrink-0">
                            {s.step}
                          </span>
                        )}
                        <span className="truncate">{s.title}</span>
                      </div>
                      <p className="text-[10px] text-indigo-200 mt-1 leading-relaxed">{s.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Error Banner with 1-Click Retry */}
          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-rose-700">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <h4 className="text-xs font-black uppercase">Agent gặp sự cố kết nối tạm thời</h4>
                  <p className="text-xs mt-0.5">{errorMsg}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRunAgent}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer border-none shadow-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Thử lại ngay
              </button>
            </div>
          )}

          {/* Agent Result & Proof-of-Work Preview */}
          {agentResult && (
            <div className="space-y-4 animate-fade-in">
              {/* Summary & 3-Step Report */}
              <div className="bg-gradient-to-br from-emerald-50 via-teal-50/70 to-sky-50 border border-emerald-200/80 rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-emerald-950 uppercase tracking-wide">
                        Báo Cáo Kết Quả Từ AI Agent ({agentResult.questions.length} câu hỏi)
                      </h4>
                      <p className="text-xs text-emerald-800 font-medium mt-0.5">
                        {agentResult.agentSummary}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 3 Agent Steps Proof of Work */}
                {agentResult.agentSteps && agentResult.agentSteps.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    {agentResult.agentSteps.map((step, i) => (
                      <div
                        key={i}
                        className="bg-white/90 rounded-xl p-2.5 border border-emerald-200/60 shadow-2xs"
                      >
                        <div className="flex items-center gap-1.5 text-[11px] font-black text-emerald-900">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{step.agentName}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                          {step.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Extracted Key Points */}
                {agentResult.pedagogicalNotes?.extractedKeyPoints?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[10px] font-black uppercase text-emerald-800">
                      Kiến thức trọng tâm:
                    </span>
                    {agentResult.pedagogicalNotes.extractedKeyPoints.map((kp, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-lg bg-white text-emerald-800 border border-emerald-200 text-[10px] font-bold"
                      >
                        {kp}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Preview Questions List */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 max-h-[260px] overflow-y-auto">
                <div className="flex items-center justify-between sticky top-0 bg-white pb-2 border-b border-slate-100">
                  <span className="text-xs font-black text-slate-700 uppercase">
                    Xem trước câu hỏi do Agent thiết kế ({agentResult.questions.length} câu)
                  </span>
                  <span className="text-[11px] text-slate-400 font-semibold">
                    Đã kiểm tra đáp án & giải thích
                  </span>
                </div>
                {agentResult.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-indigo-700">
                        Câu {idx + 1} • [{q.type}]
                      </span>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        Đáp án:{' '}
                        {q.type === 'multiple-choice'
                          ? q.options?.[q.correctOptionIndex || 0] || 'A'
                          : q.type === 'cloze'
                          ? (q.clozeAnswers || []).join(', ')
                          : q.correctText || 'Ghi âm'}
                      </span>
                    </div>
                    <p className="font-semibold text-slate-800">{q.questionText}</p>
                    {q.explanation && (
                      <p className="text-[11px] text-slate-500 italic">
                        💡 Giải thích: {q.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer border-none"
          >
            Đóng
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRunAgent}
              disabled={isRunning}
              className="px-4 py-2.5 rounded-xl text-xs font-black text-white bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 disabled:opacity-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm border-none"
            >
              <Bot className={`w-4 h-4 ${isRunning ? 'animate-bounce' : ''}`} />
              {isRunning
                ? 'Agent đang xử lý...'
                : agentResult
                ? 'Chạy lại Agent'
                : 'Giao Việc Cho Agent Ngay'}
            </button>

            {agentResult && agentResult.questions.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onApplyQuestions(agentResult.questions, 'append');
                    onClose();
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-black text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Plus className="w-4 h-4" />
                  Thêm vào đề (+{agentResult.questions.length} câu)
                </button>

                {currentQuestions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplyQuestions(agentResult.questions, 'replace');
                      onClose();
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm border-none"
                  >
                    <ArrowRight className="w-4 h-4" />
                    Thay thế đề hiện tại ({agentResult.questions.length} câu)
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default HomeworkAgentModal;
