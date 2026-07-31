const fs = require('fs');

let content = fs.readFileSync('src/components/student-portal/DuolingoQuiz.tsx', 'utf8');

const importStatement = `import { QuizHeader } from './quiz/QuizHeader';\n`;
if (!content.includes('import { QuizHeader }')) {
  content = content.replace("import { AudioQuestion } from './quiz/AudioQuestion';", "import { AudioQuestion } from './quiz/AudioQuestion';\n" + importStatement);
}

const startComment = "{/* 1. DUOLINGO STYLE TOP BAR */}";
const endMarker = `        </div>
      </header>`;

const startIndex = content.indexOf(startComment);
const endIndex = content.indexOf(endMarker);

if (startIndex !== -1 && endIndex !== -1) {
  const newBlock = `
      {/* 1. DUOLINGO STYLE TOP BAR */}
      <QuizHeader
        onClose={onClose}
        progressPercentage={progressPercentage}
        answeredCount={answeredCount}
        totalUniqueQuestions={totalUniqueQuestions}
        remainingCount={remainingCount}
      />`;
              
  content = content.substring(0, startIndex) + newBlock + content.substring(endIndex + endMarker.length);
  fs.writeFileSync('src/components/student-portal/DuolingoQuiz.tsx', content);
  console.log("Replaced QuizHeader successfully!");
} else {
  console.log("Could not find start or end bounds for QuizHeader.");
}
