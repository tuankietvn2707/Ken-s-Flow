const fs = require('fs');
let code = fs.readFileSync('src/components/StudentManagement.tsx', 'utf8');

// Fix className="... ${...} ... `}
code = code.replace(/className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br \$\{isNationalDayActive/g, 'className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNationalDayActive');
code = code.replace(/className="flex items-center gap-3 relative z-10">\s*<div className="\$\{isNationalDayActive/g, 'className="flex items-center gap-3 relative z-10">\\n            <div className={`\\${isNationalDayActive');

fs.writeFileSync('src/components/StudentManagement.tsx', code);
