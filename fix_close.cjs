const fs = require('fs');
let code = fs.readFileSync('src/components/ClassTracker.tsx', 'utf8');

// I need to add onCloseArchiveModal logic to reset isArchiveLoaded
code = code.replace(/<button onClick=\{onCloseArchiveModal\} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors">/, `<button onClick={() => { onCloseArchiveModal(); setIsArchiveLoaded(false); }} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer border-none bg-transparent">`);

code = code.replace(/onClick=\{onCloseArchiveModal\}/g, `onClick={() => { if(onCloseArchiveModal) onCloseArchiveModal(); setIsArchiveLoaded(false); }}`);

fs.writeFileSync('src/components/ClassTracker.tsx', code);
