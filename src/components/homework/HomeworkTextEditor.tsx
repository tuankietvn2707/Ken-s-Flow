import React, { useState } from 'react';
import { Sparkles, Eye, Edit3, Clipboard, Trash2, HelpCircle, FileText, Check, List, Bold, Code } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { toast } from 'sonner';

interface Props {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  minHeight?: string;
  title?: string;
}

export function HomeworkTextEditor({
  value,
  onChange,
  placeholder = 'Dán nội dung bài tập từ Gemini, Word, hoặc soạn thảo trực tiếp tại đây...',
  minHeight = 'min-h-[220px]',
  title = 'Nội dung đề bài tập (Văn bản / Formatting)',
}: Props) {
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
  const [copied, setCopied] = useState(false);

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        onChange(value ? `${value}\n\n${text}` : text);
        toast.success('Đã dán văn bản từ khay tạm thành công!');
      } else {
        toast.error('Khay tạm trống hoặc không chứa văn bản.');
      }
    } catch (err) {
      toast.info('Hãy bấm Ctrl+V (hoặc Cmd+V) trực tiếp vào ô văn bản để dán.');
    }
  };

  const handleInsertSampleGemini = () => {
    const sampleText = `## 📚 BÀI TẬP VỀ NHÀ: LUYỆN TẬP TỔNG HỢP

**Thời hạn hoàn thành:** Trước buổi học kế tiếp  
**Yêu cầu:** Học sinh trình bày chi tiết đáp án hoặc nộp câu trả lời trực tuyến.

---

### PHẦN 1: CÂU HỎI LÝ THUYẾT (In đậm keyword)
1. **Câu 1:** Trình bày khái niệm cơ bản và cho 2 ví dụ thực tế minh họa.
2. **Câu 2:** Phân biệt các trường hợp đặc biệt đã học trong buổi học vừa qua.

---

### PHẦN 2: BÀI TẬP TỰ LUẬN & TÍNH TOÁN
* **Bài 1:** Tính giá trị biểu thức sau:  
  \`A = (12 + 4) * 5 / 2\`
* **Bài 2:** Đọc đoạn văn bản sau và trả lời các câu hỏi bên dưới:
  > *"Học tập là một quá trình rèn luyện không ngừng nghỉ để hoàn thiện bản thân..."*
  * a) Nêu nội dung chính của đoạn trích.
  * b) Viết một đoạn văn ngắn (5-7 câu) thể hiện suy nghĩ của em.

---
💡 **Lưu ý từ gia sư:** Hãy kiểm tra kỹ bài làm trước khi ấn nút gửi bài!`;

    onChange(sampleText);
    toast.success('Đã chèn mẫu cấu trúc đề bài tập chuẩn Gemini!');
  };

  const handleInsertFormat = (prefix: string, suffix: string = '') => {
    onChange(`${value}\n${prefix} ${suffix}`);
  };

  return (
    <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl overflow-hidden shadow-lg transition-all">
      {/* Top Header / Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-950/90 border-b border-indigo-500/20">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600/30 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
          </div>
          <span className="text-xs md:text-sm font-bold text-slate-200">{title}</span>
        </div>

        {/* Tab Controls & Helper actions */}
        <div className="flex items-center gap-1.5 ml-auto">
          <button
            type="button"
            onClick={handlePasteFromClipboard}
            className="flex items-center gap-1 px-2.5 py-1 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 text-xs font-medium rounded-lg border border-indigo-500/30 transition-all active:scale-95"
            title="Dán từ Khay tạm"
          >
            <Clipboard className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Dán (Paste)</span>
          </button>

          <button
            type="button"
            onClick={handleInsertSampleGemini}
            className="flex items-center gap-1 px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-medium rounded-lg border border-amber-500/30 transition-all active:scale-95"
            title="Dán cấu trúc mẫu chuẩn Gemini"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Mẫu Gemini</span>
          </button>

          <div className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700/80 ml-1">
            <button
              type="button"
              onClick={() => setActiveTab('edit')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                activeTab === 'edit'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Soạn / Dán</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                activeTab === 'preview'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Xem trước ({value.length} ký tự)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Editor Toolbar (Edit mode only) */}
      {activeTab === 'edit' && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-slate-900/80 border-b border-slate-800 text-xs text-slate-400">
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-semibold text-indigo-300 flex items-center gap-1 mr-1">
              💡 Chèn nhanh:
            </span>
            <button
              type="button"
              onClick={() => handleInsertFormat('### ', 'Tiêu đề phần')}
              className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700/60 font-mono text-[11px]"
              title="Tiêu đề H3"
            >
              H3
            </button>
            <button
              type="button"
              onClick={() => handleInsertFormat('**', 'văn bản in đậm**')}
              className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700/60 font-bold text-[11px]"
              title="In đậm"
            >
              B
            </button>
            <button
              type="button"
              onClick={() => handleInsertFormat('1.', 'Câu hỏi 1')}
              className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700/60 text-[11px]"
              title="Danh sách đánh số"
            >
              1.
            </button>
            <button
              type="button"
              onClick={() => handleInsertFormat('*', 'Mục bài tập')}
              className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700/60 text-[11px]"
              title="Danh sách gạch đầu dòng"
            >
              •
            </button>
          </div>

          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1 transition-all"
            >
              <Trash2 className="w-3 h-3" />
              <span>Xoá hết</span>
            </button>
          )}
        </div>
      )}

      {/* Editor Body or Preview Body */}
      {activeTab === 'edit' ? (
        <div className="p-3 bg-slate-950/60">
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={`w-full ${minHeight} p-3 bg-slate-900/90 text-slate-100 placeholder-slate-500 rounded-xl border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm md:text-base leading-relaxed font-sans outline-hidden resize-y transition-all`}
          />
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 px-1">
            <span className="flex items-center gap-1 text-slate-400">
              <Sparkles className="w-3 h-3 text-indigo-400" />
              Bạn có thể copy trực tiếp toàn bộ kết quả tạo bởi Gemini / ChatGPT và paste vào đây.
            </span>
            <span className="font-mono text-slate-500">{value.length} ký tự</span>
          </div>
        </div>
      ) : (
        <div className="p-4 bg-slate-950/80 min-h-[220px] max-h-[450px] overflow-y-auto">
          {value.trim() ? (
            <div className="prose prose-invert max-w-none prose-p:my-2 prose-headings:text-indigo-200 prose-headings:font-bold prose-strong:text-amber-300 prose-code:text-emerald-300 prose-code:bg-slate-900 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-ul:list-disc prose-ul:ml-5 prose-ol:list-decimal prose-ol:ml-5">
              <ReactMarkdown>{value}</ReactMarkdown>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-500">
              <FileText className="w-10 h-10 mx-auto mb-2 opacity-30 text-indigo-400" />
              <p className="text-sm">Chưa có nội dung đề bài để xem trước.</p>
              <p className="text-xs text-slate-600 mt-1">Chuyển sang tab "Soạn / Dán" để dán nội dung từ Gemini.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
