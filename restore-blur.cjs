const fs = require('fs');
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(function(file) {
        file = path.join(dir, file);
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) { 
            results = results.concat(walk(file));
        } else { 
            if (file.endsWith('.tsx') || file.endsWith('.ts')) {
                results.push(file);
            }
        }
    });
    return results;
}

const files = walk(path.join(process.cwd(), 'src'));

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    
    // Attempt to restore some blur and transparency where appropriate.
    // Replace standalone `bg-white` inside className with `bg-white/70 backdrop-blur-md`
    // where it looks like a container card.
    content = content.replace(/className="([^"]*\s)?bg-white(\s[^"]*)?"/g, (match, p1, p2) => {
        if (match.includes('backdrop-blur') || match.includes('bg-white/')) return match;
        // Apply if it has rounded corners or shadow, typical for glassmorphism containers
        if ((match.includes('rounded') || match.includes('shadow')) && !match.includes('button') && !match.includes('text-')) {
            const prefix = p1 || '';
            const suffix = p2 || '';
            return `className="${prefix}bg-white/80 backdrop-blur-xl${suffix}"`;
        }
        return match;
    });

    // Also restore the animated blobs in App.tsx
    content = content.replace(/bg-sky-300 rounded-full mix-blend-multiply  opacity-40 animate-blob pointer-events-none/g, "bg-sky-300 rounded-full mix-blend-multiply filter blur-[80px] opacity-40 animate-blob pointer-events-none");
    content = content.replace(/bg-purple-300 rounded-full mix-blend-multiply  opacity-40 animate-blob animation-delay-2000 pointer-events-none/g, "bg-purple-300 rounded-full mix-blend-multiply filter blur-[80px] opacity-40 animate-blob animation-delay-2000 pointer-events-none");
    content = content.replace(/bg-emerald-300 rounded-full mix-blend-multiply  opacity-40 animate-blob animation-delay-4000 pointer-events-none/g, "bg-emerald-300 rounded-full mix-blend-multiply filter blur-[80px] opacity-40 animate-blob animation-delay-4000 pointer-events-none");

    fs.writeFileSync(file, content);
});
console.log("Done");
