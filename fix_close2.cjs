const fs = require('fs');
let code = fs.readFileSync('src/components/ClassTracker.tsx', 'utf8');

code = code.replace(/onCloseArchiveModal\(\);\n\s*setEditingId\(cls.id\); setIsFormOpen\(true\);/, "onCloseArchiveModal();\n                                setIsArchiveLoaded(false);\n                                setEditingId(cls.id); setIsFormOpen(true);");

code = code.replace(/onCloseArchiveModal\(\);\n\s*setConfirmDeleteId\(cls.id\);/, "onCloseArchiveModal();\n                                setIsArchiveLoaded(false);\n                                setConfirmDeleteId(cls.id);");

fs.writeFileSync('src/components/ClassTracker.tsx', code);
