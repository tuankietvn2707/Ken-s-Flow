import {AssessmentEditor} from './AssessmentEditor';
import type {Assessment} from '../../types';
import {defaultAssessment,skills} from '../../lib/assessment';
import React from 'react';
import { QuizQuestion } from '../../types';
import {
  FileText,
  Sparkles,
  Plus,
  X,
  HelpCircle,
  Volume2,
  Upload,
  Download,
  Trash2,
} from 'lucide-react';
import { HomeworkTextEditor } from './HomeworkTextEditor';
import { QUESTION_TYPE_CONFIG } from './homeworkQuizUtils';
import { playTextToSpeech } from '../../utils/audioUtils';
import { exportQuizQuestionsPackage } from '../../utils/homeworkArchiveUtils';

interface HomeworkQuizBuilderProps {
  assessment?:Assessment;
  setAssessment?:React.Dispatch<React.SetStateAction<Assessment>>;
  quizQuestions: QuizQuestion[];
  setQuizQuestions: React.Dispatch<React.SetStateAction<QuizQuestion[]>>;
  quizGenFile: { name: string; data: string; type: string } | null;
  setQuizGenFile: React.Dispatch<React.SetStateAction<{ name: string; data: string; type: string } | null>>;
  quizGenFileInputRef: React.RefObject<HTMLInputElement | null>;
  quizQuestionCount: number;
  setQuizQuestionCount: React.Dispatch<React.SetStateAction<number>>;
  quizSourceText: string;
  setQuizSourceText: React.Dispatch<React.SetStateAction<string>>;
  isGeneratingQuiz: boolean;
  onGenerateQuiz: () => void;
  topicValue: string;
  maxScrollHeight?: string;
  showImportExport?: boolean;
  onImportJsonClick?: () => void;
  assignFile?: { name: string; type: string; size: number; data: string } | null;
}

