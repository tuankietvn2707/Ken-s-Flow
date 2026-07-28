const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf-8');

const explainEndpoint = `
app.post("/api/explain-question", async (req, res) => {
  try {
    const { question } = req.body;
    const apiKey = process.env.USER_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(401).json({ error: "Vui lòng cấu hình USER_GEMINI_API_KEY" });
    }
    const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
    
    let questionText = question.questionText || "";
    let correctText = question.correctText || "";
    if (question.type === 'multiple-choice') {
      correctText = question.options ? question.options[question.correctOptionIndex || 0] : "";
    } else if (question.type === 'cloze') {
      correctText = (question.clozeAnswers || []).join(", ");
    } else if (question.type === 'ordering') {
      correctText = question.correctText || "";
    }

    const prompt = \`Hãy giải thích ngắn gọn, dễ hiểu và cực kỳ chính xác tại sao đáp án "$\{correctText\}" lại là đáp án đúng cho câu hỏi "$\{questionText\}". 
Yêu cầu:
- Viết bằng tiếng Việt.
- Rất ngắn gọn (1-3 câu).
- Bạn có thể dùng markdown để in đậm (**text**) hoặc gạch chân (__text__) các từ khóa quan trọng để học sinh dễ nhớ.
- Tuyệt đối không sinh thêm câu hỏi hay đáp án khác, chỉ tập trung giải thích lý do.\`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: [{ role: 'user', parts: [{ text: prompt }] }]
    });

    res.json({ explanation: response.text });
  } catch (error: any) {
    console.error("AI Explain error:", error);
    res.status(500).json({ error: error.message || "Lỗi AI" });
  }
});
`;

content = content.replace('async function startServer()', explainEndpoint + '\nasync function startServer()');
fs.writeFileSync('server.ts', content);
