const fs = require('fs');
['src/components/StudentManagement.tsx', 'src/components/ClassTracker.tsx'].forEach(file => {
  let code = fs.readFileSync(file, 'utf8');
  code = code.replace(/className=\{\`\\\$\{isNationalDayActive/g, 'className={`\\${isNationalDayActive');
  code = code.replace(/className=\{\`\\\$\{/g, 'className={`\\${');
  // Wait, let's just use string replace without regex for exactly what's wrong.
  code = code.split('className={`\\${isNationalDayActive').join('className={`\\${isNationalDayActive'); 
  // Wait, I messed up the regex.
  fs.writeFileSync(file, code);
});
