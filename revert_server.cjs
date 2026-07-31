const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  /const apiKey = \(req\.headers\["x-gemini-api-key"\] as string\) \|\| process\.env\.USER_GEMINI_API_KEY \|\| process\.env\.GEMINI_API_KEY;/g,
  'const apiKey = process.env.USER_GEMINI_API_KEY || process.env.GEMINI_API_KEY;'
);

fs.writeFileSync('server.ts', code);
console.log("Reverted API Key logic in server.ts");
