import React from 'react';
import { QuizQuestion } from '../../../types';

interface Props {
  question: QuizQuestion;
  value: string;
  onChange: (value: string) => void;
}

export const FillBlankQuestion: React.FC<Props> = ({ value, onChange }) => {
  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <p className="text-sm font-black text-slate-400 uppercase tracking-widest text-center mb-6">Nhập câu trả lời của bạn</p>
      <input
        type="text"
        placeholder="Gõ đáp án chính xác tại đây..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-8 py-6 rounded-3xl border-2 border-slate-200 text-xl md:text-3xl font-black text-center focus:outline-none focus:ring-4 focus:ring-sky-200/50 focus:border-sky-400 transition-all bg-slate-50/50 hover:bg-white text-sky-950 placeholder-slate-300 shadow-sm"
      />
    </div>
  );
};
