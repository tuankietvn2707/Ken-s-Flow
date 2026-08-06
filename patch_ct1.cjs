const fs = require('fs');
let code = fs.readFileSync('src/components/ClassTracker.tsx', 'utf8');

// Add Archive to lucide-react import
code = code.replace(/import \{ (.*?) \} from 'lucide-react';/, "import { $1, Archive } from 'lucide-react';");

// Update props interface
const newPropsInterface = `interface ClassTrackerProps {
  students: Student[];
  classes: ClassSession[];
  archivedClasses?: ClassSession[];
  isArchiveModalOpen?: boolean;
  onCloseArchiveModal?: () => void;
  addClass: (cls: ClassSession, onUploadProgress?: (progress: number) => void) => Promise<void> | void;`;

code = code.replace(/interface ClassTrackerProps \{\n  students: Student\[\];\n  classes: ClassSession\[\];\n  addClass: \(cls: ClassSession, onUploadProgress\?: \(progress: number\) => void\) => Promise<void> \| void;/, newPropsInterface);

const componentSignature = `const ClassTracker: React.FC<ClassTrackerProps> = ({ students, classes, archivedClasses = [], isArchiveModalOpen, onCloseArchiveModal, addClass, updateClass, deleteClass, themeSettings, setThemeSettings, onOpenThemeSettings }: ClassTrackerProps) => {`;
code = code.replace(/const ClassTracker: React\.FC<ClassTrackerProps> = \(\{ students, classes, addClass, updateClass, deleteClass, themeSettings, setThemeSettings, onOpenThemeSettings \}: ClassTrackerProps\) => \{/, componentSignature);

fs.writeFileSync('src/components/ClassTracker.tsx', code);
