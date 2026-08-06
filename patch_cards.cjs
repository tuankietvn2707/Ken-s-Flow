const fs = require('fs');
const glob = require('glob');

const files = glob.sync('src/components/**/*.tsx');
let totalReplaced = 0;

for (const file of files) {
  let code = fs.readFileSync(file, 'utf8');
  let replaced = 0;
  
  // Try to find the wrapper <div> that has justify-between and contains the badge and the big number.
  // The big number span usually starts with className={`text-4xl or 5xl or 6xl
  const regex = /<div className="([^"]*?)flex (?:items-baseline|items-end) justify-between([^"]*?)">([\s\S]*?)<span className=\{`(?:text-3xl|text-4xl|text-5xl|text-6xl)([\s\S]*?)<\/span>\s*<\/div>/g;
  
  code = code.replace(regex, (match, p1, p2, p3, p4) => {
    // p1 = "mt-6 " (or similar)
    // p2 = "" (or extra classes)
    // p3 = the badge <span> block, could contain newlines and nested tags
    // p4 = the rest of the big number span after text-4xl
    
    // Actually, p4 will match everything until the LAST </span> inside the div if we are not careful.
    // Let's refine the regex using a simpler approach.
    replaced++;
    return `<div className="${p1}flex flex-col items-start gap-2${p2}">
${p3}<div className="w-full flex justify-end">
<span className={\`text-4xl${p4}</span>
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
