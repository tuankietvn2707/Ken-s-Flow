const fs = require('fs');

let code = fs.readFileSync('src/components/layout/UserMenu.tsx', 'utf8');

// Add Archive to lucide-react import
code = code.replace(/import \{ (.*?) \} from 'lucide-react';/, "import { $1, Archive } from 'lucide-react';");

// Add onOpenArchive to props type
code = code.replace(/onOpenThemeSettings\?: \(\) => void\n\}/, "onOpenThemeSettings?: () => void,\n  onOpenArchive?: () => void\n}");

// Add onOpenArchive to props
code = code.replace(/onOpenThemeSettings\n\}: \{/, "onOpenThemeSettings,\n  onOpenArchive\n}: {");

// Add button right after onViewHistory
const buttonToAdd = `
              {onOpenArchive && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenArchive();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-600 rounded-xl transition-colors cursor-pointer border-none bg-transparent"
                >
                  <div className="p-1.5 bg-indigo-100 rounded-lg text-indigo-500"><Archive className="w-4 h-4" /></div>
                  Lưu trữ lớp cũ (Archive)
                </button>
              )}`;

code = code.replace(/(Nhật ký hoạt động\s*<\/button>)/, "$1" + buttonToAdd);

fs.writeFileSync('src/components/layout/UserMenu.tsx', code);
