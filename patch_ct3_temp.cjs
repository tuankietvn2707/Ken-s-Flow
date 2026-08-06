
const fs = require('fs');
let code = fs.readFileSync('src/components/ClassTracker.tsx', 'utf8');

const targetStr = `<div className="flex-1 overflow-y-auto bg-slate-50/50 rounded-xl p-4 border border-slate-100">
                <div className="space-y-3">
                  {archivedClasses.length === 0 ? (
                    <div className="text-center py-10 text-slate-500">Không có lớp nào trong lưu trữ.</div>
                  ) : (
                    archivedClasses.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(cls => {`;

const replaceStr = `<div className="flex-1 overflow-y-auto bg-slate-50/50 rounded-xl p-4 border border-slate-100">
                {!isArchiveLoaded ? (
                  <div className="flex flex-col items-center justify-center h-full py-12">
                    <Archive className="w-16 h-16 text-slate-300 mb-4" />
                    <p className="text-slate-500 mb-6 font-medium text-center max-w-sm">
                      Bạn đang có <strong className="text-indigo-600">{archivedClasses.length}</strong> lớp & dịch vụ đã được đưa vào lưu trữ (hơn 3 tháng).<br/><br/>
                      Lưu trữ giúp giảm thiểu độ lag. Các số liệu tổng vẫn được tính đầy đủ.
                    </p>
                    <button 
                      onClick={() => setIsArchiveLoaded(true)}
                      className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 transition-all active:scale-95 cursor-pointer border-none"
                    >
                      Tải danh sách lưu trữ
                    </button>
                  </div>
                ) : (
                <div className="space-y-3">
                  {archivedClasses.length === 0 ? (
                    <div className="text-center py-10 text-slate-500">Không có lớp nào trong lưu trữ.</div>
                  ) : (
                    archivedClasses.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(cls => {`;

code = code.replace(targetStr, replaceStr);

const targetEndStr = `                      );
                    })
                  )}
                </div>
              </div>`;

const replaceEndStr = `                      );
                    })
                  )}
                </div>
                )}
              </div>`;

code = code.replace(targetEndStr, replaceEndStr);
fs.writeFileSync('src/components/ClassTracker.tsx', code);
