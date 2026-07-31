const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  /const apiKey = process\.env\.USER_GEMINI_API_KEY \|\| process\.env\.GEMINI_API_KEY;/g,
  'const apiKey = req.headers["x-gemini-api-key"] || process.env.USER_GEMINI_API_KEY || process.env.GEMINI_API_KEY;'
);

fs.writeFileSync('server.ts', code);
console.log("Replaced API Key logic in server.ts globally");
