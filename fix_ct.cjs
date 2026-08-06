const fs = require('fs');
let code = fs.readFileSync('src/components/ClassTracker.tsx', 'utf8');

code = code.replace(/<\/div>\n      \)\}/, "</div>\n        , document.body)\n      )}");

fs.writeFileSync('src/components/ClassTracker.tsx', code);
