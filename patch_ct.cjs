const fs = require('fs');
let code = fs.readFileSync('src/components/ClassTracker.tsx', 'utf8');

// Replace Add Button
code = code.replace(
  `className="flex items-center gap-2 text-white font-black h-12 px-6 rounded-2xl bg-sky-500 hover:bg-sky-400 border-2 border-sky-600 border-b-[6px] border-b-sky-700 active:border-b-[2px] active:translate-y-[4px] shadow-[0_4px_12px_rgba(14,165,233,0.15)] hover:shadow-[0_8px_20px_rgba(14,165,233,0.3)] transition-all duration-75 select-none shrink-0"`,
  `className={\`flex items-center gap-2 \${isNationalDayActive ? 'text-[#ffff00] bg-[#da251d] hover:bg-[#eb2d25] border-[#b01e18] border-b-[#8a1713] shadow-[#da251d]/20' : 'text-white bg-sky-500 hover:bg-sky-400 border-sky-600 border-b-sky-700 shadow-sky-500/15'} font-black h-12 px-6 rounded-2xl border-2 border-b-[6px] active:border-b-[2px] active:translate-y-[4px] transition-all duration-75 select-none shrink-0\`}`
);

// We need to carefully replace the styles in the cards.
// Card 1 (sky)
code = code.replace(
  /hover:border-sky-400 hover:border-b-sky-500 hover:shadow-\[0_20px_40px_-10px_rgba\(56,189,248,0.25\)\]/g,
  `\${isNationalDayActive ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]' : 'hover:border-sky-400 hover:border-b-sky-500 hover:shadow-[0_20px_40px_-10px_rgba(56,189,248,0.25)]'}`
);
code = code.replace(
  /from-sky-200\/50 to-sky-100\/10/g,
  `\${isNationalDayActive ? 'from-red-200/50 to-red-100/10' : 'from-sky-200/50 to-sky-100/10'}`
);
code = code.replace(
  /bg-gradient-to-br from-sky-400 to-sky-500 p-3 rounded-2xl text-white border-2 border-sky-300\/40 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-sky-500\/30/g,
  `\${isNationalDayActive ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30' : 'bg-gradient-to-br from-sky-400 to-sky-500 text-white border-sky-300/40 group-hover:shadow-sky-500/30'} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110`
);
code = code.replace(
  /text-sky-600\/90 group-hover:text-sky-700/g,
  `\${isNationalDayActive ? 'text-[#da251d] group-hover:text-[#b01e18]' : 'text-sky-600/90 group-hover:text-sky-700'}`
);
code = code.replace(
  /text-sky-700 font-extrabold bg-sky-50 group-hover:bg-sky-100\/90 group-hover:scale-105 px-2.5 py-1 rounded-xl border-2 border-sky-100/g,
  `\${isNationalDayActive ? 'text-[#da251d] bg-red-50 group-hover:bg-red-100/90 border-red-100' : 'text-sky-700 bg-sky-50 group-hover:bg-sky-100/90 border-sky-100'} font-extrabold group-hover:scale-105 px-2.5 py-1 rounded-xl border-2`
);
code = code.replace(
  /text-slate-800 group-hover:text-sky-600/g,
  `text-slate-800 \${isNationalDayActive ? 'group-hover:text-[#da251d]' : 'group-hover:text-sky-600'}`
);


