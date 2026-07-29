with open('src/components/student-portal/DuolingoQuiz.tsx') as f:
    content = f.read()

old_block = """              <motion.div
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 100, opacity: 0 }}
                className={`py-6 px-6 md:px-12 border-t-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
                  isAnswerCorrect 
                    ? 'bg-emerald-100 border-emerald-500 text-emerald-900' 
                    : 'bg-rose-100 border-rose-400 text-rose-900'
                }`}
              >
                <div className="flex items-start gap-3 w-full flex-1 min-w-0">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                    isAnswerCorrect ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                  }`}>
                    {isAnswerCorrect ? <Check className="w-6 h-6 stroke-[3]" /> : <X className="w-6 h-6 stroke-[3]" />}
                  </div>
                  <div className="flex-1 w-full min-w-0 text-left">
                    <h4 className="text-lg font-black leading-tight">
                      {(currentType === 'essay' || currentType === 'audio') 
                        ? (currentType === 'audio' ? 'Đã lưu bản ghi âm! 🎙️' : 'Đã lưu bài viết! 📝')
                        : (isAnswerCorrect ? (currentPraise || 'Chính xác tuyệt vời! 🎉') : 'Chưa chính xác! 😢')
                      }
                    </h4>
                    <p className="text-sm font-bold opacity-80 mt-1">
                      {(currentType === 'essay' || currentType === 'audio')
                        ? 'Bài làm tự luận này của bạn đã được ghi nhận và đang chờ giáo viên chấm điểm.'
                        : (isAnswerCorrect ? 'Bộ não của bạn đang học tập siêu tốc đấy! 🔥' : wrongDetails)
                      }
                    </p>
                    {currentQuestion.explanation && (
                      <div className={`mt-2.5 text-[13.5px] p-3 rounded-xl border leading-relaxed text-justify [text-align-last:left] w-full ${
                        isAnswerCorrect 
                          ? 'text-emerald-900 bg-emerald-50/80 border-emerald-200' 
                          : 'text-rose-900 bg-rose-50/80 border-rose-200'
                      }`}>
                        <span className="font-black mr-1 uppercase tracking-wider text-[11px] opacity-80 block mb-0.5 text-left">GIẢI THÍCH CHI TIẾT:</span> 
                        <span className="font-medium text-justify [text-align-last:left] block" dangerouslySetInnerHTML={{ 
                          __html: currentQuestion.explanation.replace(/\*\*(.*?)\*\*/g, '<strong class="font-black">$1</strong>').replace(/__(.*?)__/g, '<strong class="font-black">$1</strong>').replace(/\\n/g, '<br/>') 
                        }} />
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCheckedState('idle');
                    handleNext();
                  }}
                  className={`px-8 py-4 rounded-2xl font-black text-sm text-white border-b-4 transition-all uppercase tracking-wider cursor-pointer whitespace-nowrap w-full sm:w-auto ${
                    isAnswerCorrect 
                      ? 'bg-emerald-500 hover:bg-emerald-600 border-emerald-700 active:border-b-0 active:translate-y-1' 
                      : 'bg-rose-500 hover:bg-rose-600 border-rose-700 active:border-b-0 active:translate-y-1'
                  }`}
                >
                  {currentIndex === totalQuestions - 1 ? 'Hoàn thành bài học' : 'Tiếp tục thôi'}
                </button>
              </motion.div>"""

new_block = """              <motion.div
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 100, opacity: 0 }}
                className={`py-4 sm:py-6 px-4 sm:px-6 md:px-12 border-t-4 flex flex-col gap-4 ${
                  isAnswerCorrect 
                    ? 'bg-emerald-100 border-emerald-500 text-emerald-900' 
                    : 'bg-rose-100 border-rose-400 text-rose-900'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 w-full">
                  <div className="flex items-start sm:items-center gap-3 w-full flex-1 min-w-0">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                      isAnswerCorrect ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                    }`}>
                      {isAnswerCorrect ? <Check className="w-6 h-6 stroke-[3]" /> : <X className="w-6 h-6 stroke-[3]" />}
                    </div>
                    <div className="flex-1 w-full min-w-0 text-left">
                      <h4 className="text-lg font-black leading-tight">
                        {(currentType === 'essay' || currentType === 'audio') 
                          ? (currentType === 'audio' ? 'Đã lưu bản ghi âm! 🎙️' : 'Đã lưu bài viết! 📝')
                          : (isAnswerCorrect ? (currentPraise || 'Chính xác tuyệt vời! 🎉') : 'Chưa chính xác! 😢')
                        }
                      </h4>
                      <p className="text-sm font-bold opacity-80 mt-1">
                        {(currentType === 'essay' || currentType === 'audio')
                          ? 'Bài làm tự luận này của bạn đã được ghi nhận và đang chờ giáo viên chấm điểm.'
                          : (isAnswerCorrect ? 'Bộ não của bạn đang học tập siêu tốc đấy! 🔥' : wrongDetails)
                        }
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCheckedState('idle');
                      handleNext();
                    }}
                    className={`hidden sm:block px-8 py-4 rounded-2xl font-black text-sm text-white border-b-4 transition-all uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                      isAnswerCorrect 
                        ? 'bg-emerald-500 hover:bg-emerald-600 border-emerald-700 active:border-b-0 active:translate-y-1' 
                        : 'bg-rose-500 hover:bg-rose-600 border-rose-700 active:border-b-0 active:translate-y-1'
                    }`}
                  >
                    {currentIndex === totalQuestions - 1 ? 'Hoàn thành bài học' : 'Tiếp tục thôi'}
                  </button>
                </div>
                
                {currentQuestion.explanation && (
                  <div className={`mt-1 sm:mt-0 text-[13.5px] p-4 rounded-xl border leading-relaxed w-full ${
                    isAnswerCorrect 
                      ? 'text-emerald-900 bg-emerald-50/80 border-emerald-200' 
                      : 'text-rose-900 bg-rose-50/80 border-rose-200'
                  }`}>
                    <span className="font-black mr-1 uppercase tracking-wider text-[11px] opacity-80 block mb-1 text-left">GIẢI THÍCH CHI TIẾT:</span> 
                    <span className="font-medium text-justify block" dangerouslySetInnerHTML={{ 
                      __html: currentQuestion.explanation.replace(/\*\*(.*?)\*\*/g, '<strong class="font-black">$1</strong>').replace(/__(.*?)__/g, '<strong class="font-black">$1</strong>').replace(/\\n/g, '<br/>') 
                    }} />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setCheckedState('idle');
                    handleNext();
                  }}
                  className={`sm:hidden block w-full px-8 py-4 rounded-2xl font-black text-sm text-white border-b-4 transition-all uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                    isAnswerCorrect 
                      ? 'bg-emerald-500 hover:bg-emerald-600 border-emerald-700 active:border-b-0 active:translate-y-1' 
                      : 'bg-rose-500 hover:bg-rose-600 border-rose-700 active:border-b-0 active:translate-y-1'
                  }`}
                >
                  {currentIndex === totalQuestions - 1 ? 'Hoàn thành bài học' : 'Tiếp tục thôi'}
                </button>
              </motion.div>"""

if old_block in content:
    with open('src/components/student-portal/DuolingoQuiz.tsx', 'w') as f:
        f.write(content.replace(old_block, new_block))
    print("Replaced successfully.")
else:
    print("Could not find the block. Let's do it with sed or manually.")
