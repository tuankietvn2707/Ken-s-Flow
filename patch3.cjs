const fs = require('fs');
let code = fs.readFileSync('src/components/dashboard/Fireworks.tsx', 'utf8');

const targetStr = `    const loop = () => {
      // Semi-transparent clearing for motion blur trails (lower alpha = longer trails)
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'lighter';

      // Launch new shells randomly (less frequent and fewer at a time)
      if (Math.random() < 0.015 && shells.length < 3) {`;

const lines = code.split('\n');
const startIndex = lines.findIndex(line => line.includes('const loop = () => {'));
if (startIndex !== -1) {
  lines[startIndex] = `    const loop = (timestamp?: number) => {
      const ts = timestamp || performance.now();`;
  const clearIndex = lines.findIndex((line, i) => i > startIndex && line.includes('if (Math.random() < 0.015 && shells.length < 3) {'));
  if (clearIndex !== -1) {
    lines[clearIndex] = `      if (ts > nextLaunchTime && shells.length < 4) {
        if (burstRemaining <= 0) {
          burstRemaining = Math.floor(Math.random() * 3) + 1;
        }`;
  }
}

fs.writeFileSync('src/components/dashboard/Fireworks.tsx', lines.join('\n'));
