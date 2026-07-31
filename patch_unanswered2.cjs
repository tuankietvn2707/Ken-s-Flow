const fs = require('fs');
let code = fs.readFileSync('src/components/student-portal/DuolingoQuiz.tsx', 'utf8');

code = code.replace(
  "return quizAnswers[q.id] === undefined || String(quizAnswers[q.id]).trim() === '';",
  "return quizAnswers[q.id] === undefined || String(quizAnswers[q.id]).trim() === '' || String(quizAnswers[q.id]) === '-1';"
);

code = code.replace(
  "return quizAnswers[q.id] !== undefined && String(quizAnswers[q.id]).trim() !== '';",
  "return quizAnswers[q.id] !== undefined && String(quizAnswers[q.id]).trim() !== '' && String(quizAnswers[q.id]) !== '-1';"
);

fs.writeFileSync('src/components/student-portal/DuolingoQuiz.tsx', code);
console.log("Patched unanswered logic in DuolingoQuiz");
