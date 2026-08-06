const fs = require('fs');
const glob = require('glob');

const files = glob.sync('src/components/**/*.tsx');
let totalReplaced = 0;

for (const file of files) {
  let code = fs.readFileSync(file, 'utf8');
  let replaced = 0;
  
  // match either className="text-4xl..." or className={`text-4xl...`}
  const regex = /<div className="([^"]*?)flex (?:items-baseline|items-end) justify-between([^"]*?)">([\s\S]*?)<span className=(?:\{`|")text-(?:3xl|4xl|5xl|6xl)([\s\S]*?)<\/span>\s*<\/div>/g;
  
  code = code.replace(regex, (match, p1, p2, p3, p4) => {
    // Determine if it was backtick or quote
    const wasBacktick = match.includes('className={`text-');
    
    replaced++;
    return `<div className="${p1}flex flex-col items-start gap-2${p2}">
${p3}<div className="w-full flex justify-end">
<span className=${wasBacktick ? '{`text-4xl' : '"text-4xl'}${p4}</span>
</div>
</div>`;
  });
  
  if (replaced > 0) {
    fs.writeFileSync(file, code);
    console.log(`Replaced ${replaced} in ${file}`);
    totalReplaced += replaced;
  }
}

console.log('Total replaced:', totalReplaced);
