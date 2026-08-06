const fs = require('fs');
let code = fs.readFileSync('src/components/ClassTracker.tsx', 'utf8');

if (!code.includes("import { createPortal }")) {
  code = code.replace("import { motion, AnimatePresence } from 'motion/react';", "import { motion, AnimatePresence } from 'motion/react';\nimport { createPortal } from 'react-dom';");
}

// Wrap the {isFormOpen && ( ... )} inside createPortal if not already
if (!code.includes("createPortal(")) {
  code = code.replace(
    /(\{\s*isFormOpen && \(\s*)(<div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">[\s\S]*?<\/div>\s*\)\s*\})/,
    "$1createPortal(\n          $2,\n          document.body\n        )"
  );
}

fs.writeFileSync('src/components/ClassTracker.tsx', code);
