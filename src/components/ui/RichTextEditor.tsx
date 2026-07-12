import React, { useRef, useEffect, useState } from 'react';
import { 
  Bold as BoldIcon, 
  Italic as ItalicIcon, 
  Underline as UnderlineIcon, 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  List, 
  ListOrdered, 
  Eraser, 
  Type, 
  Palette,
  Sparkles,
  Search,
  Maximize2
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: string;
  className?: string;
  fontCompact?: boolean; // simple version for inline comments
}

const FONTS = [
  { label: 'Inter (Sans)', value: 'Inter, sans-serif' },
  { label: 'Serif (Playfair)', value: '"Playfair Display", serif' },
  { label: 'Mono (JetBrains)', value: '"JetBrains Mono", monospace' }
];

const SIZES = [
  { label: 'Small', value: '2' },
  { label: 'Normal', value: '3' },
  { label: 'Large', value: '5' },
  { label: 'Huge', value: '6' }
];

const COLORS = [
  { label: 'Slate', value: '#1e293b' },
  { label: 'Indigo', value: '#4f46e5' },
  { label: 'Emerald', value: '#10b981' },
  { label: 'Rose', value: '#f43f5e' },
  { label: 'Amber', value: '#d97706' }
];

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Nhập nội dung...',
  minHeight = '140px',
  className = '',
  fontCompact = false
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const isFocusedRef = useRef(false);
  const [activeFont, setActiveFont] = useState('Inter, sans-serif');
  const [activeSize, setActiveSize] = useState('3');
  const [activeColor, setActiveColor] = useState('#1e293b');

  // Initialize and update the editable area
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      // Avoid overwriting if user is typing
      if (!isFocusedRef.current || value === '') {
        editorRef.current.innerHTML = value || '';
      }
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const executeCommand = (command: string, value: string = '') => {
    document.execCommand(command, false, value);
    handleInput();
    
    // Maintain focus
    if (editorRef.current) {
      editorRef.current.focus();
    }
  };

  const clearFormatting = () => {
    executeCommand('removeFormat');
    // Also remove any custom span or font styling
    document.execCommand('formatBlock', false, 'p');
    handleInput();
  };

  return (
    <div className={`flex flex-col border border-slate-200 hover:border-slate-300 focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-100 rounded-2xl bg-white overflow-hidden transition-all duration-300 ${className}`}>
      {/* Scrollable Toolbar for perfect mobile responsive design */}
      <div className="flex items-center justify-between bg-slate-50 border-b border-slate-100 p-2 overflow-x-auto scrollbar-none flex-nowrap shrink-0 gap-1 select-none">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none flex-nowrap">
          {/* Text Formats */}
          <button
            type="button"
            title="In đậm (Ctrl+B)"
            onClick={() => executeCommand('bold')}
            className="p-2 hover:bg-white rounded-xl text-slate-600 hover:text-slate-900 hover:shadow-xs transition-all flex items-center justify-center shrink-0"
          >
            <BoldIcon className="w-4 h-4" />
          </button>
          
          <button
            type="button"
            title="In nghiêng (Ctrl+I)"
            onClick={() => executeCommand('italic')}
            className="p-2 hover:bg-white rounded-xl text-slate-600 hover:text-slate-900 hover:shadow-xs transition-all flex items-center justify-center shrink-0"
          >
            <ItalicIcon className="w-4 h-4" />
          </button>
          
          <button
            type="button"
            title="Gạch chân (Ctrl+U)"
            onClick={() => executeCommand('underline')}
            className="p-2 hover:bg-white rounded-xl text-slate-600 hover:text-slate-900 hover:shadow-xs transition-all flex items-center justify-center shrink-0"
          >
            <UnderlineIcon className="w-4 h-4" />
          </button>

          <div className="h-6 w-[1px] bg-slate-200 mx-1 shrink-0" />

          {/* Alignment */}
          <button
            type="button"
            title="Căn lề trái"
            onClick={() => executeCommand('justifyLeft')}
            className="p-2 hover:bg-white rounded-xl text-slate-600 hover:text-slate-900 hover:shadow-xs transition-all flex items-center justify-center shrink-0"
          >
            <AlignLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            title="Căn giữa"
            onClick={() => executeCommand('justifyCenter')}
            className="p-2 hover:bg-white rounded-xl text-slate-600 hover:text-slate-900 hover:shadow-xs transition-all flex items-center justify-center shrink-0"
          >
            <AlignCenter className="w-4 h-4" />
          </button>

          <button
            type="button"
            title="Căn lề phải"
            onClick={() => executeCommand('justifyRight')}
            className="p-2 hover:bg-white rounded-xl text-slate-600 hover:text-slate-900 hover:shadow-xs transition-all flex items-center justify-center shrink-0"
          >
            <AlignRight className="w-4 h-4" />
          </button>

          <div className="h-6 w-[1px] bg-slate-200 mx-1 shrink-0" />

          {/* Lists */}
          <button
            type="button"
            title="Danh sách dấu chấm"
            onClick={() => executeCommand('insertUnorderedList')}
            className="p-2 hover:bg-white rounded-xl text-slate-600 hover:text-slate-900 hover:shadow-xs transition-all flex items-center justify-center shrink-0"
          >
            <List className="w-4 h-4" />
          </button>

          <button
            type="button"
            title="Danh sách số"
            onClick={() => executeCommand('insertOrderedList')}
            className="p-2 hover:bg-white rounded-xl text-slate-600 hover:text-slate-900 hover:shadow-xs transition-all flex items-center justify-center shrink-0"
          >
            <ListOrdered className="w-4 h-4" />
          </button>

          <div className="h-6 w-[1px] bg-slate-200 mx-1 shrink-0" />

          {!fontCompact && (
            <>
              {/* Fonts Selection */}
              <div className="flex items-center gap-1 border border-slate-200/50 rounded-xl px-2 py-1 bg-white shrink-0">
                <Type className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={activeFont}
                  onChange={(e) => {
                    setActiveFont(e.target.value);
                    executeCommand('fontName', e.target.value);
                  }}
                  className="text-xs font-bold text-slate-700 bg-transparent border-none focus:outline-none focus:ring-0 cursor-pointer pr-1"
                >
                  {FONTS.map(f => (
                    <option key={f.value} value={f.value}>{f.label}</option>
                  ))}
                </select>
              </div>

              {/* Sizes Selection */}
              <div className="flex items-center gap-1 border border-slate-200/50 rounded-xl px-2 py-1 bg-white shrink-0">
                <span className="text-[10px] font-black text-slate-400 tracking-tight">Size</span>
                <select
                  value={activeSize}
                  onChange={(e) => {
                    setActiveSize(e.target.value);
                    executeCommand('fontSize', e.target.value);
                  }}
                  className="text-xs font-bold text-slate-700 bg-transparent border-none focus:outline-none focus:ring-0 cursor-pointer pr-1"
                >
                  {SIZES.map(s => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>

              {/* Color Selection */}
              <div className="flex items-center gap-1 border border-slate-200/50 rounded-xl px-2 py-1 bg-white shrink-0">
                <Palette className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={activeColor}
                  onChange={(e) => {
                    setActiveColor(e.target.value);
                    executeCommand('foreColor', e.target.value);
                  }}
                  className="text-xs font-bold text-slate-700 bg-transparent border-none focus:outline-none focus:ring-0 cursor-pointer pr-1"
                >
                  {COLORS.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>

              <div className="h-6 w-[1px] bg-slate-200 mx-1 shrink-0" />
            </>
          )}

          {/* Erase format */}
          <button
            type="button"
            title="Xóa định dạng"
            onClick={clearFormatting}
            className="p-2 hover:bg-white rounded-xl text-rose-500 hover:text-rose-700 hover:shadow-xs transition-all flex items-center justify-center shrink-0"
          >
            <Eraser className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Editable Canvas */}
      <div className="relative flex-1 flex flex-col">
        <div
          ref={editorRef}
          contentEditable
          onInput={handleInput}
          onFocus={() => { isFocusedRef.current = true; }}
          onBlur={() => { isFocusedRef.current = false; }}
          style={{ minHeight }}
          className="rich-text-content w-full p-4 text-sm font-medium focus:outline-none overflow-y-auto whitespace-pre-wrap leading-relaxed text-slate-800 text-left cursor-text"
        />
        {/* Pseudo placeholder */}
        {(!value || value === '<br>' || value === '') && (
          <div className="absolute top-4 left-4 text-slate-400 text-sm font-medium pointer-events-none select-none">
            {placeholder}
          </div>
        )}
      </div>
    </div>
  );
}
