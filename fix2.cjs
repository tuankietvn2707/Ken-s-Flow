const fs = require('fs');
let code = fs.readFileSync('src/components/StudentManagement.tsx', 'utf8');

// Fix \n string literals
code = code.replace(/\\n/g, '\n');

// Fix missing closing tick for the div classes
code = code.replace(/} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300">/g, '} p-3 rounded-2xl border-2 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300`}>');

fs.writeFileSync('src/components/StudentManagement.tsx', code);
