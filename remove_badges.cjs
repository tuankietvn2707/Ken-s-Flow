const fs = require('fs');
let code = fs.readFileSync('src/components/dashboard/BentoCards.tsx', 'utf8');

code = code.replace(/\{\s*isNationalDayTheme && \(\s*<span className="p-1 bg-[^"]+"[^>]*>\s*<SharpStar[^>]*\/>\s*<span>(?:2\/9|TUẦN NÀY|CẦN THU|THU NHẬP)<\/span>\s*<\/span>\s*\)\s*\}/g, '');

fs.writeFileSync('src/components/dashboard/BentoCards.tsx', code);
