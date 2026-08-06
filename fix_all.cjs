const fs = require('fs');
let ct = fs.readFileSync('src/components/ClassTracker.tsx', 'utf8');

// The error in ClassTracker is at line 456 which had `</div>, document.body)}` which was incorrectly replaced.
ct = ct.replace(/, document\.body\)\n\s*\)\}/g, ")}"); // revert line 456 and others.
ct = ct.replace(/createPortal\(\n\s*<div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">/g, "<div className=\"fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto\">");

// Now we apply the wrapper manually and precisely using the known string.
const searchBlockCT = `{isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">`;
const replaceBlockCT = `{isFormOpen && createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">`;

ct = ct.replace(searchBlockCT, replaceBlockCT);

const searchEndCT = `            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>`;

const replaceEndCT = `            </div>
          </motion.div>
        </div>
      , document.body)}
    </AnimatePresence>`;
ct = ct.replace(searchEndCT, replaceEndCT);

fs.writeFileSync('src/components/ClassTracker.tsx', ct);

console.log("Fixed ClassTracker");
