const fs = require('fs');
let code = fs.readFileSync('src/components/HomeworkManagement.tsx', 'utf8');

code = code.replace(/<\/div>\n      , document\.body\)}/g, "</div>\n      )}");
// Now we replace the correct one. The correct one is right before </AnimatePresence>
code = code.replace(/(<\/div>\s*)\)\s*\}(\s*<\/AnimatePresence>)/, "$1, document.body)}$2");

fs.writeFileSync('src/components/HomeworkManagement.tsx', code);
