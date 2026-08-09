import React from 'react';
import { QuizQuestion } from '../../../types';
import { Edit3, Sparkles } from 'lucide-react';

interface Props {
  question: QuizQuestion;
  value: string;
  onChange: (value: string) => void;
}

export const FillBlankQuestion: React.FC<Props> = ({ value, onChange }) => {
  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <div className="flex items-center justify-between text-xs font-black text-slate-400 uppercase tracking-widest px-1">
        <span className="flex items-center gap-1.5 text-sky-700 bg-sky-50 border border-sky-200/80 px-3 py-1 rounded-xl">
          <Edit3 className="w-3.5 h-3.5 text-sky-600" />
          Nhập đáp án chính xác
        </span>
        <span className="text-[11px] text-slate-400 font-bold hidden sm:inline">Phân biệt chính tả</span>
      </div>

      <div className="relative">
        <input
          type="text"
          placeholder="Gõ từ hoặc cụm từ cần điền tại đây..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-7 py-6 rounded-[28px] border-2 border-slate-200 border-b-[6px] border-b-slate-300 text-xl sm:text-2xl md:text-3xl font-black text-center focus:outline-none focus:ring-4 focus:ring-sky-300/40 focus:border-sky-500 focus:border-b-sky-600 transition-all bg-white text-sky-950 placeholder-slate-300 shadow-sm"
          autoComplete="off"
          autoCorrect="off"
          spellCheck="false"
        />

        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="absolute right-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center font-bold text-xs transition-colors cursor-pointer border-none"
            title="Xóa chữ"
          >
            ✕
          </button>
        )}
      </div>

      <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-400">
        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
        <span>Gợi ý: Hãy kiểm tra kỹ từ chính tả tiếng Anh trước khi bấm Kiểm Tra!</span>
      </div>
    </div>
  );
};

