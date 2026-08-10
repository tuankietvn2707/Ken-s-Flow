const fs = require('fs');
let code = fs.readFileSync('src/components/dashboard/Fireworks.tsx', 'utf-8');
code = code.replace(/const ts = timestamp \|\| performance.now\(\);\n\s*\/\/ Clean canvas completely every frame/g, '// Clean canvas completely every frame');
fs.writeFileSync('src/components/dashboard/Fireworks.tsx', code);
