import React, { useState, useEffect, useRef } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import { motion } from 'motion/react';

interface MonthPickerProps {
  selectedMonth: string;
  onMonthChange: (month: string) => void;
  isTetTheme?: boolean;
}

function MonthPicker({ selectedMonth, onMonthChange, isTetTheme = false }: MonthPickerProps) {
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

  const monthNames = isTetTheme
    ? ['Thg 1', 'Thg 2', 'Thg 3', 'Thg 4', 'Thg 5', 'Thg 6', 'Thg 7', 'Thg 8', 'Thg 9', 'Thg 10', 'Thg 11', 'Thg 12']
    : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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
        className={`flex items-center gap-3 border-2 rounded-2xl px-5 py-3.5 transition-all duration-100 shadow-xs cursor-pointer ${
          isTetTheme
            ? isMonthPickerOpen
              ? 'bg-gradient-to-r from-[#aa291c] to-[#c32b19] border-[#831910] border-b-[5px] border-b-[#6f120b] text-[#fff6d6]'
              : 'bg-[#fffdf6] border-[#efc890] border-b-[5px] border-b-[#d4a359] text-[#7c291b] hover:bg-[#fff3d6] hover:border-[#d99b44]'
            : isMonthPickerOpen 
              ? 'bg-indigo-600 border-indigo-700 border-b-[5px] border-b-indigo-800 text-white' 
              : 'bg-white border-slate-200 border-b-[5px] border-b-slate-300/90 text-slate-700 hover:border-indigo-300 hover:border-b-indigo-500'
        }`}
      >
        <div
          className={`p-1.5 rounded-xl border ${
            isTetTheme
              ? isMonthPickerOpen
                ? 'bg-[#ffe399]/20 border-[#ffe399]/35'
                : 'bg-[#ffe9ba] border-[#f4c676]'
              : isMonthPickerOpen
                ? 'bg-white/20 border-white/20'
                : 'bg-indigo-50 border-indigo-100/60'
          }`}
        >
          <Calendar
            className={`w-5 h-5 ${
              isTetTheme
                ? isMonthPickerOpen
                  ? 'text-[#ffe399]'
                  : 'text-[#aa291c]'
                : isMonthPickerOpen
                  ? 'text-white'
                  : 'text-indigo-600'
            }`}
          />
        </div>
        <div className="flex flex-col text-left">
          <span
            className={`text-[10px] font-bold uppercase tracking-wider ${
              isTetTheme
                ? isMonthPickerOpen
                  ? 'text-[#ffe399]'
                  : 'text-[#a2623a]'
                : isMonthPickerOpen
                  ? 'text-indigo-200'
                  : 'text-slate-400'
            }`}
          >
            {isTetTheme ? 'Lọc theo tháng' : 'Filter by'}
          </span>
          <span className="font-bold text-sm leading-none shrink-0 mt-0.5">
            {isTetTheme
              ? `Tháng ${selectedMonth.split('-')[1]}, ${selectedMonth.split('-')[0]}`
              : `Month ${selectedMonth.split('-')[1]}, ${selectedMonth.split('-')[0]}`}
          </span>
        </div>
        <ChevronDown
          className={`w-5 h-5 ml-2 transition-transform duration-300 ${
            isMonthPickerOpen
              ? isTetTheme
                ? 'rotate-180 text-[#ffe399]'
                : 'rotate-180 text-white/70'
              : isTetTheme
                ? 'text-[#aa291c]'
                : 'text-slate-400'
          }`}
        />
      </motion.button>

      {isMonthPickerOpen && (
        <div
          className={`absolute left-0 md:left-auto md:right-0 top-[calc(100%+0.5rem)] w-[300px] max-w-[calc(100vw-32px)] rounded-3xl p-5 origin-top-left md:origin-top-right animate-in fade-in zoom-in-95 duration-200 ${
            isTetTheme
              ? 'bg-[#fffdf6] shadow-[0_24px_80px_-12px_rgba(153,41,19,0.22)] border-2 border-[#e7c07c]'
              : 'bg-white shadow-[0_24px_80px_-12px_rgba(0,0,0,0.2)] border-2 border-slate-200/80'
          }`}
        >
          <div
            className={`flex items-center justify-between mb-5 rounded-2xl p-2 border-2 ${
              isTetTheme
                ? 'bg-[#fff3d6] border-[#f0ce8c]'
                : 'bg-slate-50 border-slate-200/60'
            }`}
          >
            <button 
              type="button"
              onClick={() => setPickerYear(y => y - 1)} 
              className={`p-2 rounded-xl border border-transparent active:translate-y-[1px] transition-all hover:shadow-xs cursor-pointer ${
                isTetTheme
                  ? 'text-[#8c3020] hover:bg-[#fffdf6] hover:border-[#efc890]'
                  : 'text-slate-500 hover:bg-white hover:border-slate-200'
              }`}
            >
              <ChevronDown className="w-5 h-5 rotate-90" />
            </button>
            <span className={`font-black tracking-tight text-xl ${isTetTheme ? 'text-[#8c1d13]' : 'text-slate-800'}`}>
              {pickerYear}
            </span>
            <button 
              type="button"
              onClick={() => setPickerYear(y => y + 1)} 
              className={`p-2 rounded-xl border border-transparent active:translate-y-[1px] transition-all hover:shadow-xs cursor-pointer ${
                isTetTheme
                  ? 'text-[#8c3020] hover:bg-[#fffdf6] hover:border-[#efc890]'
                  : 'text-slate-500 hover:bg-white hover:border-slate-200'
              }`}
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
                  className={`py-2.5 text-sm font-black rounded-xl border-2 transition-all duration-75 active:translate-y-[2px] cursor-pointer ${
                    isTetTheme
                      ? isSelected
                        ? 'bg-gradient-to-b from-[#c32b19] to-[#aa291c] border-[#831910] border-b-[4px] border-b-[#6f120b] text-[#fff6d6] active:border-b-[2px]'
                        : 'text-[#6e3322] bg-[#fffef9] hover:bg-[#fff1cc] hover:text-[#991f14] border-[#ecd0a2] border-b-[4px] border-b-[#d8b170] active:border-b-[2px]'
                      : isSelected 
                        ? 'bg-indigo-600 border-indigo-700 border-b-[4px] border-b-indigo-800 text-white active:border-b-[2px]' 
                        : 'text-slate-700 bg-white hover:bg-indigo-50 hover:text-indigo-700 border-slate-200 border-b-[4px] border-b-slate-300 active:border-b-[2px]'
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>
          <div className={`mt-5 pt-4 border-t flex justify-center ${isTetTheme ? 'border-[#f1dab2]' : 'border-slate-100'}`}>
            <button 
              type="button"
              onClick={() => {
                const now = new Date();
                onMonthChange(`${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`);
                setIsMonthPickerOpen(false);
              }}
              className={`flex items-center gap-2 text-sm font-black border-2 border-b-[4px] active:border-b-[2px] active:translate-y-[1px] px-6 py-2.5 rounded-full transition-colors cursor-pointer ${
                isTetTheme
                  ? 'text-[#146554] bg-[#e6f5ec] hover:bg-[#d4eedf] border-[#a8d8be] border-b-[#7ec29f]'
                  : 'text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border-indigo-200 border-b-indigo-300'
              }`}
            >
              {isTetTheme ? 'Tháng hiện tại' : 'Current Month Data'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default React.memo(MonthPicker);
