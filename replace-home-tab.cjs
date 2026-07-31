const fs = require('fs');

let content = fs.readFileSync('src/components/StudentPortal.tsx', 'utf8');

const importStatement = `import { DashboardTab } from './student-portal/DashboardTab';\n`;
if (!content.includes('import { DashboardTab }')) {
  content = content.replace("import { HistoryTab } from './student-portal/HistoryTab';", importStatement + "import { HistoryTab } from './student-portal/HistoryTab';");
}

const startComment = `className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6"
          >
          
          {/* A. WELCOME GREETING BANNER */}`;
const endMarker = `        {[...Array(8)].map((_, i) => (
              <motion.div`;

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

const endSearchStr = `              </div>
            </div>
          </div>

          </motion.div>`;
const endIndex = content.indexOf(endSearchStr);

if (startIndex !== -1 && endIndex !== -1) {
  const newBlock = `className="w-full"
          >
            <DashboardTab
              student={student}
              studentId={studentId}
              studentFullName={studentFullName}
              setShowWeeklyScheduleModal={setShowWeeklyScheduleModal}
              getWeekStart={getWeekStart}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              setCurrentPage={setCurrentPage}
              setActivePortalTab={setActivePortalTab}
              homeworkSessions={homeworkSessions}
              formatVND={formatVND}
            />
          </motion.div>`;
              
  content = content.substring(0, startIndex) + newBlock + content.substring(endIndex + endSearchStr.length);
  fs.writeFileSync('src/components/StudentPortal.tsx', content);
  console.log("Replaced DashboardTab successfully!");
} else {
  console.log("Could not find start or end bounds for DashboardTab.");
}
