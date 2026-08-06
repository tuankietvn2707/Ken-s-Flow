const fs = require('fs');
let c = fs.readFileSync('src/components/StudentManagement.tsx', 'utf8');
c = c.replace(/className=\{\`text-4xl(.*?)"\>/g, 'className="text-4xl$1">');
fs.writeFileSync('src/components/StudentManagement.tsx', c);
