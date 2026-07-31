const fs = require('fs');
let code = fs.readFileSync('src/utils/audioUtils.ts', 'utf8');

const targetStr = `    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },`;

const replaceStr = `    const userApiKey = localStorage.getItem('user_gemini_api_key');
    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(userApiKey ? { 'x-gemini-api-key': userApiKey } : {})
      },`;

if (code.includes(targetStr)) {
  code = code.replace(targetStr, replaceStr);
  fs.writeFileSync('src/utils/audioUtils.ts', code);
  console.log("Replaced API Key logic in audioUtils.ts");
} else {
  console.log("Could not find targetStr in audioUtils.ts");
}
