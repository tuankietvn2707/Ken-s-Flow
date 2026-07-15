import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  app.post("/api/chat", async (req, res) => {
    const { messages, prompt, systemInstruction } = req.body;

    try {
      let geminiContents;
      let openaiMessages = [];

      if (systemInstruction) {
        openaiMessages.push({ role: 'system', content: systemInstruction });
      }

      if (messages) {
        geminiContents = messages;
        openaiMessages.push(...messages.map((m: any) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.parts.map((p: any) => p.text || '').join('\n')
        })));
      } else if (prompt) {
        geminiContents = prompt;
        openaiMessages.push({ role: 'user', content: prompt });
      } else {
        return res.status(400).json({ error: "Missing messages or prompt" });
      }

      const envApiKey = process.env.GEMINI_API_KEY;
      const fallbackApiKey = "AQ.Ab8RN6L0e_di0iAtWDDe5RomwthRLLB1N7QAmA2xn-OEOSWSkg";
      
      let geminiSuccess = false;
      let geminiReply = '';

      // 1. Try process.env.GEMINI_API_KEY
      if (envApiKey) {
        try {
          const ai = new GoogleGenAI({
            apiKey: envApiKey,
            httpOptions: {
              headers: {
                'User-Agent': 'aistudio-build',
              }
            }
          });
          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: geminiContents,
            config: {
              ...(systemInstruction ? { systemInstruction } : {}),
              temperature: 0.7,
            }
          });
          geminiReply = response.text || '';
          geminiSuccess = true;
          return res.json({ reply: geminiReply, model: 'Gemini' });
        } catch (geminiError: any) {
          console.warn('Gemini with process.env.GEMINI_API_KEY failed, trying fallback key. Error:', geminiError?.message || String(geminiError));
        }
      }

      // 2. Try hardcoded fallbackApiKey
      if (!geminiSuccess && fallbackApiKey && fallbackApiKey !== envApiKey) {
        try {
          const ai = new GoogleGenAI({
            apiKey: fallbackApiKey,
            httpOptions: {
              headers: {
                'User-Agent': 'aistudio-build',
              }
            }
          });
          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: geminiContents,
            config: {
              ...(systemInstruction ? { systemInstruction } : {}),
              temperature: 0.7,
            }
          });
          geminiReply = response.text || '';
          geminiSuccess = true;
          return res.json({ reply: geminiReply, model: 'Gemini' });
        } catch (geminiError: any) {
          console.warn('Gemini with fallback key failed. Error:', geminiError?.message || String(geminiError));
        }
      }

      // 3. Fallback to OpenAI if Gemini failed
      if (!geminiSuccess && process.env.OPENAI_API_KEY) {
        try {
          const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
          const response = await openai.chat.completions.create({
            model: 'gpt-4o',
            messages: openaiMessages as any,
            temperature: 0.7,
          });
          return res.json({ reply: response.choices[0].message.content || '', model: 'ChatGPT' });
        } catch (openaiError: any) {
          console.error('OpenAI failed too. Error:', openaiError?.message || String(openaiError));
        }
      }

      // 4. Local Rule-Based Backup Response as a safe fallback instead of throwing error
      const lastUserMessage = messages && messages.length > 0 
        ? messages[messages.length - 1].parts[0].text 
        : prompt || '';
      
      let reply = '';
      const textLower = String(lastUserMessage || '').toLowerCase();
      if (textLower.includes('chào') || textLower.includes('hello') || textLower.includes('hi')) {
        reply = "Xin chào! Hiện tại hệ thống AI đang quá tải hoặc chưa được cấu hình khóa API (API Key) chính thức. Tôi là trợ lý ảo thông minh dự phòng của TutorFlow. Tôi có thể giúp gì cho bạn hôm nay?";
      } else if (textLower.includes('homework') || textLower.includes('bài tập') || textLower.includes('giao bài')) {
        reply = "Tính năng giao bài tập (Homework) cho phép bạn soạn câu hỏi trắc nghiệm trực tuyến hoặc tải lên tệp đính kèm (PDF, Word, ảnh). Bạn có thể giao bài tập trực tiếp từ mục 'Homework Management' bằng cách chọn 'Assign Supplementary Homework', hoặc thông qua mục quản lý của từng 'Lớp học'.";
      } else if (textLower.includes('học viên') || textLower.includes('student') || textLower.includes('cổng')) {
        reply = "Cổng Học viên (Student Portal) là nơi học viên có thể đăng nhập để làm bài tập phản xạ (Duolingo Quiz), xem lịch học, lịch sử học tập, và nhận phản hồi điểm số trực tiếp. Mọi thay đổi của học viên đều được tự động lưu nháp an toàn mỗi 2 giây.";
      } else if (textLower.includes('lương') || textLower.includes('salary') || textLower.includes('slip')) {
        reply = "Hệ thống TutorFlow hỗ trợ tính lương tự động cho gia sư và tạo phiếu lương (Salary Slip) chi tiết dựa trên số buổi học và mức thù lao đã cấu hình. Bạn có thể xuất và quản lý phiếu lương trong mục 'Salary Tracker'.";
      } else {
        reply = "Cảm ơn câu hỏi của bạn! Hiện tại các dịch vụ AI kết nối ngoài (Gemini/OpenAI) tạm thời chưa được liên kết thành công hoặc đang quá tải. Đây là tính năng trợ lý ảo dự phòng của TutorFlow. Để AI hoạt động đầy đủ tính năng, vui lòng thêm khóa `GEMINI_API_KEY` hợp lệ vào cài đặt môi trường của bạn.";
      }
      return res.json({ reply, model: 'Hệ thống Dự phòng (Backup)' });
    } catch (error: any) {
      console.error("Chat API error:", error);
      res.status(500).json({ error: error.message || String(error) });
    }
  });

  if (process.env.NODE_ENV !== "production") {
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

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
