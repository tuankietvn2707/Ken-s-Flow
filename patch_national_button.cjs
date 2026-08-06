const fs = require('fs');
const glob = require('glob');

const files = glob.sync('src/components/**/*.tsx');

files.forEach(file => {
  let code = fs.readFileSync(file, 'utf8');
  let changed = false;

  // Pattern to find the National Day button classes
  const regex1 = /'text-\[#ffff00\] bg-\[#da251d\] hover:bg-\[#eb2d25\] border-\[#b01e18\] border-b-\[#8a1713\] shadow-\[#da251d\]\/20'/g;
  if (regex1.test(code)) {
    code = code.replace(regex1, "'text-[#ffff00] bg-[#da251d] hover:bg-[#eb2d25] hover:border-[#ffff00] hover:shadow-[0_0_15px_rgba(255,255,0,0.6)] border-[#b01e18] border-b-[#8a1713] shadow-[#da251d]/20'");
    changed = true;
  }
  
  // also for SalaryTracker which uses slightly different:
  const regex2 = /'text-\[#ffff00\] bg-\[#da251d\] hover:bg-\[#eb2d25\] border-2 border-\[#b01e18\] border-b-\[6px\] border-b-\[#8a1713\] shadow-\[#da251d\]\/20'/g;
  if (regex2.test(code)) {
    code = code.replace(regex2, "'text-[#ffff00] bg-[#da251d] hover:bg-[#eb2d25] hover:border-[#ffff00] hover:shadow-[0_0_15px_rgba(255,255,0,0.6)] border-2 border-[#b01e18] border-b-[6px] border-b-[#8a1713] shadow-[#da251d]/20'");
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(file, code);
    console.log('Patched', file);
  }
});
