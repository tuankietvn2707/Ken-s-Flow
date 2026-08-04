const fs = require('fs');

['src/components/StudentManagement.tsx', 'src/components/ClassTracker.tsx'].forEach(file => {
  let code = fs.readFileSync(file, 'utf8');

  // Fix literal \${ to ${
  code = code.replace(/className=\{\`\\\$\{isNationalDayActive/g, 'className={`\\${isNationalDayActive');
  
  fs.writeFileSync(file, code);
});
