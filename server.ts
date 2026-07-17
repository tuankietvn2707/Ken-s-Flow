import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
app.use(express.json({ limit: "50mb" }));

// API routes FIRST
app.post("/api/generate-quiz", async (req, res) => {
  try {
    const { topic, fileData, fileType, count } = req.body;
    
    const apiKey = process.env.USER_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      return res.status(401).json({ error: "Vui lòng cấu hình USER_GEMINI_API_KEY trong menu Settings > Environment Variables." });
    }

    const ai = new GoogleGenAI({ apiKey });
    
    const questionCount = count ? parseInt(count, 10) : 5;
    
    let prompt = `Bạn là một giáo viên chuyên nghiệp. Hãy tạo đúng chính xác ${questionCount} câu hỏi bài tập (quiz) liên quan đến chủ đề hoặc dựa trên nội dung tài liệu đính kèm: "${topic || 'Bài tập tổng hợp'}".
Bạn bắt buộc phải tạo xen kẽ hoặc phân bổ đều giữa các dạng câu hỏi sau đây để học sinh luyện tập phong phú (nếu số câu hỏi ít hơn số dạng thì chọn một số dạng phù hợp):
1. Dạng trắc nghiệm (type: "multiple-choice"): câu hỏi có 4 lựa chọn trong mảng "options", chọn đáp án đúng "correctOptionIndex" theo số thứ tự 0, 1, 2, 3.
2. Dạng điền khuyết câu (type: "fill-blank"): câu hỏi điền từ hoặc cụm từ ngắn vào ô trống. Câu hỏi nên chứa ký tự "..." để biểu thị vị trí trống. Có trường "correctText" chứa đáp án chính xác bằng văn bản.
3. Dạng điền từ vào đoạn văn (type: "cloze"): Một đoạn văn có các chỗ trống được đánh số dạng [1], [2], [3],... Học sinh chọn từ trong hộp từ gợi ý (options) để điền vào. Có trường "clozeAnswers" là một mảng chuỗi chứa đáp án đúng cho từng vị trí theo thứ tự [1], [2], [3],... và trường "options" chứa danh sách tất cả các từ gợi ý để chọn (bao gồm đáp án đúng và một số từ gây nhiễu).
4. Dạng tự luận / ghi âm phát âm (type: "audio"): Câu hỏi yêu cầu học sinh luyện đọc một câu tiếng Anh/tiếng Việt hoặc trình bày phát âm và ghi âm giọng đọc lại.
5. Dạng sắp xếp câu (type: "ordering"): Yêu cầu học sinh sắp xếp các từ xáo trộn thành câu tiếng Anh hoàn chỉnh, đúng ngữ pháp. Đặt câu dịch tiếng Việt trong "questionText" (ví dụ: "Tôi muốn gọi một tách trà."). Đặt câu tiếng Anh hoàn chỉnh chính xác trong "correctText" (ví dụ: "I would like to order a cup of tea."). Đặt danh sách mảng chứa các từ tiếng Anh đơn lẻ của câu đó nhưng đã được xáo trộn ngẫu nhiên vào trường "options" (ví dụ: ["order", "tea.", "I", "like", "would", "a", "of", "to", "cup"]).

Hãy đảm bảo các câu hỏi này bám sát nội dung tài liệu đính kèm (nếu có) hoặc chủ đề được chỉ định.

Trả về KẾT QUẢ DUY NHẤT LÀ MỘT CHUỖI JSON HỢP LỆ (không có markdown formatting, không có backticks, không giải thích).
Bắt buộc trả về đúng cấu trúc mảng JSON gồm chính xác ${questionCount} phần tử câu hỏi. Mỗi câu hỏi tuân theo một trong các định dạng mẫu sau:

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
]`;

    let response;
    
    if (fileData && fileType && (fileType.startsWith('image/') || fileType === 'application/pdf')) {
      // Robust base64 cleaning to prevent "The string did not match the expected pattern" error
      let cleanBase64 = fileData;
      if (cleanBase64.includes(',')) {
        cleanBase64 = cleanBase64.split(',')[1];
      }
      cleanBase64 = cleanBase64.replace(/\s/g, ''); // Remove spaces, tabs, newlines
      cleanBase64 = cleanBase64.replace(/-/g, '+').replace(/_/g, '/'); // URL-safe to standard base64
      
      const padNeeded = (4 - (cleanBase64.length % 4)) % 4;
      if (padNeeded > 0) {
        cleanBase64 += '='.repeat(padNeeded);
      }

      response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: fileType,
                  data: cleanBase64
                }
              }
            ]
          }
        ],
        config: {
            responseMimeType: "application/json",
        }
      });
    } else {
      response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }]
          }
        ],
        config: {
            responseMimeType: "application/json",
        }
      });
    }

    const text = response.text;
    if (!text) {
      throw new Error("Không có phản hồi từ AI");
    }

    let quizData;
    try {
      quizData = JSON.parse(text);
    } catch (e) {
      // Try to clean up markdown if any
      const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      quizData = JSON.parse(cleanedText);
    }

    res.json(quizData);
  } catch (error: any) {
    console.error("AI Generation error:", error);
    
    // Check for API Key invalid error
    if (error.message && error.message.includes('API key not valid')) {
       return res.status(401).json({ error: "API Key không hợp lệ. Vui lòng tạo key mới trên Google AI Studio và đặt tên là USER_GEMINI_API_KEY trong phần Secrets." });
    }

    res.status(500).json({ error: error.message || "Lỗi khi tạo quiz bằng AI" });
  }
});

async function startServer() {

  const PORT = 3000;

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Only bind port when not running as a Vercel Serverless Function
  if (!process.env.VERCEL) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  }
}

startServer();

export default app;