// Card 2 (emerald)
code = code.replace(
  /hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-\[0_20px_40px_-10px_rgba\(52,211,153,0.25\)\]/g,
  `\${isNationalDayActive ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]' : 'hover:border-emerald-400 hover:border-b-emerald-500 hover:shadow-[0_20px_40px_-10px_rgba(52,211,153,0.25)]'}`
);
code = code.replace(
  /from-emerald-200\/50 to-emerald-100\/10/g,
  `\${isNationalDayActive ? 'from-yellow-200/50 to-yellow-100/10' : 'from-emerald-200/50 to-emerald-100/10'}`
);
code = code.replace(
  /bg-gradient-to-br from-emerald-400 to-emerald-500 p-3 rounded-2xl text-white border-2 border-emerald-300\/40 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-emerald-500\/30/g,
  `\${isNationalDayActive ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30' : 'bg-gradient-to-br from-emerald-400 to-emerald-500 text-white border-emerald-300/40 group-hover:shadow-emerald-500/30'} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110`
);
code = code.replace(
  /text-emerald-600\/90 group-hover:text-emerald-700/g,
  `\${isNationalDayActive ? 'text-[#e5a800] group-hover:text-[#d39e00]' : 'text-emerald-600/90 group-hover:text-emerald-700'}`
);
code = code.replace(
  /text-emerald-700 font-extrabold bg-emerald-50 group-hover:bg-emerald-100\/90 group-hover:scale-105 px-2.5 py-1 rounded-xl border-2 border-emerald-100/g,
  `\${isNationalDayActive ? 'text-[#d39e00] bg-yellow-50 group-hover:bg-yellow-100/90 border-yellow-100' : 'text-emerald-700 bg-emerald-50 group-hover:bg-emerald-100/90 border-emerald-100'} font-extrabold group-hover:scale-105 px-2.5 py-1 rounded-xl border-2`
);
code = code.replace(
  /text-slate-800 group-hover:text-emerald-600/g,
  `text-slate-800 \${isNationalDayActive ? 'group-hover:text-[#e5a800]' : 'group-hover:text-emerald-600'}`
);


// Card 3 (amber)
code = code.replace(
  /hover:border-amber-400 hover:border-b-amber-500 hover:shadow-\[0_20px_40px_-10px_rgba\(251,191,36,0.25\)\]/g,
  `\${isNationalDayActive ? 'hover:border-[#da251d] hover:border-b-[#b01e18] hover:shadow-[0_20px_40px_-10px_rgba(218,37,29,0.25)]' : 'hover:border-amber-400 hover:border-b-amber-500 hover:shadow-[0_20px_40px_-10px_rgba(251,191,36,0.25)]'}`
);
code = code.replace(
  /from-amber-200\/50 to-amber-100\/10/g,
  `\${isNationalDayActive ? 'from-red-200/50 to-red-100/10' : 'from-amber-200/50 to-amber-100/10'}`
);
code = code.replace(
  /bg-gradient-to-br from-amber-400 to-amber-500 p-3 rounded-2xl text-white border-2 border-amber-300\/40 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-amber-500\/30/g,
  `\${isNationalDayActive ? 'bg-gradient-to-br from-[#da251d] to-[#b01e18] text-[#ffff00] border-[#da251d]/40 group-hover:shadow-[#da251d]/30' : 'bg-gradient-to-br from-amber-400 to-amber-500 text-white border-amber-300/40 group-hover:shadow-amber-500/30'} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110`
);
code = code.replace(
  /text-amber-600\/90 group-hover:text-amber-700/g,
  `\${isNationalDayActive ? 'text-[#da251d] group-hover:text-[#b01e18]' : 'text-amber-600/90 group-hover:text-amber-700'}`
);
code = code.replace(
  /text-amber-700 font-extrabold bg-amber-50 group-hover:bg-amber-100\/90 group-hover:scale-105 px-2.5 py-1 rounded-xl border-2 border-amber-100/g,
  `\${isNationalDayActive ? 'text-[#da251d] bg-red-50 group-hover:bg-red-100/90 border-red-100' : 'text-amber-700 bg-amber-50 group-hover:bg-amber-100/90 border-amber-100'} font-extrabold group-hover:scale-105 px-2.5 py-1 rounded-xl border-2`
);
code = code.replace(
  /text-slate-800 group-hover:text-amber-600/g,
  `text-slate-800 \${isNationalDayActive ? 'group-hover:text-[#da251d]' : 'group-hover:text-amber-600'}`
);


