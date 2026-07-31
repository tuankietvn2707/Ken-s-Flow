const fs = require('fs');
let code = fs.readFileSync('src/components/HomeworkManagement.tsx', 'utf8');

const targetStrApi = `      const userApiKey = localStorage.getItem('user_gemini_api_key');
      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(userApiKey ? { 'x-gemini-api-key': userApiKey } : {})
        },`;

const replaceStrApi = `      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },`;

if (code.includes(targetStrApi)) {
  code = code.replace(targetStrApi, replaceStrApi);
}

const configureApiKeyFnPattern = /const handleConfigureApiKey = \(\) => \{[\s\S]*?toast\.success\('Đã lưu Gemini API Key cá nhân!'\);\s*\}\s*\}\s*};\s*/;
code = code.replace(configureApiKeyFnPattern, '');

const targetStrBtn1 = `                            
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

const replaceStrBtn1 = `                            {false && (
                              <button
                                type="button"
                                onClick={handleGenerateQuiz}
                                disabled={isGeneratingQuiz || !editTopic}`;
code = code.replace(targetStrBtn1, replaceStrBtn1);

const targetStrBtn2 = `                        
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

const replaceStrBtn2 = `                        {/* Dummy */}
                        {false && (
                          <button
                            type="button"
                            onClick={handleGenerateQuiz}
                            disabled={isGeneratingQuiz || !assignTopic}`;
code = code.replace(targetStrBtn2, replaceStrBtn2);

fs.writeFileSync('src/components/HomeworkManagement.tsx', code);
console.log("Reverted UI in HomeworkManagement.tsx");
