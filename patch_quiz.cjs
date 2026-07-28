const fs = require('fs');
let content = fs.readFileSync('src/components/student-portal/DuolingoQuiz.tsx', 'utf-8');

const searchTarget = `                    <p className="text-sm font-bold opacity-80 mt-1">
                      {(currentType === 'essay' || currentType === 'audio')
                        ? 'Bài làm tự luận này của bạn đã được ghi nhận và đang chờ giáo viên chấm điểm.'
                        : (isAnswerCorrect ? 'Bộ não của bạn đang học tập siêu tốc đấy! 🔥' : wrongDetails)
                      }
                    </p>
                  </div>`;

const replacement = `                    <p className="text-sm font-bold opacity-80 mt-1">
                      {(currentType === 'essay' || currentType === 'audio')
                        ? 'Bài làm tự luận này của bạn đã được ghi nhận và đang chờ giáo viên chấm điểm.'
                        : (isAnswerCorrect ? 'Bộ não của bạn đang học tập siêu tốc đấy! 🔥' : wrongDetails)
                      }
                    </p>
                    {(currentType !== 'essay' && currentType !== 'audio' && currentQuestion.explanation) && (
                      <div className={\`mt-2.5 text-[13.5px] p-3 rounded-xl border leading-relaxed \${
                        isAnswerCorrect 
                          ? 'text-emerald-900 bg-emerald-50/80 border-emerald-200' 
                          : 'text-rose-900 bg-rose-50/80 border-rose-200'
                      }\`}>
                        <span className="font-black mr-1 uppercase tracking-wider text-[11px] opacity-80 block mb-0.5">Giải thích chi tiết:</span> 
                        <span className="font-semibold" dangerouslySetInnerHTML={{ 
                          __html: currentQuestion.explanation.replace(/\\*\\*(.*?)\\*\\*/g, '<strong class="font-black">$1</strong>').replace(/__(.*?)__/g, '<strong class="font-black">$1</strong>').replace(/\\n/g, '<br/>') 
                        }} />
                      </div>
                    )}
                  </div>`;

content = content.replace(searchTarget, replacement);
fs.writeFileSync('src/components/student-portal/DuolingoQuiz.tsx', content);
