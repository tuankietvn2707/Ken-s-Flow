const fs = require('fs');
let code = fs.readFileSync('src/components/FinancialTracking.tsx', 'utf-8');

code = code.replace(/const \[qrSecondsRemaining, setQrSecondsRemaining\] = useState<number>\(QR_SESSION_SECONDS\);/, 'const qrSecondsRef = useRef<number>(QR_SESSION_SECONDS);');

code = code.replace(/useEffect\(\(\) => \{\n    const timer = setInterval\(\(\) => \{\n      setQrSecondsRemaining\(\(prev\) => \{\n        if \(prev <= 1\) \{\n          setIsQrExpired\(true\);\n          return 0;\n        \}\n        return prev - 1;\n      \}\);\n    \}, 1000\);\n    return \(\) => clearInterval\(timer\);\n  \}, \[\]\);/, `useEffect(() => {
    const timer = setInterval(() => {
      if (qrSecondsRef.current <= 1) {
        setIsQrExpired(true);
        clearInterval(timer);
        return;
      }
      qrSecondsRef.current -= 1;
      
      const timeEl = document.getElementById('financial-qr-time');
      if (timeEl) {
        const mins = Math.floor(qrSecondsRef.current / 60);
        const secs = qrSecondsRef.current % 60;
        timeEl.textContent = \`\${String(mins).padStart(2, '0')}:\${String(secs).padStart(2, '0')}\`;
      }
      const progressEl = document.getElementById('financial-qr-progress');
      if (progressEl) {
        progressEl.style.width = \`\${(qrSecondsRef.current / QR_SESSION_SECONDS) * 100}%\`;
        progressEl.className = \`h-full transition-all duration-1000 \${qrSecondsRef.current < 60 ? 'bg-rose-500' : qrSecondsRef.current < 120 ? 'bg-amber-500' : 'bg-emerald-500'}\`;
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);`);

code = code.replace(/setQrSecondsRemaining\(QR_SESSION_SECONDS\);/g, 'qrSecondsRef.current = QR_SESSION_SECONDS;');

// Update the JSX
code = code.replace(/<span>\{isQrExpired \? 'HẾT HẠN' : formatQrTime\(qrSecondsRemaining\)\}<\/span>/g, 
`<span>{isQrExpired ? 'HẾT HẠN' : <span id="financial-qr-time">{formatQrTime(qrSecondsRef.current)}</span>}</span>`);

code = code.replace(/className=\{\`h-full transition-all duration-1000 \$\{\n\s*isQrExpired \? 'bg-rose-500' : qrSecondsRemaining < 60 \? 'bg-rose-500' : qrSecondsRemaining < 120 \? 'bg-amber-500' : 'bg-emerald-500'\n\s*\}\`\}\n\s*style=\{\{ width: \`\$\{isQrExpired \? 0 : \(qrSecondsRemaining \/ QR_SESSION_SECONDS\) \* 100\}%\` \}\}/g, 
`id="financial-qr-progress"
                    className={\`h-full transition-all duration-1000 \${
                      isQrExpired ? 'bg-rose-500' : qrSecondsRef.current < 60 ? 'bg-rose-500' : qrSecondsRef.current < 120 ? 'bg-amber-500' : 'bg-emerald-500'
                    }\`}
                    style={{ width: \`\${isQrExpired ? 0 : (qrSecondsRef.current / QR_SESSION_SECONDS) * 100}%\` }}`);

// Actually, wait, does FinancialTracking have the minute text as well?
// Let's check:
fs.writeFileSync('src/components/FinancialTracking.tsx', code);
