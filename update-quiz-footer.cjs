const fs = require('fs');

let content = fs.readFileSync('src/components/student-portal/DuolingoQuiz.tsx', 'utf8');

const importStatement = `import { QuizFooter } from './quiz/QuizFooter';\n`;
if (!content.includes('import { QuizFooter }')) {
  content = content.replace("import { AudioQuestion } from './quiz/AudioQuestion';", "import { AudioQuestion } from './quiz/AudioQuestion';\n" + importStatement);
}

const startComment = `<footer className="bg-white border-t border-slate-200/80 py-4 sm:py-6 px-4 sm:px-6 md:px-12 max-w-5xl mx-auto w-full flex items-center justify-between gap-4">`;
const endMarker = `            </footer>`;

const startIndex = content.indexOf(startComment);
const endIndex = content.indexOf(endMarker);

if (startIndex !== -1 && endIndex !== -1) {
  const newBlock = `<QuizFooter
              currentIndex={currentIndex}
              totalQuestions={totalQuestions}
              checkedState={checkedState}
              currentType={currentType}
              submittingAnswer={submittingAnswer}
              handlePrev={handlePrev}
              handleNext={handleNext}
              checkCurrentAnswer={checkCurrentAnswer}
              handleSubmitQuiz={handleSubmitQuiz}
              cls={cls}
            />`;
              
  content = content.substring(0, startIndex) + newBlock + content.substring(endIndex + endMarker.length);
  fs.writeFileSync('src/components/student-portal/DuolingoQuiz.tsx', content);
  console.log("Replaced QuizFooter successfully!");
} else {
  console.log("Could not find start or end bounds for QuizFooter.");
}
