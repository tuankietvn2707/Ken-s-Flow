const fs = require('fs');
let code = fs.readFileSync('src/components/ClassTracker.tsx', 'utf8');

code = code.replace(/const \[confirmDeleteId, setConfirmDeleteId\] = useState<string \| null>\(null\);/, "const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);\n  const [isArchiveLoaded, setIsArchiveLoaded] = useState(false);");

code = code.replace(/openEditForm\(cls\);/g, "setEditingId(cls.id); setIsFormOpen(true);");

fs.writeFileSync('src/components/ClassTracker.tsx', code);
