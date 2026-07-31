const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  /req\.headers\["x-gemini-api-key"\]/g,
  '(req.headers["x-gemini-api-key"] as string)'
);

fs.writeFileSync('server.ts', code);
console.log("Fixed API Key logic in server.ts globally");
