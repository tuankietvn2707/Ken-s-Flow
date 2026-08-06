const fs = require('fs');

let code = fs.readFileSync('src/components/HomeworkManagement.tsx', 'utf8');

if (!code.includes("import { createPortal }")) {
  code = "import { createPortal } from 'react-dom';\n" + code;
}

if (!code.includes("createPortal(")) {
  code = code.replace(
    /(\{\s*showAssignModal && \(\s*)(<div className="fixed inset-0[\s\S]*?<\/div>\s*)(<\/AnimatePresence>\s*\)\s*\})/,
    "$1createPortal($2, document.body)$3"
  );
  fs.writeFileSync('src/components/HomeworkManagement.tsx', code);
  console.log("Patched HomeworkManagement");
}
