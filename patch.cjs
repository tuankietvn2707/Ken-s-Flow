const fs = require('fs');
let code = fs.readFileSync('src/components/dashboard/Fireworks.tsx', 'utf8');

code = code.replace(
  `    const loop = () => {
      // Semi-transparent clearing for motion blur trails (lower alpha = longer trails)
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'lighter';

      // Launch new shells randomly (less frequent and fewer at a time)
      if (Math.random() < 0.015 && shells.length < 3) {`,
  `    const loop = (timestamp?: number) => {
      const ts = timestamp || performance.now();
      // Semi-transparent clearing for motion blur trails (lower alpha = longer trails)
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'lighter';

      if (ts > nextLaunchTime && shells.length < 4) {
        if (burstRemaining <= 0) {
          burstRemaining = Math.floor(Math.random() * 3) + 1;
        }
`
);

code = code.replace(
  `        shells.push({
          x: startX,
          y: startY,
          targetY,
          vx: Math.cos(angle) * 1.8,
          vy: -speed,
          hue,
          burstType,
          sparks: [],
        });
      }`,
  `        shells.push({
          x: startX,
          y: startY,
          targetY,
          vx: Math.cos(angle) * 1.8,
          vy: -speed,
          hue,
          burstType,
          sparks: [],
        });
        
        burstRemaining--;
        if (burstRemaining > 0) {
          nextLaunchTime = ts + 200 + Math.random() * 600;
        } else {
          nextLaunchTime = ts + 3000 + Math.random() * 5000;
        }
      }`
);

fs.writeFileSync('src/components/dashboard/Fireworks.tsx', code);
