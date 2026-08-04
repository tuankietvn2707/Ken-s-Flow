const fs = require('fs');
let code = fs.readFileSync('src/components/ClassTracker.tsx', 'utf8');

// The class tracker might also have broken syntax from my second script.
code = code.replace(/className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br \$\{isNationalDayActive/g, 'className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive');
code = code.replace(/className="flex items-center gap-3 relative z-10">\s*<div className="\$\{isNationalDayActive/g, 'className="flex items-center gap-3 relative z-10">\n            <div className={`\\${isNationalDayActive');
code = code.replace(/\\n/g, '\n');
code = code.replace(/} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300">/g, '} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300`}>');

fs.writeFileSync('src/components/ClassTracker.tsx', code);
