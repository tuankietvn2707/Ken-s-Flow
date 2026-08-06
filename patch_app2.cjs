const fs = require('fs');

let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  /import \{ Student, ClassSession, Transaction, Goal, FinanceHistoryRecord, SalarySlip \} from '\.\/types';/,
  "import { Student, ClassSession, Transaction, Goal, FinanceHistoryRecord, SalarySlip, parseDateSafe } from './types';"
);

const classesFilterLogic = `
  const now = new Date();
  const cutoffDate = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  const activeClasses = classes.filter(c => parseDateSafe(c.date) >= cutoffDate);
  const archivedClasses = classes.filter(c => parseDateSafe(c.date) < cutoffDate);

  return (
`;

code = code.replace(/return \(\s*<>\s*<AnimatePresence>/, classesFilterLogic + "    <>\n      <AnimatePresence>");

code = code.replace(
  /<ClassTracker\s*students=\{students\}\s*classes=\{classes\}/,
  "<ClassTracker\n                      students={students}\n                      classes={activeClasses}\n                      archivedClasses={archivedClasses}\n                      isArchiveModalOpen={isArchiveModalOpen}\n                      onCloseArchiveModal={() => setIsArchiveModalOpen(false)}"
);

fs.writeFileSync('src/App.tsx', code);
