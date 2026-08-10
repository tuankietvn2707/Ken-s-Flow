const fs = require('fs');
let code = fs.readFileSync('src/components/ClientPortal.tsx', 'utf-8');

code = code.replace(/const \[qrSecondsRemaining, setQrSecondsRemaining\] = useState<number>\(300\);/, 'const qrSecondsRef = useRef<number>(300);');

code = code.replace(/useEffect\(\(\) => \{\n    const timer = setInterval\(\(\) => \{\n      setQrSecondsRemaining\(\(prev\) => \{\n        if \(prev <= 1\) \{\n          setIsQrExpired\(true\);\n          return 0;\n        \}\n        return prev - 1;\n      \}\);\n    \}, 1000\);\n    return \(\) => clearInterval\(timer\);\n  \}, \[\]\);/, `useEffect(() => {
    const timer = setInterval(() => {
      if (qrSecondsRef.current <= 1) {
        setIsQrExpired(true);
        clearInterval(timer);
        return;
      }
      qrSecondsRef.current -= 1;
      
      const timeEl = document.getElementById('client-qr-time');
      if (timeEl) {
        const mins = Math.floor(qrSecondsRef.current / 60);
        const secs = qrSecondsRef.current % 60;
        timeEl.textContent = \`\${String(mins).padStart(2, '0')}:\${String(secs).padStart(2, '0')}\`;
      }
      const progressEl = document.getElementById('client-qr-progress');
      if (progressEl) {
        progressEl.style.width = \`\${(qrSecondsRef.current / 300) * 100}%\`;
        progressEl.className = \`h-full transition-all duration-1000 \${qrSecondsRef.current < 60 ? 'bg-rose-500' : qrSecondsRef.current < 120 ? 'bg-amber-500' : 'bg-emerald-500'}\`;
      }
      const minEl = document.getElementById('client-qr-min');
      if (minEl) {
        minEl.textContent = Math.ceil(qrSecondsRef.current / 60).toString();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);`);

code = code.replace(/setQrSecondsRemaining\(300\);/g, 'qrSecondsRef.current = 300;');

// Update the JSX
code = code.replace(/<span>\{isQrExpired \? 'HẾT HẠN' : formatQrTime\(qrSecondsRemaining\)\}<\/span>/g, 
`<span>{isQrExpired ? 'HẾT HẠN' : <span id="client-qr-time">{formatQrTime(qrSecondsRef.current)}</span>}</span>`);

code = code.replace(/className=\{\`h-full transition-all duration-1000 \$\{\n\s*isQrExpired \? 'bg-rose-500' : qrSecondsRemaining < 60 \? 'bg-rose-500' : qrSecondsRemaining < 120 \? 'bg-amber-500' : 'bg-emerald-500'\n\s*\}\`\}\n\s*style=\{\{ width: \`\$\{isQrExpired \? 0 : \(qrSecondsRemaining \/ 300\) \* 100\}%\` \}\}/g, 
`id="client-qr-progress"
                            className={\`h-full transition-all duration-1000 \${
                              isQrExpired ? 'bg-rose-500' : qrSecondsRef.current < 60 ? 'bg-rose-500' : qrSecondsRef.current < 120 ? 'bg-amber-500' : 'bg-emerald-500'
                            }\`}
                            style={{ width: \`\${isQrExpired ? 0 : (qrSecondsRef.current / 300) * 100}%\` }}`);

code = code.replace(/Cập nhật sau \{Math.ceil\(qrSecondsRemaining \/ 60\)\} phút/g, 
`Cập nhật sau <span id="client-qr-min">{Math.ceil(qrSecondsRef.current / 60)}</span> phút`);

fs.writeFileSync('src/components/ClientPortal.tsx', code);
