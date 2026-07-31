const fs = require('fs');
let code = fs.readFileSync('src/components/StudentPortal.tsx', 'utf8');

const targetStr = `                const studentWord = String(obj[idx] || '').trim().toLowerCase();
                const correctWord = String(correctAns || '').trim().toLowerCase();
                if (studentWord === correctWord) {`;

const replaceStr = `                const studentWord = String(obj[idx] || '').trim();
                const correctWord = String(correctAns || '').trim();
                const normalize = (str: string) => str.toLowerCase().replace(/[.,\\/#!$%\\^&\\*;:{}=\\-_~()?]/g, "").replace(/\\s+/g, " ").trim();
                if (normalize(studentWord) === normalize(correctWord)) {`;

if (code.includes(targetStr)) {
  code = code.replace(targetStr, replaceStr);
  fs.writeFileSync('src/components/StudentPortal.tsx', code);
  console.log("Patched auto-grading for cloze");
} else {
  console.log("target string not found for cloze");
}
