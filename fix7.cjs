const fs = require('fs');
let code = fs.readFileSync('src/components/ClassTracker.tsx', 'utf8');
code = code.replace(
  /className="text-3xl lg:text-4xl font-mono font-black text-slate-800 \$\{isNationalDayActive/g,
  'className={`text-3xl lg:text-4xl font-mono font-black text-slate-800 ${isNationalDayActive'
);
fs.writeFileSync('src/components/ClassTracker.tsx', code);
