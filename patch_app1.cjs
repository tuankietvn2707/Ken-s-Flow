const fs = require('fs');

let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(/const \[isGlobalHistoryOpen, setIsGlobalHistoryOpen\] = useState\(false\);/, "const [isGlobalHistoryOpen, setIsGlobalHistoryOpen] = useState(false);\n  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);");

fs.writeFileSync('src/App.tsx', code);