// Card 4 (indigo)
code = code.replace(
  /hover:border-indigo-400 hover:border-b-indigo-500 hover:shadow-\[0_20px_40px_-10px_rgba\(99,102,241,0.25\)\]/g,
  `\${isNationalDayActive ? 'hover:border-[#ffc107] hover:border-b-[#ffb300] hover:shadow-[0_20px_40px_-10px_rgba(255,193,7,0.25)]' : 'hover:border-indigo-400 hover:border-b-indigo-500 hover:shadow-[0_20px_40px_-10px_rgba(99,102,241,0.25)]'}`
);
code = code.replace(
  /from-indigo-200\/50 to-indigo-100\/10/g,
  `\${isNationalDayActive ? 'from-yellow-200/50 to-yellow-100/10' : 'from-indigo-200/50 to-indigo-100/10'}`
);
code = code.replace(
  /bg-gradient-to-br from-indigo-400 to-indigo-500 p-3 rounded-2xl text-white border-2 border-indigo-300\/40 group-hover:rotate-6 group-hover:scale-110 group-hover:shadow-indigo-500\/30/g,
  `\${isNationalDayActive ? 'bg-gradient-to-br from-[#ffc107] to-[#ffb300] text-[#da251d] border-[#ffc107]/40 group-hover:shadow-[#ffc107]/30' : 'bg-gradient-to-br from-indigo-400 to-indigo-500 text-white border-indigo-300/40 group-hover:shadow-indigo-500/30'} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110`
);
code = code.replace(
  /text-indigo-600\/90 group-hover:text-indigo-700/g,
  `\${isNationalDayActive ? 'text-[#e5a800] group-hover:text-[#d39e00]' : 'text-indigo-600/90 group-hover:text-indigo-700'}`
);
code = code.replace(
  /text-indigo-700 font-extrabold bg-indigo-50 group-hover:bg-indigo-100\/90 group-hover:scale-105 px-2.5 py-1 rounded-xl border-2 border-indigo-100/g,
  `\${isNationalDayActive ? 'text-[#d39e00] bg-yellow-50 group-hover:bg-yellow-100/90 border-yellow-100' : 'text-indigo-700 bg-indigo-50 group-hover:bg-indigo-100/90 border-indigo-100'} font-extrabold group-hover:scale-105 px-2.5 py-1 rounded-xl border-2`
);
code = code.replace(
  /text-slate-800 group-hover:text-indigo-600/g,
  `text-slate-800 \${isNationalDayActive ? 'group-hover:text-[#e5a800]' : 'group-hover:text-indigo-600'}`
);


// Convert classNames on those items to template literals if they aren't already!
// Card wrapper classNames:
code = code.replace(
  /className="group bg-white border-2 border-slate-200 border-b-\[8px\] border-b-slate-300 shadow-\[0_4px_12px_rgba\(0,0,0,0.03\)\] \${isNationalDayActive/g,
  `className={\`group bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300 shadow-[0_4px_12px_rgba(0,0,0,0.03)] \${isNationalDayActive`
);

code = code.replace(
  /0\.25\)\]'} transition-shadow transition-colors duration-300 rounded-\[24px\] p-6 flex flex-col justify-between min-h-\[140px\] overflow-hidden relative cursor-pointer"/g,
  `0.25)]'} transition-shadow transition-colors duration-300 rounded-[24px] p-6 flex flex-col justify-between min-h-[140px] overflow-hidden relative cursor-pointer\`}`
);

// Gradient glow classNames:
code = code.replace(
  /className="absolute top-0 right-0 w-32 h-32 \${isNationalDayActive/g,
  `className={\`absolute top-0 right-0 w-32 h-32 \${isNationalDayActive`
);
code = code.replace(
  /0\/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg"/g,
  `0/10'} rounded-full -mr-8 -mt-8 transition-all duration-500 group-hover:scale-125 group-hover:opacity-80 pointer-events-none blur-lg\`}`
);

// Text colors inside cards:
code = code.replace(
  /className="text-xs font-black \${isNationalDayActive/g,
  `className={\`text-xs font-black \${isNationalDayActive`
);
code = code.replace(
  /700'} uppercase tracking-widest font-mono transition-colors"/g,
  `700'} uppercase tracking-widest font-mono transition-colors\`}`
);

code = code.replace(
  /className="text-xs \${isNationalDayActive/g,
  `className={\`text-xs \${isNationalDayActive`
);
code = code.replace(
  / border-2 transition-all duration-300"/g,
  ` border-2 transition-all duration-300\`}`
);
code = code.replace(
  /className="text-4xl font-black text-slate-800 \${isNationalDayActive/g,
  `className={\`text-4xl font-black text-slate-800 \${isNationalDayActive`
);
code = code.replace(
  /600'} tracking-tight transition-colors duration-300"/g,
  `600'} tracking-tight transition-colors duration-300\`}`
);


fs.writeFileSync('src/components/ClassTracker.tsx', code);
