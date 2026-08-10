const fs = require('fs');
let code = fs.readFileSync('src/components/PaydayCountdown.tsx', 'utf-8');

code = code.replace(
  /<div className="w-full lg:w-80 shrink-0">/g,
  '<div className="w-full md:w-72 lg:w-80 shrink-0">'
);

fs.writeFileSync('src/components/PaydayCountdown.tsx', code);
