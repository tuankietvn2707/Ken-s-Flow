const fs = require('fs');
let content = fs.readFileSync('src/components/HomeworkManagement.tsx', 'utf-8');

const explanationBlock = `
                                  <div className="space-y-1.5 mt-3 pt-3 border-t border-slate-100">
                                    <div className="flex items-center justify-between">
                                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Giải thích đáp án</label>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          try {
                                            const res = await fetch('/api/explain-question', {
                                              method: 'POST',
                                              headers: { 'Content-Type': 'application/json' },
                                              body: JSON.stringify({ question: q })
                                            });
                                            if (res.ok) {
                                              const data = await res.json();
                                              setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, explanation: data.explanation } : item));
                                            }
                                          } catch (error) {
                                            console.error(error);
                                          }
                                        }}
                                        className="text-[10px] font-bold text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 px-2 py-1 rounded-lg transition-colors flex items-center gap-1 cursor-pointer border-none"
                                      >
                                        <Sparkles className="w-3 h-3" />
                                        Tạo bằng AI
                                      </button>
                                    </div>
                                    <textarea
                                      placeholder="Giải thích chi tiết tại sao đáp án lại đúng..."
                                      value={q.explanation || ''}
                                      onChange={(e) => {
                                        const text = e.target.value;
                                        setQuizQuestions(prev => prev.map((item, idx) => idx === qIndex ? { ...item, explanation: text } : item));
                                      }}
                                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-sky-400 bg-slate-50 min-h-[60px]"
                                    />
                                  </div>`;

const searchStr = `                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );`;

if (content.split(searchStr).length === 3) {
    const parts = content.split(searchStr);
    content = parts[0] + searchStr + parts[1] + `                                    )}
                                  </div>
                                </div>
                              )}
${explanationBlock}
                            </div>
                          );` + parts[2];
    fs.writeFileSync('src/components/HomeworkManagement.tsx', content);
    console.log("Replaced using split");
} else if (content.split(searchStr).length === 2) {
    // maybe it only found one? Oh, wait. The first one is in the Edit Modal (which I already patched?). Let's check!
    console.log("Found 1 occurrence, let's see which one.");
} else {
    console.log("Found " + content.split(searchStr).length + " occurrences.");
}
