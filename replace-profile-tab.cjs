const fs = require('fs');

let content = fs.readFileSync('src/components/StudentPortal.tsx', 'utf8');

const importStatement = `import { ProfileTab } from './student-portal/ProfileTab';\n`;
if (!content.includes('import { ProfileTab }')) {
  content = content.replace("import { DashboardTab } from './student-portal/DashboardTab';", "import { DashboardTab } from './student-portal/DashboardTab';\n" + importStatement);
}

const startComment = `className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-32"
            >
            <div className="flex items-center gap-4 mb-6">`;
const endMarker = `        <button
                    type="button"
                    onClick={() => setActivePortalTab('home')}
                    className="px-6 py-3 bg-slate-200 hover:bg-slate-300 text-slate-700 hover:text-slate-800 text-xs font-bold rounded-2xl transition-all cursor-pointer border-none shadow-xs"
                  >
                    Quay về trang chủ
                  </button>
                </div>`;

const startIndex = content.indexOf(startComment);
if (startIndex === -1) {
    console.log("Could not find start");
    process.exit(1);
}

// The end of the block is around here:
//             </div>
//           </div>
//           </motion.div>
//         </div>
//       )}

const endSearchStr = `                  </button>
                </div>`;
const endIndex = content.indexOf(endSearchStr, startIndex);

if (startIndex !== -1 && endIndex !== -1) {
  const newBlock = `className="w-full"
            >
            <ProfileTab
              student={student}
              studentFullName={studentFullName}
              sysPermission={sysPermission}
              requestSysPermission={requestSysPermission}
              sendSysTestNotification={sendSysTestNotification}
              handleInstallClick={handleInstallClick}
              setActivePortalTab={setActivePortalTab}
            />`;
              
  content = content.substring(0, startIndex) + newBlock + content.substring(endIndex + endSearchStr.length);
  fs.writeFileSync('src/components/StudentPortal.tsx', content);
  console.log("Replaced ProfileTab successfully!");
} else {
  console.log("Could not find start or end bounds for ProfileTab.");
}
