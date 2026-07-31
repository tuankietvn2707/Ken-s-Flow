const fs = require('fs');
let code = fs.readFileSync('src/components/StudentPortal.tsx', 'utf8');

const targetStr = `} else if (qType === 'fill-blank' || qType === 'essay' || qType === 'audio' || qType === 'ordering') {`;

const replaceStr = `} else if (qType === 'fill-blank' || qType === 'essay' || qType === 'audio' || qType === 'ordering' || qType === 'listen-fill') {`;

if (code.includes(targetStr)) {
  code = code.replace(targetStr, replaceStr);
  fs.writeFileSync('src/components/StudentPortal.tsx', code);
  console.log("Patched quiz init in StudentPortal");
} else {
  console.log("target string not found");
}
