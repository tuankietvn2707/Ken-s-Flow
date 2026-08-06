const fs = require('fs');

let code = fs.readFileSync('src/components/ThemeSettingsModal.tsx', 'utf8');

if (!code.includes("import { createPortal }")) {
  code = "import { createPortal } from 'react-dom';\n" + code;
}

if (!code.includes("createPortal(")) {
  code = code.replace(
    /(return\s*\(\s*<AnimatePresence>\s*)(<div\s*className="fixed inset-0[\s\S]*?<\/div>\s*)(<\/AnimatePresence>\s*\);)/,
    "$1{createPortal($2, document.body)}$3"
  );
  fs.writeFileSync('src/components/ThemeSettingsModal.tsx', code);
  console.log("Patched ThemeSettingsModal");
}
