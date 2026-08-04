const fs = require('fs');
['src/components/StudentManagement.tsx', 'src/components/ClassTracker.tsx'].forEach(file => {
  let code = fs.readFileSync(file, 'utf8');
  code = code.replace(/\\\$\{isNationalDayActive/g, '${isNationalDayActive');
  fs.writeFileSync(file, code);
});
