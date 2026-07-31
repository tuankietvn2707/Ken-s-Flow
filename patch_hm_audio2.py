import re

with open('src/components/HomeworkManagement.tsx', 'r') as f:
    content = f.read()

# 1. Update text for listen-fill
content = content.replace(
    "'Hệ thống sẽ tự động tạo âm thanh giọng đọc (AI TTS) từ câu tiếng Anh hoàn chỉnh mà bạn nhập ở dưới đây. Hệ thống cũng sẽ tự động tách câu thành các từ xáo trộn để học viên nghe và sắp xếp.'",
    "'Hệ thống sẽ tự động chuyển câu tiếng Anh bên dưới thành âm thanh giọng đọc AI (TTS) khi học sinh làm bài. Bạn có thể bấm nút Phát thử bên dưới để kiểm tra âm thanh.'"
)

# 2. Add Audio Box right after the instructional text in Edit Modal
target_1 = """                                      </div>
                                      <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-indigo-600">Đáp án tiếng Anh chính xác</label>"""

replacement_1 = """                                      </div>
                                      {currentType === 'listen-fill' && (
                                        <div className="flex items-center justify-between bg-sky-50 border border-sky-200/80 p-3 rounded-xl">
                                          <div className="flex items-center gap-2 text-sky-900 text-xs font-bold">
                                            <Volume2 className="w-4 h-4 text-sky-600 shrink-0 animate-pulse" />
                                            <span>Âm thanh AI cho bài tập này:</span>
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

if target_1 in content:
    content = content.replace(target_1, replacement_1)
else:
    print("target_1 not found!")

# 3. Add Audio Box right after the instructional text in Create Modal
target_2 = """                                  </div>
                                  <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-indigo-600">Đáp án tiếng Anh chính xác</label>"""

replacement_2 = """                                  </div>
                                  {currentType === 'listen-fill' && (
                                    <div className="flex items-center justify-between bg-sky-50 border border-sky-200/80 p-3 rounded-xl">
                                      <div className="flex items-center gap-2 text-sky-900 text-xs font-bold">
                                        <Volume2 className="w-4 h-4 text-sky-600 shrink-0 animate-pulse" />
                                        <span>Âm thanh AI cho bài tập này:</span>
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

if target_2 in content:
    content = content.replace(target_2, replacement_2)
else:
    print("target_2 not found!")

# Check if playTextToSpeech is defined
if 'playTextToSpeech' not in content:
    func_def = """
const playTextToSpeech = (text: string, rate: number = 1.0) => {
  if (!text) return;
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = rate;
    window.speechSynthesis.speak(utterance);
  }
};
"""
    content = content.replace(
        "export default function HomeworkManagement",
        func_def + "\nexport default function HomeworkManagement"
    )

with open('src/components/HomeworkManagement.tsx', 'w') as f:
    f.write(content)
