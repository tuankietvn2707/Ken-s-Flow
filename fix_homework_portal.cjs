const fs = require('fs');
let code = fs.readFileSync('src/components/HomeworkManagement.tsx', 'utf8');

code = code.replace(/(\{\s*showAssignModal && \(\s*)(<div className="fixed inset-0)/, "{showAssignModal && createPortal($2");
code = code.replace(/(<\/div>\s*)\)\}/, "$1, document.body)}");

fs.writeFileSync('src/components/HomeworkManagement.tsx', code);
