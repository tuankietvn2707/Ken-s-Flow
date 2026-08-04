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

      // Launch new shells randomly (less frequent and fewer at a time)
      if (ts > nextLaunchTime && shells.length < 4) {
        if (burstRemaining <= 0) {
          burstRemaining = Math.floor(Math.random() * 3) + 1; // 1 to 3 shells in burst
        }
`
);

fs.writeFileSync('src/components/dashboard/Fireworks.tsx', code);
