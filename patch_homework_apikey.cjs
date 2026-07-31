const fs = require('fs');
let code = fs.readFileSync('src/components/HomeworkManagement.tsx', 'utf8');

const configureApiKeyFn = `
  const handleConfigureApiKey = () => {
    const currentKey = localStorage.getItem('user_gemini_api_key') || '';
    const newKey = window.prompt('Nhập Gemini API Key của bạn (để trống nếu muốn dùng key mặc định của hệ thống):', currentKey);
    if (newKey !== null) {
      if (newKey.trim() === '') {
        localStorage.removeItem('user_gemini_api_key');
        toast.success('Đã xóa API Key cá nhân, hệ thống sẽ dùng key mặc định.');
      } else {
        localStorage.setItem('user_gemini_api_key', newKey.trim());
        toast.success('Đã lưu Gemini API Key cá nhân!');
      }
    }
  };
`;

if (!code.includes('handleConfigureApiKey')) {
  code = code.replace('const handleGenerateQuiz = async () => {', configureApiKeyFn + '\n  const handleGenerateQuiz = async () => {');
}

const targetStr1 = `                            {!quizGenFile && (
                              <button
                                type="button"
                                onClick={handleGenerateQuiz}
                                disabled={isGeneratingQuiz || !editTopic}`;

const replaceStr1 = `                            {!quizGenFile && (
                              <button
                                type="button"
                                onClick={handleGenerateQuiz}
                                disabled={isGeneratingQuiz || !editTopic}
                                className="px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 bg-indigo-100 hover:bg-indigo-200 disabled:opacity-50 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-sm border-none"
                              >
                                <Sparkles className={\`w-3.5 h-3.5 \${isGeneratingQuiz ? 'animate-spin' : ''}\`} /> 
                                Tạo từ Chủ đề
                              </button>
                            )}
                            
                            <button
                              type="button"
                              onClick={handleConfigureApiKey}
                              className="px-2.5 py-1.5 text-[11px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer shadow-sm border-none ml-auto"
                              title="Cài đặt API Key AI cá nhân"
                            >
                              Key AI
                            </button>
                            
                            {/* Dummy to avoid syntax error in original structure */}
                            {false && (
                              <button
                                type="button"
                                onClick={handleGenerateQuiz}
                                disabled={isGeneratingQuiz || !editTopic}`;

const targetStr2 = `                        {!quizGenFile && (
                          <button
                            type="button"
                            onClick={handleGenerateQuiz}
                            disabled={isGeneratingQuiz || !assignTopic}`;

const replaceStr2 = `                        {!quizGenFile && (
                          <button
                            type="button"
                            onClick={handleGenerateQuiz}
                            disabled={isGeneratingQuiz || !assignTopic}
                            className="px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 bg-indigo-100 hover:bg-indigo-200 disabled:opacity-50 rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-sm border-none"
                          >
                            <Sparkles className={\`w-3.5 h-3.5 \${isGeneratingQuiz ? 'animate-spin' : ''}\`} /> 
                            Tạo từ Chủ đề
                          </button>
                        )}
                        
                        <button
                          type="button"
                          onClick={handleConfigureApiKey}
                          className="px-2.5 py-1.5 text-[11px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer shadow-sm border-none ml-auto"
                          title="Cài đặt API Key AI cá nhân"
                        >
                          Key AI
                        </button>

                        {/* Dummy */}
                        {false && (
                          <button
                            type="button"
                            onClick={handleGenerateQuiz}
                            disabled={isGeneratingQuiz || !assignTopic}`;

if (code.includes(targetStr1)) {
  code = code.replace(targetStr1, replaceStr1);
}
if (code.includes(targetStr2)) {
  code = code.replace(targetStr2, replaceStr2);
}

fs.writeFileSync('src/components/HomeworkManagement.tsx', code);
console.log("Patched HomeworkManagement API Key button");
