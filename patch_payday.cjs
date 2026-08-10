const fs = require('fs');
let code = fs.readFileSync('src/components/PaydayCountdown.tsx', 'utf-8');

code = code.replace(/const interval = setInterval\(calculateTime, 1000\);/, `const interval = setInterval(() => {
      const container = document.getElementById('payday-countdown-root');
      if (container && container.offsetWidth === 0) {
         // Component is hidden via display: none, skip React state update to save CPU
         return;
      }
      calculateTime();
    }, 1000);`);

code = code.replace(/<div className="space-y-6 mb-8 select-none">/, `<div id="payday-countdown-root" className="space-y-6 mb-8 select-none">`);

fs.writeFileSync('src/components/PaydayCountdown.tsx', code);
