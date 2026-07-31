import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
app.use(express.json({ limit: "50mb" }));

function pcmToWav(pcmBuffer: Buffer, sampleRate: number = 24000, numChannels: number = 1, bitsPerSample: number = 16): Buffer {
  const header = Buffer.alloc(44);
  const dataSize = pcmBuffer.length;
  const fileSize = dataSize + 36;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;

  header.write('RIFF', 0);
  header.writeUInt32LE(fileSize, 4);
  header.write('WAVE', 8);

  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);

  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

// API routes FIRST
app.post("/api/generate-quiz", async (req, res) => {
  try {
    const { topic, fileData, fileType, count } = req.body;
    
    const apiKey = process.env.USER_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      return res.status(401).json({ error: "Vui lòng cấu hình USER_GEMINI_API_KEY trong menu Settings > Environment Variables." });
    }

    const ai = new GoogleGenAI({ 
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    
    const questionCount = count ? parseInt(count, 10) : 5;
    
    const systemInstruction = `Bạn là một giáo viên chuyên nghiệp và cực kỳ cẩn thận. Nhiệm vụ của bạn là tạo các câu hỏi bài tập (quiz) chính xác cho học sinh. BẮT BUỘC MỖI CÂU HỎI TẠO RA ĐỀU PHẢI CÓ GIẢI THÍCH ĐÁP ÁN RÕ RÀNG (trường "explanation").
${fileData ? "BẮT BUỘC TUYỆT ĐỐI: Mọi câu hỏi, câu trả lời, từ vựng, ngữ pháp, các câu ví dụ tiếng Anh/tiếng Việt PHẢI được lấy TRỰC TIẾP từ tài liệu/hình ảnh được đính kèm. KHÔNG ĐƯỢC tự bịa ra kiến thức hoặc lấy các câu ví dụ chung chung nằm ngoài tài liệu đính kèm. Bạn phải đọc và phân tích tài liệu đính kèm thật kỹ trước khi tạo câu hỏi." : "Hãy tạo các câu hỏi bám sát theo chủ đề được yêu cầu."}`;

    let prompt = `Bạn là một giáo viên chuyên nghiệp. Hãy tạo đúng chính xác ${questionCount} câu hỏi bài tập (quiz) dựa trên nội dung tài liệu đính kèm hoặc chủ đề được chỉ định: "${topic || 'Bài tập tổng hợp'}".

${fileData ? "QUY TẮC CỰC KỲ QUAN TRỌNG: Hãy phân tích kỹ tài liệu đính kèm và TRỰC TIẾP trích xuất từ vựng, ngữ pháp, câu giao tiếp, hoặc kiến thức trong tài liệu đó để đặt câu hỏi. Không được sử dụng các câu ví dụ chung chung bên ngoài. Đề bài của bạn phải trực tiếp kiểm tra sự hiểu biết của học sinh đối với tài liệu đính kèm này." : ""}

Bạn bắt buộc phải tạo xen kẽ hoặc phân bổ đều giữa các dạng câu hỏi sau đây để học sinh luyện tập phong phú (nếu số câu hỏi ít hơn số dạng thì chọn một số dạng phù hợp):
1. Dạng trắc nghiệm (type: "multiple-choice"): câu hỏi có 4 lựa chọn trong mảng "options", chọn đáp án đúng "correctOptionIndex" theo số thứ tự 0, 1, 2, 3.
2. Dạng điền khuyết câu (type: "fill-blank"): câu hỏi điền từ hoặc cụm từ ngắn vào ô trống. Câu hỏi nên chứa ký tự "..." để biểu thị vị trí trống. Có trường "correctText" chứa đáp án chính xác bằng văn bản.
3. Dạng điền từ vào đoạn văn (type: "cloze"): Một đoạn văn có các chỗ trống được đánh số dạng [1], [2], [3],... Học sinh chọn từ trong hộp từ gợi ý (options) để điền vào. Có trường "clozeAnswers" là một mảng chuỗi chứa đáp án đúng cho từng vị trí theo thứ tự [1], [2], [3],... và trường "options" chứa danh sách tất cả các từ gợi ý để chọn (bao gồm đáp án đúng và một số từ gây nhiễu).
4. Dạng tự luận / ghi âm phát âm (type: "audio"): Câu hỏi yêu cầu học sinh luyện đọc một câu tiếng Anh/tiếng Việt hoặc trình bày phát âm và ghi âm giọng đọc lại.
5. Dạng sắp xếp câu (type: "ordering"): Yêu cầu học sinh sắp xếp các từ xáo trộn thành câu tiếng Anh hoàn chỉnh, đúng ngữ pháp. Đặt câu dịch tiếng Việt trong "questionText" (ví dụ: "Tôi muốn gọi một tách trà."). Đặt câu tiếng Anh hoàn chỉnh chính xác trong "correctText" (ví dụ: "I would like to order a cup of tea."). Đặt danh sách mảng chứa các từ tiếng Anh đơn lẻ của câu đó nhưng đã được xáo trộn ngẫu nhiên vào trường "options" (ví dụ: ["order", "tea.", "I", "like", "would", "a", "of", "to", "cup"]).
6. Dạng nghe và điền (type: "listen-fill"): Câu hỏi âm thanh nghe và điền từ. Học sinh sẽ lắng nghe đoạn âm thanh câu tiếng Anh và sắp xếp các từ xáo trộn thành câu đúng. Đặt câu tiếng Anh hoàn chỉnh trong "correctText" (ví dụ: "Nice to meet you"). Đặt các từ đơn xáo trộn trong "options" (ví dụ: ["meet", "Nice", "you", "to"]). Đặt "questionText" là "Lắng nghe và sắp xếp các từ thành câu đúng:".

Trả về KẾT QUẢ DUY NHẤT LÀ MỘT CHUỖI JSON HỢP LỆ (không có markdown formatting, không có backticks, không giải thích).
Bắt buộc trả về đúng cấu trúc mảng JSON gồm chính xác ${questionCount} phần tử câu hỏi. MỌI CÂU HỎI TRONG MẢNG BẮT BUỘC CÓ TRƯỜNG "explanation" chứa lời giải thích tiếng Việt ngắn gọn, dễ hiểu cho đáp án đúng (dùng markdown in đậm **từ khóa** để làm nổi bật). Tuyệt đối không để trống "explanation". Mỗi câu hỏi tuân theo một trong các định dạng mẫu sau:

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
  },
  {
    "type": "listen-fill",
    "questionText": "Lắng nghe và sắp xếp các từ thành câu đúng:",
    "correctText": "Nice to meet you",
    "options": ["meet", "Nice", "you", "to"],
    "explanation": "Câu tiếng Anh đúng trong đoạn audio là **Nice to meet you**."
  }
]`;

    let response;
    
    if (fileData && fileType && (fileType.startsWith('image/') || fileType === 'application/pdf')) {
      let cleanBase64 = fileData;
      if (cleanBase64.includes(',')) {
        cleanBase64 = cleanBase64.split(',')[1];
      }
      cleanBase64 = cleanBase64.replace(/\s/g, '');
      cleanBase64 = cleanBase64.replace(/-/g, '+').replace(/_/g, '/');
      
      const padNeeded = (4 - (cleanBase64.length % 4)) % 4;
      if (padNeeded > 0) {
        cleanBase64 += '='.repeat(padNeeded);
      }

      response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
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
          systemInstruction,
          responseMimeType: "application/json",
        }
      });
    } else {
      response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }]
          }
        ],
        config: {
          systemInstruction,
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
      const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      quizData = JSON.parse(cleanedText);
    }

    if (Array.isArray(quizData)) {
      for (const q of quizData) {
        if ((q.type === 'listen-fill' || q.type === 'audio') && q.correctText && !q.audioData) {
          try {
            const ttsResp = await ai.models.generateContent({
              model: "gemini-3.1-flash-tts-preview",
              contents: [{ parts: [{ text: `Please speak with a natural British English accent: ${q.correctText}` }] }],
              config: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: "Kore" }
                  }
                }
              }
            });
            const inlineData = ttsResp.candidates?.[0]?.content?.parts?.[0]?.inlineData;
            if (inlineData?.data) {
              const pcmBuffer = Buffer.from(inlineData.data, 'base64');
              const wavBuffer = pcmToWav(pcmBuffer, 24000, 1, 16);
              q.audioData = wavBuffer.toString('base64');
            }
          } catch (e) {
            console.warn("TTS pre-generation failed for quiz question:", e);
          }
        }
      }
    }

    res.json(quizData);
  } catch (error: any) {
    console.error("AI Generation error:", error);
    
    if (error.message && error.message.includes('API key not valid')) {
       return res.status(401).json({ error: "API Key không hợp lệ. Vui lòng tạo key mới trên Google AI Studio và đặt tên là USER_GEMINI_API_KEY trong phần Secrets." });
    }

    res.status(500).json({ error: error.message || "Lỗi khi tạo quiz bằng AI" });
  }
});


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
    } else if (question.type === 'ordering' || question.type === 'listen-fill') {
      correctText = question.correctText || "";
    }

    const prompt = `Hãy giải thích ngắn gọn, dễ hiểu và cực kỳ chính xác tại sao đáp án "${correctText}" lại là đáp án đúng cho câu hỏi "${questionText}". 
Yêu cầu:
- Viết bằng tiếng Việt.
- Giải thích theo kiểu kiến thức chung thực tế, tự nhiên và mang tính ứng dụng cao thay vì trích dẫn tài liệu lý thuyết một cách cứng nhắc.
- Rất ngắn gọn (1-3 câu).
- Bạn có thể dùng markdown để in đậm (**text**) hoặc gạch chân (__text__) các từ khóa quan trọng để học sinh dễ nhớ.
- Tuyệt đối không sinh thêm câu hỏi hay đáp án khác, chỉ tập trung giải thích lý do.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts: [{ text: prompt }] }]
    });

    res.json({ explanation: response.text });
  } catch (error: any) {
    console.error("AI Explain error:", error);
    res.status(500).json({ error: error.message || "Lỗi AI" });
  }
});


app.post("/api/tts", async (req, res) => {
  try {
    const { text, gender } = req.body;
    const apiKey = process.env.USER_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(401).json({ error: "Vui lòng cấu hình USER_GEMINI_API_KEY" });
    }
    const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
    
    let voiceName = gender === 'Male' ? 'Puck' : 'Kore';
    
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Please speak with a natural British English accent: ${text}` }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }
          }
        }
      }
    });
    
    const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    const base64Audio = inlineData?.data;
    
    if (base64Audio) {
      const pcmBuffer = Buffer.from(base64Audio, 'base64');
      const wavBuffer = pcmToWav(pcmBuffer, 24000, 1, 16);
      const wavBase64 = wavBuffer.toString('base64');
      res.json({ audioData: wavBase64 });
    } else {
      res.status(500).json({ error: "No audio generated" });
    }
  } catch (error: any) {
    console.error("TTS error:", error);
    res.status(500).json({ error: error.message || "Lỗi tạo TTS" });
  }
});

async function startServer() {

  const PORT = 3000;

  if (!process.env.VERCEL) {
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

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  }
}

startServer();

export default app;
