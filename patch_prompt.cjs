const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf-8');

const oldPromptBlock = `Bắt buộc trả về đúng cấu trúc mảng JSON gồm chính xác \${questionCount} phần tử câu hỏi. Mỗi câu hỏi tuân theo một trong các định dạng mẫu sau:

[
  {
    "type": "multiple-choice",
    "questionText": "Câu hỏi trắc nghiệm...",
    "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
    "correctOptionIndex": 0
  },
  {
    "type": "fill-blank",
    "questionText": "The weather is very ... today.",
    "correctText": "hot"
  },
  {
    "type": "cloze",
    "questionText": "I study English [1] because [2] is interesting.",
    "options": ["every day", "math", "it", "music"],
    "clozeAnswers": ["every day", "it"]
  },
  {
    "type": "audio",
    "questionText": "Hãy luyện đọc to câu sau: 'Learning English is fun and rewarding!'"
  },
  {
    "type": "ordering",
    "questionText": "Tôi học tiếng Anh mỗi ngày.",
    "correctText": "I study English every day",
    "options": ["English", "every", "study", "I", "day"]
  }
]\`;`;

const newPromptBlock = `Bắt buộc trả về đúng cấu trúc mảng JSON gồm chính xác \${questionCount} phần tử câu hỏi. Mỗi câu hỏi cần CÓ THÊM TRƯỜNG "explanation" chứa lời giải thích tiếng Việt ngắn gọn cho đáp án đúng (có thể dùng markdown in đậm **từ khóa**). Mỗi câu hỏi tuân theo một trong các định dạng mẫu sau:

[
  {
    "type": "multiple-choice",
    "questionText": "Câu hỏi trắc nghiệm...",
    "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
    "correctOptionIndex": 0,
    "explanation": "Lý do vì sao **Đáp án A** là lựa chọn chính xác dựa trên ngữ cảnh..."
  },
  {
    "type": "fill-blank",
    "questionText": "The weather is very ... today.",
    "correctText": "hot",
    "explanation": "**hot** là tính từ chỉ thời tiết phù hợp trong câu này."
  },
  {
    "type": "cloze",
    "questionText": "I study English [1] because [2] is interesting.",
    "options": ["every day", "math", "it", "music"],
    "clozeAnswers": ["every day", "it"],
    "explanation": "Vị trí [1] cần trạng từ chỉ thời gian **every day**, vị trí [2] cần đại từ **it** thay thế cho English."
  },
  {
    "type": "audio",
    "questionText": "Hãy luyện đọc to câu sau: 'Learning English is fun and rewarding!'",
    "explanation": "Chú ý phát âm nối âm ở từ **is** và **fun**."
  },
  {
    "type": "ordering",
    "questionText": "Tôi học tiếng Anh mỗi ngày.",
    "correctText": "I study English every day",
    "options": ["English", "every", "study", "I", "day"],
    "explanation": "Cấu trúc Chủ ngữ + Động từ + Tân ngữ: **I study English** + trạng ngữ **every day**."
  }
]\`;`;

content = content.replace(oldPromptBlock, newPromptBlock);
fs.writeFileSync('server.ts', content);
