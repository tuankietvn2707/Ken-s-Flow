const fs = require('fs');
let code = fs.readFileSync('src/components/student-portal/PaymentTab.tsx', 'utf-8');

// Replace formatTime with ID
code = code.replace(/<span>\{isExpired \? 'HẾT HẠN' : formatTime\(secondsRemaining\)\}<\/span>/, 
`<span>{isExpired ? 'HẾT HẠN' : <span id="student-qr-time">{formatTime(secondsRemaining)}</span>}</span>`);

// Replace progress bar
code = code.replace(/className=\{\`h-full transition-all duration-1000 \$\{\n\s*isExpired \? 'bg-rose-500' : secondsRemaining < 60 \? 'bg-rose-500' : secondsRemaining < 120 \? 'bg-amber-500' : 'bg-emerald-500'\n\s*\}\`\}\n\s*style=\{\{ width: \`\$\{isExpired \? 0 : progressPercent\}%\` \}\}/, 
`id="student-qr-progress"
                    className={\`h-full transition-all duration-1000 \${
                      isExpired ? 'bg-rose-500' : secondsRemaining < 60 ? 'bg-rose-500' : secondsRemaining < 120 ? 'bg-amber-500' : 'bg-emerald-500'
                    }\`}
                    style={{ width: \`\${isExpired ? 0 : progressPercent}%\` }}`);

// Replace minute text
code = code.replace(/Cập nhật sau \{Math.ceil\(secondsRemaining \/ 60\)\} phút/, 
`Cập nhật sau <span id="student-qr-min">{Math.ceil(secondsRemaining / 60)}</span> phút`);

fs.writeFileSync('src/components/student-portal/PaymentTab.tsx', code);
