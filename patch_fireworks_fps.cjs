const fs = require('fs');
let code = fs.readFileSync('src/components/dashboard/Fireworks.tsx', 'utf-8');

code = code.replace(/const loop = \(timestamp\?: number\) => \{/, `let lastFrameTime = 0;
    const loop = (timestamp?: number) => {
      const ts = timestamp || performance.now();
      if (ts - lastFrameTime < 33) {
        animationFrameId = requestAnimationFrame(loop);
        return;
      }
      lastFrameTime = ts;`);

fs.writeFileSync('src/components/dashboard/Fireworks.tsx', code);
