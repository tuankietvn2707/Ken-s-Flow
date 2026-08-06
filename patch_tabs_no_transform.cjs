const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Replace the animation that has `y` and `filter` with just `opacity`
code = code.replace(/animate=\{\{\s*opacity: activeTab === '([^']+)' \? 1 : 0,\s*y: activeTab === '([^']+)' \? 0 : \(direction > 0 \? 10 : -10\),\s*filter: activeTab === '([^']+)' \? 'blur\(0px\)' : 'blur\(4px\)',\s*display: activeTab === '([^']+)' \? 'block' : 'none'\s*\}\}/g, 
"animate={{ opacity: activeTab === '$1' ? 1 : 0, display: activeTab === '$1' ? 'block' : 'none' }}");

fs.writeFileSync('src/App.tsx', code);
