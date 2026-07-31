const fs = require('fs');
let code = fs.readFileSync('src/components/HomeworkManagement.tsx', 'utf8');

const targetStr = `      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },`;

const replaceStr = `      const userApiKey = localStorage.getItem('user_gemini_api_key');
      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(userApiKey ? { 'x-gemini-api-key': userApiKey } : {})
        },`;

if (code.includes(targetStr)) {
  code = code.replace(targetStr, replaceStr);
  fs.writeFileSync('src/components/HomeworkManagement.tsx', code);
  console.log("Replaced API Key logic in HomeworkManagement.tsx");
} else {
  console.log("Could not find targetStr in HomeworkManagement.tsx");
}
