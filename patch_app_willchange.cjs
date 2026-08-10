const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

code = code.replace(/opacity-30 animate-pulse" style=\{\{ animationDuration: '4s' \}\}/, 'opacity-30 animate-pulse will-change-[opacity]" style={{ animationDuration: \'4s\' }}');

fs.writeFileSync('src/App.tsx', code);
