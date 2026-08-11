import React, { useState, useEffect, useRef } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import { motion } from 'motion/react';

interface MonthPickerProps {
  selectedMonth: string;
  onMonthChange: (month: string) => void;
}

function MonthPicker({ selectedMonth, onMonthChange }: MonthPickerProps) {
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const [pickerYear, setPickerYear] = useState(() => parseInt(selectedMonth.split('-')[0]));

  useEffect(() => {
    if (isMonthPickerOpen) {
      setPickerYear(parseInt(selectedMonth.split('-')[0]));
    }
  }, [isMonthPickerOpen, selectedMonth]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setIsMonthPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return (
    <div className="relative shrink-0 z-50" ref={pickerRef}>
      <motion.button
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.4, duration: 0.8, ease: [0.32, 0.72, 0, 1] }}
        whileHover={{ y: -3 }}
        whileTap={{ y: 1 }}
        type="button"
        onClick={() => setIsMonthPickerOpen(!isMonthPickerOpen)}
        className={`flex items-center gap-3 border-2 rounded-2xl px-5 py-3.5 transition-all duration-100 shadow-xs ${
          isMonthPickerOpen 
            ? 'bg-indigo-600 border-indigo-700 border-b-[5px] border-b-indigo-800 text-white' 
            : 'bg-white border-slate-200 border-b-[5px] border-b-slate-300/90 text-slate-700 hover:border-indigo-300 hover:border-b-indigo-500'
        }`}
      >
        <div className={`p-1.5 rounded-xl border ${isMonthPickerOpen ? 'bg-white/20 border-white/20' : 'bg-indigo-50 border-indigo-100/60'}`}>
          <Calendar className={`w-5 h-5 ${isMonthPickerOpen ? 'text-white' : 'text-indigo-600'}`} />
        </div>
        <div className="flex flex-col text-left">
          <span className={`text-[10px] font-bold uppercase tracking-wider ${isMonthPickerOpen ? 'text-indigo-200' : 'text-slate-400'}`}>
            Filter by
          </span>
          <span className="font-bold text-sm leading-none shrink-0 mt-0.5">
            Month {selectedMonth.split('-')[1]}, {selectedMonth.split('-')[0]}
          </span>
        </div>
        <ChevronDown className={`w-5 h-5 ml-2 transition-transform duration-300 ${isMonthPickerOpen ? 'rotate-180 text-white/70' : 'text-slate-400'}`} />
      </motion.button>

      {isMonthPickerOpen && (
        <div className="absolute left-0 md:left-auto md:right-0 top-[calc(100%+0.5rem)] w-[300px] max-w-[calc(100vw-32px)] bg-white rounded-3xl shadow-[0_24px_80px_-12px_rgba(0,0,0,0.2)] border-2 border-slate-200/80 p-5 origin-top-left md:origin-top-right animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between mb-5 bg-slate-50 rounded-2xl p-2 border-2 border-slate-200/60">
            <button 
              type="button"
              onClick={() => setPickerYear(y => y - 1)} 
              className="p-2 hover:bg-white rounded-xl text-slate-500 border border-transparent hover:border-slate-200 active:translate-y-[1px] transition-all hover:shadow-xs"
            >
              <ChevronDown className="w-5 h-5 rotate-90" />
            </button>
            <span className="font-black text-slate-800 tracking-tight text-xl">{pickerYear}</span>
            <button 
              type="button"
              onClick={() => setPickerYear(y => y + 1)} 
              className="p-2 hover:bg-white rounded-xl text-slate-500 border border-transparent hover:border-slate-200 active:translate-y-[1px] transition-all hover:shadow-xs"
            >
              <ChevronDown className="w-5 h-5 -rotate-90" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {monthNames.map((name, idx) => {
              const monthStr = (idx + 1).toString().padStart(2, '0');
              const value = `${pickerYear}-${monthStr}`;
              const isSelected = selectedMonth === value;
              return (
                <button
                  key={monthStr}
                  type="button"
                  onClick={() => {
                    onMonthChange(value);
                    setIsMonthPickerOpen(false);
                  }}
                  className={`py-2.5 text-sm font-black rounded-xl border-2 transition-all duration-75 active:translate-y-[2px] ${
                    isSelected 
                      ? 'bg-indigo-600 border-indigo-700 border-b-[4px] border-b-indigo-800 text-white active:border-b-[2px]' 
                      : 'text-slate-700 bg-white hover:bg-indigo-50 hover:text-indigo-700 border-slate-200 border-b-[4px] border-b-slate-300 active:border-b-[2px]'
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100 flex justify-center">
            <button 
              type="button"
              onClick={() => {
                const now = new Date();
                onMonthChange(`${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`);
                setIsMonthPickerOpen(false);
              }}
              className="flex items-center gap-2 text-sm font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border-2 border-indigo-200 border-b-[4px] border-b-indigo-300 active:border-b-[2px] active:translate-y-[1px] px-6 py-2.5 rounded-full transition-colors"
            >
              Current Month Data
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default React.memo(MonthPicker);
