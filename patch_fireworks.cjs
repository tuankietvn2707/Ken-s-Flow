const fs = require('fs');
let code = fs.readFileSync('src/components/dashboard/Fireworks.tsx', 'utf-8');

code = code.replace(/const loop = \(timestamp\?: number\) => \{/, `const loop = (timestamp?: number) => {
      if (document.hidden) {
        animationFrameId = requestAnimationFrame(loop);
        return;
      }`);

fs.writeFileSync('src/components/dashboard/Fireworks.tsx', code);
