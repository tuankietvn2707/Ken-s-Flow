const fs = require('fs');
let code = fs.readFileSync('src/components/student-portal/DuolingoQuiz.tsx', 'utf8');

code = code.replace(
  "const currentTextValue = quizAnswers[currentQuestion?.id] === -1 ? '' : (quizAnswers[currentQuestion?.id] || '');",
  "const currentTextValue = String(quizAnswers[currentQuestion?.id]) === '-1' ? '' : (quizAnswers[currentQuestion?.id] || '');"
);

fs.writeFileSync('src/components/student-portal/DuolingoQuiz.tsx', code);
console.log("Patched currentTextValue to be safe");
