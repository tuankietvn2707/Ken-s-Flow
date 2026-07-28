const fs = require('fs');
let content = fs.readFileSync('src/components/HomeworkManagement.tsx', 'utf-8');

content = content.replace(
  /<div className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:bg-slate-50 transition-colors relative">/g,
  `<div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:bg-slate-50 transition-colors relative group">`
);

content = content.replace(
  /<div className="text-slate-400 font-medium text-sm flex flex-col items-center gap-1">\s*<Upload className="w-5 h-5 mb-1" \/>\s*Attach PDF\/Word\/Image\s*<\/div>/g,
  `<div className="text-slate-400 font-medium text-sm flex flex-col items-center gap-2">
                          <Upload className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform text-slate-300 group-hover:text-sky-500" />
                          <span className="group-hover:text-sky-700 transition-colors font-bold">Kéo thả file đính kèm vào đây</span>
                          <span className="text-xs font-semibold text-slate-400">hoặc bấm để chọn (PDF, Word, Ảnh)</span>
                        </div>`
);

fs.writeFileSync('src/components/HomeworkManagement.tsx', content);
