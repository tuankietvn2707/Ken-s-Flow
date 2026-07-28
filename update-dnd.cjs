const fs = require('fs');
let content = fs.readFileSync('src/components/HomeworkManagement.tsx', 'utf-8');

// Replace 1: Edit Homework Modal
content = content.replace(
  /<div className="border border-dashed border-sky-100 bg-white rounded-2xl p-6 text-center text-slate-400">\s*<HelpCircle className="w-7 h-7 text-sky-300 mx-auto mb-1\.5" \/>\s*<p className="text-xs font-bold text-sky-900\/80">Chưa tạo câu hỏi trắc nghiệm<\/p>\s*<\/div>/g,
  `<div 
                            className="border-2 border-dashed border-sky-200 bg-white rounded-2xl p-6 text-center text-slate-400 relative hover:bg-sky-50 transition-colors group cursor-pointer"
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const file = e.dataTransfer.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = (event) => {
                                  setQuizGenFile({
                                    name: file.name,
                                    type: file.type,
                                    data: event.target?.result as string
                                  });
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            onClick={() => quizGenFileInputRef.current?.click()}
                          >
                            <HelpCircle className="w-7 h-7 text-sky-300 mx-auto mb-1.5 group-hover:text-sky-500 transition-colors" />
                            <p className="text-xs font-bold text-sky-900/80 group-hover:text-sky-700 transition-colors">Chưa tạo câu hỏi trắc nghiệm</p>
                            <p className="text-[10px] font-semibold text-slate-400 mt-1">Bấm hoặc <b>Kéo thả file vào đây</b> để AI tạo đề</p>
                          </div>`
);

// Replace 2: Assign Homework Modal
content = content.replace(
  /<div className="border border-dashed border-sky-100 bg-white rounded-2xl p-8 text-center text-slate-400">\s*<HelpCircle className="w-8 h-8 text-sky-300 mx-auto mb-2" \/>\s*<p className="text-sm font-bold text-sky-900\/80">Chưa tạo câu hỏi trắc nghiệm<\/p>\s*<p className="text-xs font-semibold text-slate-400 mt-1">Bấm nút "Thêm câu hỏi" để thiết lập đề bài\.<\/p>\s*<\/div>/g,
  `<div 
                        className="border-2 border-dashed border-sky-200 bg-white rounded-2xl p-8 text-center text-slate-400 relative hover:bg-sky-50 hover:border-sky-300 transition-colors group cursor-pointer"
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const file = e.dataTransfer.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              setQuizGenFile({
                                name: file.name,
                                type: file.type,
                                data: event.target?.result as string
                              });
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        onClick={() => quizGenFileInputRef.current?.click()}
                      >
                        <HelpCircle className="w-8 h-8 text-sky-300 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                        <p className="text-sm font-bold text-sky-900/80 group-hover:text-sky-700 transition-colors">Chưa tạo câu hỏi trắc nghiệm</p>
                        <p className="text-xs font-semibold text-slate-400 mt-1">Bấm nút "Thêm câu hỏi" hoặc <b>Kéo thả file tài liệu (PDF, Word) vào đây</b> để AI tạo đề</p>
                      </div>`
);

fs.writeFileSync('src/components/HomeworkManagement.tsx', content);
