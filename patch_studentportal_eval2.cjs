const fs = require('fs');
let code = fs.readFileSync('src/components/StudentPortal.tsx', 'utf8');

const targetStr = `          } else if (qType === 'fill-blank') {
            gradableCount++;
            const studentAns = String(quizAnswers[q.id] || '').trim().toLowerCase();
            const correctAns = String(q.correctText || '').trim().toLowerCase();
            if (studentAns === correctAns) {
              correctCount++;
            }`;

const replaceStr = `          } else if (qType === 'fill-blank') {
            gradableCount++;
            const studentAns = String(quizAnswers[q.id] || '').trim();
            const correctAns = String(q.correctText || '').trim();
            const normalize = (str: string) => str.toLowerCase().replace(/[.,\\/#!$%\\^&\\*;:{}=\\-_~()?]/g, "").replace(/\\s+/g, " ").trim();
            if (normalize(studentAns) === normalize(correctAns)) {
              correctCount++;
            }`;

if (code.includes(targetStr)) {
  code = code.replace(targetStr, replaceStr);
  fs.writeFileSync('src/components/StudentPortal.tsx', code);
  console.log("Patched auto-grading for fill-blank");
} else {
  console.log("target string not found for fill-blank");
}
