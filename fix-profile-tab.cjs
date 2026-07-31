const fs = require('fs');
let content = fs.readFileSync('src/components/student-portal/ProfileTab.tsx', 'utf8');

const importStr = `import { NotificationPermissionState } from '../../hooks/useSystemNotifications';\n`;
if (!content.includes('NotificationPermissionState }')) {
  content = content.replace("import { Student } from '../../types';", "import { Student } from '../../types';\n" + importStr);
  fs.writeFileSync('src/components/student-portal/ProfileTab.tsx', content);
}
