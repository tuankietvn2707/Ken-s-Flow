import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Copy, Check, Download, FileText, Sparkles, Eye, Maximize2, Minimize2 } from 'lucide-react';
import { toast } from 'sonner';

interface Props {
  content: string;
  title?: string;
  showActions?: boolean;
  className?: string;
  compact?: boolean;
}

export function FormattedHomeworkViewer({
  content,
  title,
  showActions = true,
  className = '',
  compact = false,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>('base');

  if (!content) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast.success('Đã sao chép nội dung đề bài vào clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error('Không thể sao chép tự động. Bạn hãy bôi đen và copy thủ công.');
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title || 'De_bai_tap'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Đã tải xuống file đề bài (.txt)');
  };

  const fontSizeClass = {
    sm: 'text-xs md:text-sm leading-relaxed',
    base: 'text-sm md:text-base leading-relaxed',
    lg: 'text-base md:text-lg leading-relaxed',
  }[fontSize];

  return (
    <div
      className={`bg-gradient-to-br from-slate-900 via-slate-850 to-indigo-950 text-slate-100 rounded-2xl border border-indigo-500/30 shadow-xl overflow-hidden transition-all ${
        isExpanded ? 'fixed inset-4 z-[100000] flex flex-col m-0 max-h-none' : ''
      } ${className}`}
    >
      {/* Header toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-900/90 border-b border-indigo-500/20 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
            <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
          </div>
          <div>
            <h4 className="text-xs md:text-sm font-bold text-white flex items-center gap-1.5">
              {title || 'Nội dung đề bài tập'}
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 font-semibold">
                Gemini / Format Text
              </span>
            </h4>
            <p className="text-[11px] text-slate-400">Giữ nguyên định dạng tiêu đề, danh sách, in đậm & bảng</p>
          </div>
        </div>

        {showActions && (
          <div className="flex items-center gap-1.5 ml-auto">
            {/* Font size toggles */}
            <div className="hidden sm:flex items-center bg-slate-800/80 rounded-lg p-0.5 border border-slate-700/60 text-xs">
              <button
                onClick={() => setFontSize('sm')}
                className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all ${
                  fontSize === 'sm' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
                title="Cỡ chữ nhỏ"
              >
                A-
              </button>
              <button
                onClick={() => setFontSize('base')}
                className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all ${
                  fontSize === 'base' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
                title="Cỡ chữ chuẩn"
              >
                A
              </button>
              <button
                onClick={() => setFontSize('lg')}
                className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all ${
                  fontSize === 'lg' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
                title="Cỡ chữ lớn"
              >
                A+
              </button>
            </div>

            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600/80 hover:bg-indigo-600 text-white text-xs font-semibold rounded-xl border border-indigo-400/40 transition-all shadow-xs active:scale-95"
              title="Sao chép toàn bộ nội dung"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span className="text-emerald-200">Đã chép</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy đề bài</span>
                </>
              )}
            </button>

            <button
              onClick={handleDownloadTxt}
              className="p-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700/60 transition-all"
              title="Tải về tệp tóm tắt (.txt)"
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700/60 transition-all"
              title={isExpanded ? 'Thu nhỏ' : 'Toàn màn hình'}
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>

      {/* Content Render Body */}
      <div
        className={`p-4 md:p-6 overflow-y-auto ${fontSizeClass} ${
          compact ? 'max-h-[300px]' : isExpanded ? 'flex-1' : 'max-h-[550px]'
        }`}
      >
        <div className="prose prose-invert max-w-none prose-p:my-2 prose-headings:text-indigo-200 prose-headings:font-bold prose-headings:mt-4 prose-headings:mb-2 prose-strong:text-amber-300 prose-strong:font-bold prose-code:text-emerald-300 prose-code:bg-slate-950 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-pre:bg-slate-950 prose-pre:border prose-pre:border-slate-800 prose-ul:list-disc prose-ul:ml-5 prose-ol:list-decimal prose-ol:ml-5 prose-li:my-1 prose-table:border-collapse prose-table:w-full prose-td:border prose-td:border-slate-700 prose-td:p-2 prose-th:border prose-th:border-slate-700 prose-th:p-2 prose-th:bg-slate-800/60 prose-blockquote:border-l-4 prose-blockquote:border-indigo-400 prose-blockquote:pl-3 prose-blockquote:italic prose-blockquote:text-slate-300">
          <ReactMarkdown>{content}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
