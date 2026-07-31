import re

with open('src/components/HomeworkManagement.tsx', 'r') as f:
    content = f.read()

# For Edit Modal (qIndex)
target_edit = r"(</div>\s*<div className=\"space-y-1\">\s*<label className=\"text-\[10px\] font-bold text-indigo-600\">Đáp án tiếng Anh chính xác</label>)"
replacement_edit = r"""</div>
                                      {currentType === 'listen-fill' && (
                                        <div className="flex items-center justify-between bg-sky-50 border border-sky-200/80 p-3 rounded-xl mb-3">
                                          <div className="flex items-center gap-2 text-sky-900 text-xs font-bold">
                                            <Volume2 className="w-4 h-4 text-sky-600 shrink-0 animate-pulse" />
                                            <span>Âm thanh AI:</span>
                                          </div>
                                          <div className="flex gap-2">
                                            <button
                                              type="button"
                                              onClick={() => playTextToSpeech(q.correctText || '')}
                                              disabled={!q.correctText}
                                              className="px-3 py-1.5 bg-sky-500 hover:bg-sky-600 disabled:opacity-40 text-white font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                                            >
                                              <Volume2 className="w-3.5 h-3.5" />
                                              ▶ Nghe thử
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => playTextToSpeech(q.correctText || '', 0.5)}
                                              disabled={!q.correctText}
                                              className="px-2.5 py-1.5 bg-sky-100 hover:bg-sky-200 disabled:opacity-40 text-sky-700 font-bold text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                                            >
                                              🐢 Chậm
                                            </button>
                                          </div>
                                        </div>
                                      )}
                                      <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-indigo-600">Đáp án tiếng Anh chính xác</label>"""

content = re.sub(target_edit, replacement_edit, content, count=1)

# For Create Modal
target_create = r"(</div>\s*<div className=\"space-y-1\">\s*<label className=\"text-\[11px\] font-bold text-indigo-600\">Đáp án tiếng Anh chính xác</label>)"
replacement_create = r"""</div>
                                  {currentType === 'listen-fill' && (
                                    <div className="flex items-center justify-between bg-sky-50 border border-sky-200/80 p-3 rounded-xl mb-3">
                                      <div className="flex items-center gap-2 text-sky-900 text-xs font-bold">
                                        <Volume2 className="w-4 h-4 text-sky-600 shrink-0 animate-pulse" />
                                        <span>Âm thanh AI:</span>
                                      </div>
                                      <div className="flex gap-2">
                                        <button
                                          type="button"
                                          onClick={() => playTextToSpeech(q.correctText || '')}
                                          disabled={!q.correctText}
                                          className="px-3 py-1.5 bg-sky-500 hover:bg-sky-600 disabled:opacity-40 text-white font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                                        >
                                          <Volume2 className="w-3.5 h-3.5" />
                                          ▶ Nghe thử
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => playTextToSpeech(q.correctText || '', 0.5)}
                                          disabled={!q.correctText}
                                          className="px-2.5 py-1.5 bg-sky-100 hover:bg-sky-200 disabled:opacity-40 text-sky-700 font-bold text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                                        >
                                          🐢 Chậm
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                  <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-indigo-600">Đáp án tiếng Anh chính xác</label>"""

content = re.sub(target_create, replacement_create, content, count=1)

with open('src/components/HomeworkManagement.tsx', 'w') as f:
    f.write(content)