export const HomeworkQuizBuilder: React.FC<HomeworkQuizBuilderProps> = ({
  assessment=defaultAssessment(),setAssessment,
  quizQuestions,
  setQuizQuestions,
  quizGenFile,
  setQuizGenFile,
  quizGenFileInputRef,
  quizQuestionCount,
  setQuizQuestionCount,
  quizSourceText,
  setQuizSourceText,
  isGeneratingQuiz,
  onGenerateQuiz,
  topicValue,
  maxScrollHeight,
  showImportExport = false,
  onImportJsonClick,
  assignFile,
}) => {
  const [loadingAudioId, setLoadingAudioId] = React.useState<string | null>(null);

  return (
    <div className={`space-y-4 border border-sky-100/50 rounded-2xl p-4 bg-sky-50/10 ${maxScrollHeight ? `${maxScrollHeight} overflow-y-auto` : ''}`}>
      {setAssessment&&<AssessmentEditor value={assessment} setValue={setAssessment} questions={quizQuestions} setQuestions={setQuizQuestions} />}
      <div className="flex flex-col gap-2.5 bg-white/90 backdrop-blur-xl p-3 rounded-2xl border border-sky-100/50 sticky top-0 z-10 shadow-sm sm:flex-row sm:justify-between sm:items-center">
        <div className="flex justify-between items-center w-full sm:w-auto gap-2 flex-wrap">
          <label className="text-xs font-black text-sky-950 uppercase tracking-wide flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-sky-600" />
            <span>Câu hỏi ({quizQuestions.length})</span>
          </label>
          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs select-none">
            <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
            Gemini 3.8 Flash • Free
          </span>

          <button
            type="button"
            onClick={() => {
              setQuizQuestions(prev => [
                ...prev,
                {
                  id: crypto.randomUUID(),
                  questionText: '',
                  type: 'multiple-choice',
                  options: ['', '', '', ''],
                  correctOptionIndex: 0
                }
              ]);
            }}
            className="sm:hidden px-2 py-1 text-[10px] font-black uppercase text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-all flex items-center gap-1 cursor-pointer shadow-xs border-none"
          >
            <Plus className="w-3 h-3" /> Thêm câu
          </button>

          {showImportExport && onImportJsonClick && (
            <button
              type="button"
              onClick={onImportJsonClick}
              className="px-2.5 py-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
              title="Nạp đề bài từ file .json đã lưu"
            >
              <Upload className="w-3 h-3 text-indigo-600" /> Nạp file (.json)
            </button>
          )}

          {showImportExport && quizQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => exportQuizQuestionsPackage(topicValue, quizQuestions, assignFile || null,assessment)}
              className="px-2.5 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
              title="Xuất các câu hỏi hiện tại ra file .json để tái sử dụng"
            >
              <Download className="w-3 h-3 text-emerald-600" /> Xuất file (.json)
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-start sm:justify-end">
          <input
            type="file"
            ref={quizGenFileInputRef}
            className="hidden"
            accept=".pdf,image/*,.docx,.txt"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                  setQuizGenFile({
                    name: file.name,
                    type: file.type,
                    data: event.target?.result as string
                  });
                };
                reader.readAsDataURL(file);
              }
            }}
          />

          {quizGenFile && (
            <div className="flex items-center gap-1 bg-sky-50 border border-sky-100 px-2 py-1 rounded-xl text-[10px] text-sky-700">
              <span className="truncate max-w-[80px] font-semibold">{quizGenFile.name}</span>
              <button type="button" onClick={() => setQuizGenFile(null)} className="text-rose-500 hover:text-rose-700 bg-transparent border-none p-0 cursor-pointer"><X className="w-3 h-3" /></button>
            </div>
          )}

          <div className="flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded-xl shadow-xs">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider select-none">Số câu:</span>
            <input
              type="number"
              min={1}
              max={50}
              value={quizQuestionCount}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                setQuizQuestionCount(isNaN(val) ? 5 : val);
              }}
              className="bg-transparent text-slate-800 text-[11px] font-black focus:outline-none w-8 text-center border-none p-0 focus:ring-0"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              if (!quizGenFile && !quizSourceText.trim()) {
                quizGenFileInputRef.current?.click();
              } else {
                onGenerateQuiz();
              }
            }}
            disabled={isGeneratingQuiz}
            className="px-2.5 py-1.5 text-[11px] font-bold text-sky-700 bg-sky-100 hover:bg-sky-200 disabled:opacity-50 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-sm border-none"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isGeneratingQuiz ? 'animate-spin' : ''}`} />
            {isGeneratingQuiz ? 'Đang tạo...' : ((quizGenFile || quizSourceText.trim()) ? 'Tạo Quiz AI' : 'Chọn file AI')}
          </button>

          {!quizGenFile && !quizSourceText.trim() && (
            <button
              type="button"
              onClick={onGenerateQuiz}
              disabled={isGeneratingQuiz || !topicValue}
              className="px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 bg-indigo-100 hover:bg-indigo-200 disabled:opacity-50 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-sm border-none"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isGeneratingQuiz ? 'animate-spin' : ''}`} />
              Tạo từ Chủ đề
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setQuizQuestions(prev => [
                ...prev,
                {
                  id: crypto.randomUUID(),
                  questionText: '',
                  type: 'multiple-choice',
                  options: ['', '', '', ''],
                  correctOptionIndex: 0
                }
              ]);
            }}
            className="hidden sm:flex px-2.5 py-1.5 text-[11px] font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-all items-center gap-1 cursor-pointer shadow-sm border-none"
          >
            <Plus className="w-3.5 h-3.5" /> Thêm câu hỏi
          </button>
        </div>
      </div>

      {quizQuestions.length === 0 ? (
        <div className="space-y-3">
          <HomeworkTextEditor
            value={quizSourceText}
            onChange={setQuizSourceText}
            title="Dán văn bản để AI tạo đề"
            minHeight="min-h-[120px]"
          />

          <div className="flex items-center gap-2 px-4">
            <div className="flex-1 h-px bg-sky-200/50"></div>
            <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">Hoặc đính kèm file</span>
            <div className="flex-1 h-px bg-sky-200/50"></div>
          </div>

          <div
            className="border-2 border-dashed border-sky-200 bg-white rounded-2xl p-4 text-center text-slate-400 relative hover:bg-sky-50 transition-colors group cursor-pointer"
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const file = e.dataTransfer.files?.[0];
              if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                  setQuizGenFile({
                    name: file.name,
                    type: file.type,
                    data: event.target?.result as string
                  });
                };
                reader.readAsDataURL(file);
              }
            }}
            onClick={() => quizGenFileInputRef.current?.click()}
          >
            <HelpCircle className="w-6 h-6 text-sky-300 mx-auto mb-1.5 group-hover:text-sky-500 transition-colors" />
            <p className="text-[11px] font-bold text-sky-900/80 group-hover:text-sky-700 transition-colors">Tải lên file (Word, PDF, Ảnh)</p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {quizQuestions.map((q, qIndex) => {
            const currentType = q.type || 'multiple-choice';
            const typeConfig = QUESTION_TYPE_CONFIG[currentType] || QUESTION_TYPE_CONFIG['multiple-choice'];
            const TypeIcon = typeConfig.icon;
            return (
              <div key={q.id} className={`${typeConfig.bgCard} ${typeConfig.borderCard} border rounded-xl p-3 relative space-y-2.5 shadow-xs transition-all`}>
                {assessment.mode==='exam'&&<select aria-label={'Phần thi câu '+(qIndex+1)} className="rounded-xl border border-indigo-200 p-2 text-xs font-bold text-indigo-800 bg-white" value={q.sectionId||assessment.sections[0]?.id} onChange={e=>{const sectionId=e.target.value;setQuizQuestions(prev=>prev.map(item=>item.id===q.id?{...item,sectionId}:item))}}>
                  {assessment.sections.map((section,i)=><option key={section.id} value={section.id}>Phần {i+1} · {skills[section.skill]}</option>)}
                </select>}
                <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${typeConfig.numberBg}`}>
                    <TypeIcon className="w-3 h-3" />
                    Câu {qIndex + 1}: {typeConfig.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuizQuestions(prev => prev.filter((_, idx) => idx !== qIndex));
                    }}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer border-none bg-transparent"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400">Loại câu hỏi</label>
                  <div className="grid grid-cols-2 sm:grid-cols-7 gap-1">
                    {Object.entries(QUESTION_TYPE_CONFIG).map(([typeId, cfg]) => {
                      const isSelected = currentType === typeId;
                      const ItemIcon = cfg.icon;
                      return (
                        <button
                          key={typeId}
                          type="button"
                          onClick={() => {
                            setQuizQuestions(prev => prev.map((item, idx) => {
                              if (idx === qIndex) {
                                let qText = item.questionText;
                                if (typeId === 'listen-fill') {
                                  if (!qText || qText === 'Lắng nghe và sắp xếp các từ thành câu đúng:') {
                                    qText = 'Lắng nghe và chép lại câu tiếng Anh chính xác:';
                                  }
                                }
                                return {
                                  ...item,
                                  type: typeId as any,
                                  audioData: item.type===typeId?item.audioData:undefined,
                                  questionText: qText,
                                  options: typeId === 'multiple-choice'
                                    ? (item.options?.length>=2 ? item.options : ['', '', '', ''])
                                    : (typeId === 'cloze' || typeId === 'ordering')
                                      ? (item.options || []).filter(word=>word.trim())
                                      : [],
                                  correctOptionIndex: typeId === 'multiple-choice' ? (item.correctOptionIndex ?? 0) : undefined,
                                  correctText: (typeId === 'fill-blank' || typeId === 'ordering' || typeId === 'listen-fill' || typeId === 'audio') ? (item.correctText ?? '') : undefined,
                                  clozeAnswers: typeId === 'cloze' ? (item.clozeAnswers?.length ? item.clozeAnswers : ['']) : undefined
                                };
                              }
                              return item;
                            }));
                          }}
                          className={`py-1 px-1.5 rounded-lg border text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                            isSelected
                              ? cfg.activeBtnBg
                              : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <ItemIcon className="w-3 h-3 shrink-0" />
                          <span className="truncate">{cfg.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-400">
                      {currentType === 'cloze'
                        ? 'Đoạn văn đề bài (Sử dụng [1], [2]... để làm ô trống)'
                        : currentType === 'audio'
                          ? 'Đề bài nói · Hướng dẫn và gợi ý'
                          : currentType === 'essay'
                            ? 'Nội dung đề bài tự luận'
                            : currentType === 'listen-fill'
                              ? 'Nội dung câu hỏi (Mặc định: Lắng nghe và chép lại câu tiếng Anh chính xác)'
                              : 'Nội dung câu hỏi'}
                    </label>
                    {currentType === 'audio' && (
                      <button
                        type="button"
                        onClick={() => {
                          const template = `Describe a memorable journey you have made.\nYou should say:\n• Where you went\n• How you traveled\n• Why you went there\nand explain why this journey was so memorable to you.`;
                          setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, questionText: template } : item));
                        }}
                        className="text-[10px] font-black text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 px-2 py-0.5 rounded-md border border-sky-200 transition-colors cursor-pointer"
                      >
                        ✨ Chèn mẫu Speaking Part 2
                      </button>
                    )}
                  </div>
                  {currentType === 'cloze' || currentType === 'audio' || currentType === 'essay' ? (
                    <textarea
                      placeholder={
                        currentType === 'audio'
                          ? `Ví dụ Speaking Part 2:\nDescribe a memorable journey you have made.\nYou should say:\n• Where you went\n• How you traveled\n• Why you went there\nand explain why this journey was so memorable to you.`
                          : currentType === 'essay'
                            ? 'Nhập nội dung đề bài tự luận...'
                            : 'London is the [1] of England...'
                      }
                      value={q.questionText}
                      onChange={(e) => {
                        const text = e.target.value;
                        setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, questionText: text } : item));
                      }}
                      rows={currentType === 'audio' ? 5 : 3}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-sky-400 bg-white/80 resize-y whitespace-pre-wrap leading-relaxed"
                    />
                  ) : (
                    <input
                      type="text"
                      placeholder={currentType === 'listen-fill' ? 'Lắng nghe và chép lại câu tiếng Anh chính xác:' : 'Ví dụ: Tính 2 + 2 = ?'}
                      value={q.questionText}
                      onChange={(e) => {
                        const text = e.target.value;
                        setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, questionText: text } : item));
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-sky-400 bg-white/80"
                    />
                  )}
                </div>

                {currentType === 'multiple-choice' && (
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400">Các đáp án lựa chọn & Chọn đáp án ĐÚNG</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(q.options || ['', '', '', '']).map((opt, oIndex) => {
                        const label = String.fromCharCode(65 + oIndex);
                        const isCorrect = q.correctOptionIndex === oIndex;
                        return (
                          <div key={oIndex} className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, correctOptionIndex: oIndex } : item));
                              }}
                              className={`w-6 h-6 shrink-0 text-[10px] font-black rounded-lg border transition-all flex items-center justify-center cursor-pointer border-solid ${
                                isCorrect
                                  ? 'bg-emerald-500 text-white border-emerald-500 shadow-xs'
                                  : 'bg-white text-slate-500 border-slate-200'
                              }`}
                            >
                              {label}
                            </button>
                            <input
                              type="text"
                              placeholder={`Đáp án ${label}...`}
                              value={opt}
                              onChange={(e) => {
                                const text = e.target.value;
                                setQuizQuestions(prev => prev.map((item, idx) => {
                                  if (idx === qIndex) {
                                    const newOpts = [...(item.options || ['', '', '', ''])];
                                    newOpts[oIndex] = text;
                                    return { ...item, options: newOpts };
                                  }
                                  return item;
                                }));
                              }}
                              className={`w-full px-2 py-1 rounded-lg border text-[11px] font-semibold focus:outline-none transition-all ${
                                isCorrect
                                  ? 'border-emerald-200 bg-emerald-50/10 text-emerald-950 font-bold'
                                  : 'border-slate-200 bg-white'
                              }`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {currentType === 'fill-blank' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-emerald-600">Đáp án chính xác (Điền từ)</label>
                    <input
                      type="text"
                      placeholder="Nhập đáp án đúng..."
                      value={q.correctText || ''}
                      onChange={(e) => {
                        const text = e.target.value;
                        setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, correctText: text } : item));
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-emerald-200 text-xs font-semibold focus:outline-none bg-emerald-50/5 text-emerald-950"
                    />
                  </div>
                )}

                {(currentType === 'ordering' || currentType === 'listen-fill') && (
                  <div className="space-y-3 border border-indigo-100 bg-indigo-50/10 rounded-2xl p-4">
                    <div className="bg-indigo-50/50 border border-indigo-100 p-3 rounded-xl">
                      <p className="text-xs font-bold text-indigo-900 flex items-center gap-1">
                        <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                        Hướng dẫn {currentType === 'ordering' ? 'Sắp xếp câu (Ordering)' : 'Nghe & Chép chính tả (Listen & Dictate)'}
                      </p>
                      <p className="text-[10.5px] text-indigo-700/90 font-medium mt-1 leading-relaxed">
                        {currentType === 'ordering' ? 'Nhập câu dịch tiếng Việt ở mục Nội dung câu hỏi. Nhập câu tiếng Anh hoàn chỉnh, chính xác ở ô dưới đây. Hệ thống sẽ tự động tách câu thành các từ xáo trộn để học viên sắp xếp.' : 'Hệ thống sẽ tự động chuyển câu tiếng Anh bên dưới thành âm thanh giọng đọc AI (TTS) khi học sinh làm bài. Học sinh nghe audio và chép lại câu tiếng Anh chính xác.'}
                      </p>
                    </div>
                    {currentType === 'listen-fill' && (
                      <div className="flex items-center justify-between bg-sky-50 border border-sky-200/80 p-3 rounded-xl mb-3">
                        <div className="flex items-center gap-2 text-sky-900 text-xs font-bold">
                          <Volume2 className="w-4 h-4 text-sky-600 shrink-0 animate-pulse" />
                          <span>Âm thanh AI:</span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              if (loadingAudioId) return;
                              setLoadingAudioId(`${q.id}_normal`);
                              try {
                                const newAudio = await playTextToSpeech(q.correctText || '', 1.0, q.audioData);
                                if (newAudio && !q.audioData && typeof newAudio === 'string' && !newAudio.startsWith('blob:')) {
                                  setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, audioData: newAudio } : item));
                                }
                              } finally {
                                setLoadingAudioId(null);
                              }
                            }}
                            disabled={!q.correctText || loadingAudioId === `${q.id}_normal`}
                            className="px-3 py-1.5 bg-sky-500 hover:bg-sky-600 disabled:opacity-40 text-white font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                          >
                            <Volume2 className={`w-3.5 h-3.5 ${loadingAudioId === `${q.id}_normal` ? 'animate-spin' : ''}`} />
                            {loadingAudioId === `${q.id}_normal` ? 'Đang tạo...' : '▶ Nghe thử'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (loadingAudioId) return;
                              setLoadingAudioId(`${q.id}_slow`);
                              try {
                                const newAudio = await playTextToSpeech(q.correctText || '', 0.5, q.audioData);
                                if (newAudio && !q.audioData && typeof newAudio === 'string' && !newAudio.startsWith('blob:')) {
                                  setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, audioData: newAudio } : item));
                                }
                              } finally {
                                setLoadingAudioId(null);
                              }
                            }}
                            disabled={!q.correctText || loadingAudioId === `${q.id}_slow`}
                            className="px-2.5 py-1.5 bg-sky-100 hover:bg-sky-200 disabled:opacity-40 text-sky-700 font-bold text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                          >
                            {loadingAudioId === `${q.id}_slow` ? '⏳ Đang tạo...' : '🐢 Chậm'}
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-indigo-600">Đáp án tiếng Anh chính xác</label>
                      <input
                        type="text"
                        placeholder="Ví dụ: I would like to order a cup of tea."
                        value={q.correctText || ''}
                        onChange={(e) => {
                          const text = e.target.value;
                          const words = currentType === 'ordering'
                            ? text.split(/\s+/).map(w => w.trim().replace(/^[.,\/#!$%\^&\*;:{}=\-_`~()?]+|[.,\/#!$%\^&\*;:{}=\-_`~()?]+$/g, "")).filter(w => w !== '')
                            : [];
                          setQuizQuestions(prev => prev.map((item, idx) => {
                            if (idx === qIndex) {
                              return {
                                ...item,
                                correctText: text,
                                options: words,
                                audioData: item.correctText !== text ? undefined : item.audioData,
                              };
                            }
                            return item;
                          }));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-indigo-200 text-xs font-semibold focus:outline-none focus:border-indigo-400 bg-white text-slate-950"
                      />
                    </div>

                    {currentType === 'ordering' && (
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Các từ trong hộp xáo trộn ({(q.options || []).length} từ)
                        </label>
                        <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 rounded-xl border border-slate-100">
                          {(q.options || []).length === 0 ? (
                            <span className="text-[10px] text-slate-400 italic">Nhập đáp án tiếng Anh để tự động tạo hộp từ...</span>
                          ) : (
                            (q.options || []).map((word, wIdx) => (
                              <span key={wIdx} className="px-2.5 py-1 bg-white border border-slate-200 text-xs font-bold text-indigo-950 rounded-lg shadow-2xs">
                                {word}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {currentType === 'cloze' && (
                  <div className="space-y-3 border border-sky-100 bg-sky-50/10 rounded-xl p-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Danh sách Đáp án đúng</label>
                        <button
                          type="button"
                          onClick={() => {
                            setQuizQuestions(prev => prev.map((item, idx) => {
                              if (idx === qIndex) {
                                return {
                                  ...item,
                                  clozeAnswers: [...(item.clozeAnswers || ['']), '']
                                };
                              }
                              return item;
                            }));
                          }}
                          className="text-[10px] font-bold text-sky-600 hover:underline flex items-center gap-0.5 border-none bg-transparent cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Thêm ô trống
                        </button>
                      </div>
                      {(q.clozeAnswers || ['']).map((ans, aIndex) => (
                        <div key={aIndex} className="flex items-center gap-1.5">
                          <span className="w-5 h-5 shrink-0 bg-sky-100 text-sky-800 text-[9px] font-black rounded flex items-center justify-center">
                            [{aIndex + 1}]
                          </span>
                          <input
                            type="text"
                            placeholder={`Đáp án ô [${aIndex + 1}]...`}
                            value={ans}
                            onChange={(e) => {
                              const text = e.target.value;
                              setQuizQuestions(prev => prev.map((item, idx) => {
                                if (idx === qIndex) {
                                  const newAnswers = [...(item.clozeAnswers || [''])];
                                  newAnswers[aIndex] = text;
                                  return { ...item, clozeAnswers: newAnswers };
                                }
                                return item;
                              }));
                            }}
                            className="w-full px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold bg-white"
                          />
                          {(q.clozeAnswers || ['']).length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                setQuizQuestions(prev => prev.map((item, idx) => {
                                  if (idx === qIndex) {
                                    const newAnswers = (item.clozeAnswers || ['']).filter((_, aIdx) => aIdx !== aIndex);
                                    return { ...item, clozeAnswers: newAnswers.length > 0 ? newAnswers : [''] };
                                  }
                                  return item;
                                }));
                              }}
                              className="text-rose-500 hover:text-rose-700 font-bold text-xs p-1 cursor-pointer border-none bg-transparent"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1.5 border-t border-sky-100 pt-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Hộp từ vựng gợi ý (Options)</label>
                        <button
                          type="button"
                          onClick={() => {
                            setQuizQuestions(prev => prev.map((item, idx) => {
                              if (idx === qIndex) {
                                return { ...item, options: [...(item.options || []), ''] };
                              }
                              return item;
                            }));
                          }}
                          className="text-[10px] font-bold text-sky-600 hover:underline flex items-center gap-0.5 border-none bg-transparent cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Thêm từ gợi ý
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(q.options || []).map((opt, oIndex) => (
                          <div key={oIndex} className="flex items-center gap-1">
                            <input
                              type="text"
                              placeholder="Từ gợi ý..."
                              value={opt}
                              onChange={(e) => {
                                const text = e.target.value;
                                setQuizQuestions(prev => prev.map((item, idx) => {
                                  if (idx === qIndex) {
                                    const newOpts = [...(item.options || [])];
                                    newOpts[oIndex] = text;
                                    return { ...item, options: newOpts };
                                  }
                                  return item;
                                }));
                              }}
                              className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:border-sky-400"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setQuizQuestions(prev => prev.map((item, idx) => {
                                  if (idx === qIndex) {
                                    const newOpts = [...(item.options || [])];
                                    newOpts.splice(oIndex, 1);
                                    return { ...item, options: newOpts };
                                  }
                                  return item;
                                }));
                              }}
                              className="p-1 text-slate-400 hover:text-rose-500 rounded cursor-pointer border-none bg-transparent"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5 mt-3 pt-3 border-t border-slate-100">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Giải thích đáp án</label>
                  <textarea
                    placeholder="Giải thích chi tiết tại sao đáp án lại đúng..."
                    value={q.explanation || ''}
                    onChange={(e) => {
                      const text = e.target.value;
                      setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, explanation: text } : item));
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-sky-400 bg-slate-50 min-h-[60px]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
