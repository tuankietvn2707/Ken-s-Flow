import React from 'react';

interface DigitCardProps {
  BlockValue: number;
  Label: string;
  SubLabel?: string;
  AccentColor: string;
  isNationalDayTheme?: boolean;
}

export const DigitCard: React.FC<DigitCardProps> = ({
  BlockValue,
  Label,
  SubLabel,
  AccentColor,
  isNationalDayTheme = false,
}) => {
  const formattedValue = String(BlockValue).padStart(2, '0');

  return (
    <div className="flex flex-col items-center">
      <div
        className={`relative w-full aspect-4/3 sm:aspect-square max-h-32 flex items-center justify-center bg-white ${
          isNationalDayTheme
            ? 'border-4 border-red-200 border-b-[8px] border-b-[#da251d]'
            : 'border-4 border-slate-200 border-b-[8px] border-b-slate-300'
        } rounded-[24px] shadow-lg overflow-hidden group transition-transform duration-150 ease-out hover:-translate-y-1.5 active:translate-y-0 active:scale-95 cursor-pointer`}
      >
        <div className={`absolute top-0 inset-x-0 h-2.5 ${AccentColor.split(' ')[0]}`}></div>
        <span
          className={`text-4xl sm:text-5xl font-black ${
            isNationalDayTheme ? 'text-[#da251d]' : 'text-slate-900'
          } tracking-tight tabular-nums select-none font-mono`}
        >
          {formattedValue}
        </span>
        <div className="absolute top-3 right-3 w-3 h-3 bg-slate-100 rounded-full opacity-80"></div>
      </div>

      <div
        className={`mt-2 px-3 py-1 rounded-xl border-2 border-b-4 font-black text-[10px] sm:text-[11px] uppercase tracking-widest shadow-xs text-center ${AccentColor}`}
      >
        {Label}
      </div>

      {SubLabel && (
        <span
          className={`text-[10px] font-bold ${
            isNationalDayTheme ? 'text-[#ffff00] drop-shadow-xs' : 'text-emerald-100/90'
          } mt-1`}
        >
          {SubLabel}
        </span>
      )}
    </div>
  );
};
