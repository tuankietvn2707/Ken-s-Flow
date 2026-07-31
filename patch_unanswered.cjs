const fs = require('fs');
let code = fs.readFileSync('src/components/StudentPortal.tsx', 'utf8');

code = code.replace(
  "return val === undefined || val === null || String(val).trim() === '';",
  "return val === undefined || val === null || String(val).trim() === '' || String(val) === '-1';"
);

fs.writeFileSync('src/components/StudentPortal.tsx', code);
console.log("Patched unanswered logic in StudentPortal");
