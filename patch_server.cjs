const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const targetStr = `6. Dạng nghe và điền (type: "listen-fill"): Câu hỏi âm thanh nghe và điền từ. Học sinh sẽ lắng nghe đoạn âm thanh câu tiếng Anh và sắp xếp các từ xáo trộn thành câu đúng. Đặt câu tiếng Anh hoàn chỉnh trong "correctText" (ví dụ: "Nice to meet you"). Đặt các từ đơn xáo trộn trong "options" (ví dụ: ["meet", "Nice", "you", "to"]). Đặt "questionText" là "Lắng nghe và sắp xếp các từ thành câu đúng:".`;

const replaceStr = `6. Dạng nghe và điền (type: "listen-fill"): Câu hỏi âm thanh nghe và điền từ. Học sinh sẽ lắng nghe đoạn âm thanh câu tiếng Anh và gõ lại câu hoàn chỉnh. Đặt câu tiếng Anh hoàn chỉnh trong "correctText" (ví dụ: "Nice to meet you"). Đặt "questionText" là "Lắng nghe và gõ lại câu:". Không cần mảng options.`;

if (code.includes(targetStr)) {
  code = code.replace(targetStr, replaceStr);
  fs.writeFileSync('server.ts', code);
  console.log("Replaced successfully in server.ts");
} else {
  console.log("Could not find targetStr in server.ts");
}
