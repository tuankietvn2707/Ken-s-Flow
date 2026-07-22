import React, { useState, useEffect, useRef } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import { motion } from 'motion/react';

interface MonthPickerProps {
  selectedMonth: string;
  onMonthChange: (month: string) => void;
}

export default function MonthPicker({ selectedMonth, onMonthChange }: MonthPickerProps) {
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
        className={`flex items-center gap-3 border rounded-full px-5 py-2.5 transition-all duration-200 ${
          isMonthPickerOpen 
            ? 'bg-neutral-900 border-neutral-900 text-white' 
            : 'bg-white border-[rgba(0,0,0,0.08)] text-[#1D1D1F] hover:bg-neutral-50 hover:border-neutral-300'
        }`}
      >
        <div className={`p-1 rounded-full ${isMonthPickerOpen ? 'bg-white/10' : 'bg-neutral-50'}`}>
          <Calendar className={`w-4 h-4 ${isMonthPickerOpen ? 'text-white' : 'text-[#0071E3]'}`} />
        </div>
        <div className="flex flex-col text-left">
          <span className="font-semibold text-xs leading-none tracking-tight">
            Month {selectedMonth.split('-')[1]}, {selectedMonth.split('-')[0]}
          </span>
        </div>
        <ChevronDown className={`w-4 h-4 ml-1 transition-transform duration-300 ${isMonthPickerOpen ? 'rotate-180 text-white/70' : 'text-neutral-400'}`} />
      </motion.button>

      {isMonthPickerOpen && (
        <div className="absolute left-0 md:left-auto md:right-0 top-[calc(100%+0.5rem)] w-[280px] max-w-[calc(100vw-32px)] bg-white rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.04)] border border-[rgba(0,0,0,0.08)] p-4 origin-top-left md:origin-top-right animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between mb-4 bg-neutral-50 rounded-xl p-1.5 border border-[rgba(0,0,0,0.04)]">
            <button 
              type="button"
              onClick={() => setPickerYear(y => y - 1)} 
              className="p-1.5 hover:bg-white rounded-lg text-neutral-500 transition-all"
            >
              <ChevronDown className="w-4 h-4 rotate-90" />
            </button>
            <span className="font-semibold text-neutral-800 tracking-tight text-sm">{pickerYear}</span>
            <button 
              type="button"
              onClick={() => setPickerYear(y => y + 1)} 
              className="p-1.5 hover:bg-white rounded-lg text-neutral-500 transition-all"
            >
              <ChevronDown className="w-4 h-4 -rotate-90" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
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
                  className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                    isSelected 
                      ? 'bg-[#0071E3] text-white' 
                      : 'text-neutral-700 bg-white hover:bg-neutral-50 border border-[rgba(0,0,0,0.08)]'
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>
          <div className="mt-4 pt-3 border-t border-neutral-100 flex justify-center">
            <button 
              type="button"
              onClick={() => {
                const now = new Date();
                onMonthChange(`${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`);
                setIsMonthPickerOpen(false);
              }}
              className="text-xs font-semibold text-[#0071E3] bg-neutral-50 hover:bg-neutral-100 px-4 py-2 rounded-full transition-colors border border-transparent"
            >
              Current Month
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
