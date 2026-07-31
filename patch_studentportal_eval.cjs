const fs = require('fs');
let code = fs.readFileSync('src/components/StudentPortal.tsx', 'utf8');

const normalizeSnippet = `
            const normalize = (str: string) => str.toLowerCase()
              .replace(/[.,\\/#!$%\\^&\\*;:{}=\\-_~()?]/g, "")
              .replace(/\\s+/g, " ")
              .trim();
`;

const targetStr = `          } else if (qType === 'cloze') {`;

const replaceStr = `          } else if (qType === 'ordering' || qType === 'listen-fill') {
            gradableCount++;
            const studentAns = String(quizAnswers[q.id] || '').trim();
            const correctAns = String(q.correctText || '').trim();
            const normalize = (str: string) => str.toLowerCase().replace(/[.,\\/#!$%\\^&\\*;:{}=\\-_~()?]/g, "").replace(/\\s+/g, " ").trim();
            if (normalize(studentAns) === normalize(correctAns)) {
              correctCount++;
            }
          } else if (qType === 'cloze') {`;

if (code.includes(targetStr)) {
  code = code.replace(targetStr, replaceStr);
  fs.writeFileSync('src/components/StudentPortal.tsx', code);
  console.log("Patched auto-grading for ordering/listen-fill");
} else {
  console.log("target string not found");
}
