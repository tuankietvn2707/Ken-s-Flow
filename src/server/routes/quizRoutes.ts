import type { Express, Request, Response } from "express";
import { createRateLimiter } from "../utils/rateLimiter.js";
import { generateContentWithFallback, generateTTSWithFallback } from "../utils/aiRunner.js";
import {
  decryptServerVaultPayload,
  sealQuizArrayOnServer,
  unsealQuizArrayOnServer,
  checkSingleQuizQuestionOnServer,
  gradeQuizSubmissionOnServer,
  verifyBookingWindowOnServer,
} from "../utils/quizVault.js";

export function registerQuizRoutes(app: Express): void {
  const aiRateLimit = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 25,
    bucket: "ai_gen",
  });
  const ttsRateLimit = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 60,
    bucket: "tts",
  });
  const quizCheckRateLimit = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 120,
    bucket: "quiz_security",
  });

  app.post("/api/generate-quiz", aiRateLimit, async (req: Request, res: Response) => {
    try {
      const { topic, fileData, fileType, count } = req.body || {};

      const parsedCount = count ? parseInt(String(count), 10) : 5;
      const questionCount = Number.isFinite(parsedCount)
        ? Math.min(Math.max(parsedCount, 1), 50)
        : 5;
      const safeTopic = String(topic || "Bài tập tổng hợp").slice(0, 500);

      const systemInstruction = `Bạn là một giáo viên chuyên nghiệp và cực kỳ cẩn thận. Nhiệm vụ của bạn là tạo các câu hỏi bài tập (quiz) chính xác cho học sinh. BẮT BUỘC MỖI CÂU HỎI TẠO RA ĐỀU PHẢI CÓ GIẢI THÍCH ĐÁP ÁN RÕ RÀNG (trường "explanation").
${fileData ? "BẮT BUỘC TUYỆT ĐỐI: Mọi câu hỏi, câu trả lời, từ vựng, ngữ pháp, các câu ví dụ tiếng Anh/tiếng Việt PHẢI được lấy TRỰC TIẾP từ tài liệu/hình ảnh được đính kèm. KHÔNG ĐƯỢC tự bịa ra kiến thức hoặc lấy các câu ví dụ chung chung nằm ngoài tài liệu đính kèm. Bạn phải đọc và phân tích tài liệu đính kèm thật kỹ trước khi tạo câu hỏi." : "Hãy tạo các câu hỏi bám sát theo chủ đề được yêu cầu."}`;

      const prompt = `Bạn là một giáo viên chuyên nghiệp. Hãy tạo đúng chính xác ${questionCount} câu hỏi bài tập (quiz) dựa trên nội dung tài liệu đính kèm hoặc chủ đề được chỉ định: "${safeTopic}".

${fileData ? "QUY TẮC CỰC KỲ QUAN TRỌNG: Hãy phân tích kỹ tài liệu đính kèm và TRỰC TIẾP trích xuất từ vựng, ngữ pháp, câu giao tiếp, hoặc kiến thức trong tài liệu đó để đặt câu hỏi. Không được sử dụng các câu ví dụ chung chung bên ngoài. Đề bài của bạn phải trực tiếp kiểm tra sự hiểu biết của học sinh đối với tài liệu đính kèm này." : ""}

Bạn bắt buộc phải tạo xen kẽ hoặc phân bổ đều giữa các dạng câu hỏi sau đây để học sinh luyện tập phong phú (nếu số câu hỏi ít hơn số dạng thì chọn một số dạng phù hợp):
1. Dạng trắc nghiệm (type: "multiple-choice"): câu hỏi có 4 lựa chọn trong mảng "options", chọn đáp án đúng "correctOptionIndex" theo số thứ tự 0, 1, 2, 3.
2. Dạng điền khuyết câu (type: "fill-blank"): câu hỏi điền từ hoặc cụm từ ngắn vào ô trống. Câu hỏi nên chứa ký tự "..." để biểu thị vị trí trống. Có trường "correctText" chứa đáp án chính xác bằng văn bản.
3. Dạng điền từ vào đoạn văn (type: "cloze"): Một đoạn văn có các chỗ trống được đánh số dạng [1], [2], [3],... Học sinh chọn từ trong hộp từ gợi ý (options) để điền vào. Có trường "clozeAnswers" là một mảng chuỗi chứa đáp án đúng cho từng vị trí theo thứ tự [1], [2], [3],... và trường "options" chứa danh sách tất cả các từ gợi ý để chọn (bao gồm đáp án đúng và một số từ gây nhiễu).
4. Dạng tự luận / ghi âm phát âm (type: "audio"): Câu hỏi yêu cầu học sinh luyện đọc một câu tiếng Anh/tiếng Việt hoặc trình bày phát âm và ghi âm giọng đọc lại.
5. Dạng sắp xếp câu (type: "ordering"): Yêu cầu học sinh sắp xếp các từ xáo trộn thành câu tiếng Anh hoàn chỉnh, đúng ngữ pháp. Đặt câu dịch tiếng Việt trong "questionText" (ví dụ: "Tôi muốn gọi một tách trà."). Đặt câu tiếng Anh hoàn chỉnh chính xác trong "correctText" (ví dụ: "I would like to order a cup of tea."). Đặt danh sách mảng chứa các từ tiếng Anh đơn lẻ của câu đó nhưng đã được xáo trộn ngẫu nhiên vào trường "options" (ví dụ: ["order", "tea.", "I", "like", "would", "a", "of", "to", "cup"]).
6. Dạng nghe và điền (type: "listen-fill"): Câu hỏi âm thanh nghe và điền từ. Học sinh sẽ lắng nghe đoạn âm thanh câu tiếng Anh và gõ lại câu hoàn chỉnh. Đặt câu tiếng Anh hoàn chỉnh trong "correctText" (ví dụ: "Nice to meet you"). Đặt "questionText" là "Lắng nghe và gõ lại câu:". Không cần mảng options.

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

      const rawText = await generateContentWithFallback({
        prompt,
        systemInstruction,
        fileData,
        fileType,
        responseJson: true,
      });

      let quizData;
      try {
        quizData = JSON.parse(rawText);
      } catch {
        const cleanedText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
        quizData = JSON.parse(cleanedText);
      }

      if (!Array.isArray(quizData) && quizData && Array.isArray((quizData as any).questions)) {
        quizData = (quizData as any).questions;
      }

      if (Array.isArray(quizData) && quizData.length <= 15) {
        const ttsTargets = quizData
          .filter((q) => (q.type === "listen-fill" || q.type === "audio") && q.correctText && !q.audioData)
          .slice(0, 3);
        await Promise.allSettled(
          ttsTargets.map(async (q) => {
            try {
              q.audioData = await Promise.race([
                generateTTSWithFallback(q.correctText),
                new Promise<string>((_, reject) => setTimeout(() => reject(new Error("TTS timeout")), 8000)),
              ]);
            } catch (e) {
              console.warn("TTS pre-generation skipped:", e);
            }
          })
        );
      }

      res.json(quizData);
    } catch (error: any) {
      console.error("AI Generation error:", error);
      res.status(500).json({ error: error.message || "Lỗi khi tạo quiz bằng AI" });
    }
  });

  app.post("/api/agent-homework-assist", aiRateLimit, async (req: Request, res: Response) => {
    try {
      const {
        agentMode = "build_from_material",
        topic,
        fileData,
        fileType,
        count,
        level = "auto",
        skillFocus = "balanced",
        customInstruction = "",
        currentQuestions = [],
      } = req.body || {};

      const parsedCount = count ? parseInt(String(count), 10) : 5;
      const questionCount = Number.isFinite(parsedCount)
        ? Math.min(Math.max(parsedCount, 1), 50)
        : 5;
      const safeTopic = String(topic || "Bài tập tiếng Anh tổng hợp").slice(0, 500);

      const safeCurrentQuestions = Array.isArray(currentQuestions)
        ? currentQuestions.slice(0, 30).map((q: any) => ({
            type: q?.type || "multiple-choice",
            questionText: q?.questionText || "",
            options: Array.isArray(q?.options) ? q.options : [],
            correctOptionIndex: q?.correctOptionIndex,
            correctText: q?.correctText,
            clozeAnswers: Array.isArray(q?.clozeAnswers) ? q.clozeAnswers : undefined,
            explanation: q?.explanation || "",
          }))
        : [];

      const systemInstruction = `Bạn là AI Pedagogical Agent chuyên nghiệp hỗ trợ giáo viên soạn và kiểm định bài tập.
BẮT BUỘC: Mọi câu hỏi phải có đáp án chuẩn xác tuyệt đối và trường "explanation" giải thích bằng tiếng Việt ngắn gọn, rõ ràng (in đậm từ khóa bằng **từ khóa**).
${fileData ? "Nếu có tài liệu đính kèm (ảnh, PDF hoặc văn bản), phải bám sát nội dung tài liệu đó." : ""}`;

      const prompt = `Thực hiện nhiệm vụ AI Agent cho bài tập:
- Chế độ Agent (agentMode): "${String(agentMode)}"
- Chủ đề (topic): "${safeTopic}"
- Số câu hỏi mục tiêu: ${questionCount}
- Trình độ (level): "${String(level)}"
- Trọng tâm kỹ năng (skillFocus): "${String(skillFocus)}"
${customInstruction ? `- Yêu cầu riêng từ giáo viên: "${String(customInstruction).slice(0, 1500)}"` : ""}
${safeCurrentQuestions.length > 0 ? `- Danh sách câu hỏi hiện có (${safeCurrentQuestions.length} câu): ${JSON.stringify(safeCurrentQuestions)}` : ""}

Hướng dẫn theo agentMode:
1. "build_from_material": Phân tích tài liệu/chủ đề -> Thiết kế đúng ${questionCount} câu hỏi đa dạng kỹ năng -> Kiểm định đáp án & giải thích.
2. "review_and_fix": Rà soát danh sách câu hỏi hiện có, sửa lỗi chính tả/ngữ pháp, chuẩn hóa đáp án và bổ sung đầy đủ "explanation". Nếu chưa có câu hỏi nào thì soạn mới ${questionCount} câu chuẩn hóa.
3. "expand_and_differentiate": Giữ kiến thức trọng tâm từ chủ đề/câu hỏi hiện có nhưng biến đổi thành ${questionCount} câu đa dạng dạng bài ("ordering", "cloze", "listen-fill", "fill-blank", "multiple-choice").
4. "custom_instruction": Thực hiện chính xác yêu cầu riêng của giáo viên với ${questionCount} câu hỏi chất lượng cao.

Các dạng câu hỏi hợp lệ cho mảng "questions":
- "multiple-choice": { "type": "multiple-choice", "questionText": "...", "options": ["A", "B", "C", "D"], "correctOptionIndex": 0, "explanation": "..." }
- "fill-blank": { "type": "fill-blank", "questionText": "... ... ...", "correctText": "...", "explanation": "..." }
- "cloze": { "type": "cloze", "questionText": "Đoạn văn có [1] và [2]...", "options": ["từ1", "từ2", "nhiễu"], "clozeAnswers": ["từ1", "từ2"], "explanation": "..." }
- "ordering": { "type": "ordering", "questionText": "Nghĩa tiếng Việt...", "correctText": "English sentence", "options": ["sentence", "English"], "explanation": "..." }
- "listen-fill": { "type": "listen-fill", "questionText": "Lắng nghe và chép lại câu tiếng Anh chính xác:", "correctText": "English sentence", "explanation": "..." }
- "audio": { "type": "audio", "questionText": "Hãy luyện đọc to câu sau: ...", "correctText": "English sentence", "explanation": "..." }

TRẢ VỀ DUY NHẤT 1 CHUỖI JSON HỢP LỆ (không markdown backticks) theo đúng schema:
{
  "agentSummary": "Tóm tắt ngắn gọn kết quả Agent vừa thực hiện bằng tiếng Việt",
  "pedagogicalNotes": {
    "extractedKeyPoints": ["Điểm ngữ pháp/từ vựng trọng tâm 1", "Điểm 2"],
    "difficultyAssessment": "Đánh giá độ khó ngắn gọn",
    "qualityAuditReport": "Kết quả kiểm định đáp án và giải thích"
  },
  "agentSteps": [
    { "agentName": "Phân tích mục tiêu & tài liệu", "status": "completed", "detail": "..." },
    { "agentName": "Thiết kế & chuẩn hóa câu hỏi", "status": "completed", "detail": "..." },
    { "agentName": "Kiểm định đáp án & giải thích", "status": "completed", "detail": "..." }
  ],
  "questions": [ ... ]
}`;

      const rawText = await generateContentWithFallback({
        prompt,
        systemInstruction,
        fileData,
        fileType,
        responseJson: true,
      });

      let parsed: any;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        const cleanedText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
        parsed = JSON.parse(cleanedText);
      }

      const questions = Array.isArray(parsed?.questions)
        ? parsed.questions
        : Array.isArray(parsed)
          ? parsed
          : [];

      if (questions.length <= 15) {
        const ttsTargets = questions
          .filter((q: any) => (q.type === "listen-fill" || q.type === "audio") && q.correctText && !q.audioData)
          .slice(0, 3);
        await Promise.allSettled(
          ttsTargets.map(async (q: any) => {
            try {
              q.audioData = await Promise.race([
                generateTTSWithFallback(q.correctText),
                new Promise<string>((_, reject) => setTimeout(() => reject(new Error("TTS timeout")), 8000)),
              ]);
            } catch (e) {
              console.warn("TTS pre-generation skipped for agent homework:", e);
            }
          })
        );
      }

      res.json({
        agentSummary: parsed?.agentSummary || `AI Agent đã xử lý xong ${questions.length} câu hỏi.`,
        pedagogicalNotes: parsed?.pedagogicalNotes || {
          extractedKeyPoints: [],
          difficultyAssessment: "",
          qualityAuditReport: "Đã kiểm tra cấu trúc đáp án và giải thích.",
        },
        agentSteps: Array.isArray(parsed?.agentSteps) ? parsed.agentSteps : [],
        questions,
      });
    } catch (error: any) {
      console.error("AI Homework Agent error:", error);
      res.status(500).json({ error: error.message || "Lỗi khi gọi AI Agent soạn bài tập" });
    }
  });

  app.post("/api/explain-question", aiRateLimit, async (req: Request, res: Response) => {
    try {
      const { question } = req.body || {};
      if (!question || typeof question !== "object") {
        return res.status(400).json({ error: "Dữ liệu câu hỏi không hợp lệ" });
      }

      const questionText = String(question.questionText || "").slice(0, 1000);
      let correctText = String(question.correctText || "").slice(0, 500);
      if (question.type === "multiple-choice") {
        correctText = question.options
          ? String(question.options[question.correctOptionIndex || 0] || "")
          : "";
      } else if (question.type === "cloze") {
        correctText = (question.clozeAnswers || []).join(", ");
      } else if (question.type === "ordering" || question.type === "listen-fill") {
        correctText = String(question.correctText || "");
      }

      const prompt = `Hãy giải thích ngắn gọn, dễ hiểu và cực kỳ chính xác tại sao đáp án "${correctText}" lại là đáp án đúng cho câu hỏi "${questionText}". 
Yêu cầu:
- Viết bằng tiếng Việt.
- Giải thích theo kiểu kiến thức chung thực tế, tự nhiên và mang tính ứng dụng cao thay vì trích dẫn tài liệu lý thuyết một cách cứng nhắc.
- Rất ngắn gọn (1-3 câu).
- Bạn có thể dùng markdown để in đậm (**text**) hoặc gạch chân (__text__) các từ khóa quan trọng để học sinh dễ nhớ.
- Tuyệt đối không sinh thêm câu hỏi hay đáp án khác, chỉ tập trung giải thích lý do.`;

      const explanation = await generateContentWithFallback({ prompt });

      res.json({ explanation });
    } catch (error: any) {
      console.error("AI Explain error:", error);
      res.status(500).json({ error: error.message || "Lỗi AI" });
    }
  });

  app.post("/api/generate-subtitles", aiRateLimit, async (req: Request, res: Response) => {
    try {
      const { title, context, duration, rawScript } = req.body || {};
      const approxDuration = duration && duration > 5 ? Math.round(Number(duration)) : 60;

      const systemInstruction = `Bạn là một trợ lý AI chuyên gia về phụ đề video bài giảng tiếng Anh (Captions & Subtitles Expert).
Nhiệm vụ của bạn là tạo các câu phụ đề song ngữ (Tiếng Anh + Dịch Tiếng Việt) chuẩn xác, tự nhiên và được canh mốc thời gian (start, end tính bằng giây) phù hợp với video bài giảng hoặc audio nghe.
Nếu người dùng cung cấp kịch bản hoặc tên bài giảng (ví dụ "nav a1 report unit1", "Unit 1: Meeting New Friends", "Daily Activities"), hãy tạo kịch bản đối thoại, bài thuyết trình, hoặc bài đọc tiếng Anh tương ứng chuẩn A1/A2/B1/B2 với ngữ điệu tự nhiên, từ vựng chuẩn xác và lời dịch tiếng Việt dễ hiểu.`;

      const prompt = `Hãy tạo danh sách các câu phụ đề song ngữ (tiếng Anh và dịch tiếng Việt) cho video/audio bài giảng sau:
Tên tệp/Bài giảng: "${String(title || "English Lesson Video").slice(0, 300)}"
${context ? `Bối cảnh / Tài liệu: "${String(context).slice(0, 1000)}"` : ""}
${duration ? `Thời lượng video ước tính: khoảng ${approxDuration} giây` : ""}
${rawScript ? `Nội dung kịch bản gốc của người dùng: """${String(rawScript).slice(0, 10000)}"""` : ""}

YÊU CẦU:
1. Chia thành từng câu hoặc cụm câu ngắn gọn (khoảng 3 - 6 giây mỗi câu).
2. Thời gian bắt đầu (start) và kết thúc (end) tính bằng giây (số thực hoặc số nguyên, ví dụ: 0.5, 4.0, 4.5, 9.0). Các mốc thời gian phải liên tục và tăng dần.
3. "text": Câu tiếng Anh chuẩn xác, tự nhiên.
4. "translation": Bản dịch tiếng Việt tự nhiên, phù hợp với ngữ cảnh bài học.
5. Tạo số lượng câu phù hợp để phủ kín nội dung bài giảng (từ 5 đến 15 câu).

BẮT BUỘC TRẢ VỀ KẾT QUẢ DUY NHẤT LÀ MỘT CHUỖI JSON HỢP LỆ (mảng các object không có markdown backticks, không giải thích bên ngoài):
[
  {
    "id": "cue-1",
    "start": 0.5,
    "end": 4.0,
    "text": "Hello and welcome to our English class!",
    "translation": "Xin chào và chào mừng các em đến với lớp học tiếng Anh!"
  },
  {
    "id": "cue-2",
    "start": 4.5,
    "end": 8.5,
    "text": "Today we are going to explore Unit 1 report.",
    "translation": "Hôm nay chúng ta sẽ cùng tìm hiểu bài báo cáo Unit 1."
  }
]`;

      const rawText = await generateContentWithFallback({
        prompt,
        systemInstruction,
        responseJson: true,
      });

      let cues;
      try {
        cues = JSON.parse(rawText);
      } catch {
        const cleaned = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
        cues = JSON.parse(cleaned);
      }

      if (!Array.isArray(cues) && cues && Array.isArray((cues as any).subtitles)) {
        cues = (cues as any).subtitles;
      } else if (!Array.isArray(cues) && cues && Array.isArray((cues as any).cues)) {
        cues = (cues as any).cues;
      }

      res.json({ cues });
    } catch (error: any) {
      console.error("Generate subtitles error:", error);
      res.status(500).json({ error: error.message || "Lỗi tạo phụ đề tự động bằng AI" });
    }
  });

  app.post("/api/tts", ttsRateLimit, async (req: Request, res: Response) => {
    try {
      const { text, gender } = req.body || {};
      if (!text || typeof text !== "string" || !text.trim()) {
        return res.status(400).json({ error: "Thiếu văn bản cần tạo âm thanh." });
      }
      let resolvedText = text.trim();
      if (resolvedText.startsWith("tts_vault:")) {
        const token = resolvedText.slice("tts_vault:".length);
        const decrypted = decryptServerVaultPayload(token);
        if (!decrypted || typeof decrypted.text !== "string" || !decrypted.text.trim()) {
          return res.status(400).json({ error: "Token âm thanh bảo mật không hợp lệ." });
        }
        resolvedText = decrypted.text.trim();
      } else if (resolvedText.startsWith("tts_prompt:")) {
        try {
          const b64 = resolvedText.slice("tts_prompt:".length);
          resolvedText = decodeURIComponent(Buffer.from(b64, "base64").toString("utf8")).trim();
        } catch {}
      }
      const safeText = resolvedText.slice(0, 1500);
      const audioData = await generateTTSWithFallback(safeText, gender);
      res.json({ audioData });
    } catch (error: any) {
      console.error("TTS error:", error);
      res.status(500).json({ error: error.message || "Lỗi tạo TTS" });
    }
  });

  app.post("/api/quiz/seal", quizCheckRateLimit, (req: Request, res: Response) => {
    try {
      const { questions } = req.body || {};
      if (!Array.isArray(questions)) {
        return res.status(400).json({ error: "Danh sách câu hỏi không hợp lệ." });
      }
      const sealed = sealQuizArrayOnServer(questions);
      return res.json({ questions: sealed });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || "Lỗi mã hóa bảo mật câu hỏi." });
    }
  });

  app.post("/api/quiz/unseal", quizCheckRateLimit, (req: Request, res: Response) => {
    try {
      const { questions } = req.body || {};
      if (!Array.isArray(questions)) {
        return res.status(400).json({ error: "Danh sách câu hỏi không hợp lệ." });
      }
      const unsealed = unsealQuizArrayOnServer(questions);
      return res.json({ questions: unsealed });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || "Lỗi giải mã câu hỏi." });
    }
  });

  app.post("/api/quiz/check-question", quizCheckRateLimit, (req: Request, res: Response) => {
    try {
      const { question, studentAnswer } = req.body || {};
      if (!question || typeof question !== "object") {
        return res.status(400).json({ error: "Thiếu dữ liệu câu hỏi cần kiểm tra." });
      }
      const result = checkSingleQuizQuestionOnServer(question, studentAnswer);
      return res.json(result);
    } catch (error: any) {
      return res.status(500).json({ error: error.message || "Lỗi kiểm tra đáp án trên máy chủ." });
    }
  });

  app.post("/api/quiz/grade-submission", quizCheckRateLimit, (req: Request, res: Response) => {
    try {
      const { classId, studentId, questions, quizAnswers, answers } = req.body || {};
      const effectiveAnswers = quizAnswers || answers;
      if (!Array.isArray(questions) || !effectiveAnswers || typeof effectiveAnswers !== "object") {
        return res.status(400).json({ error: "Dữ liệu bài nộp không hợp lệ." });
      }
      const result = gradeQuizSubmissionOnServer(
        questions,
        effectiveAnswers,
        String(classId || ''),
        String(studentId || ''),
        Number.isInteger(req.body.scale) && req.body.scale > 0 && req.body.scale <= 300
          ? req.body.scale
          : undefined
      );
      return res.json(result);
    } catch (error: any) {
      return res.status(500).json({ error: error.message || "Lỗi chấm điểm bài tập trên máy chủ." });
    }
  });

  app.post("/api/booking/verify-window", quizCheckRateLimit, (req: Request, res: Response) => {
    try {
      const { slotDate, date, config } = req.body || {};
      const targetDate = String(slotDate || date || "").trim();
      if (!targetDate || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
        return res.status(400).json({ error: "Ngày đặt lịch không hợp lệ (YYYY-MM-DD)." });
      }
      const result = verifyBookingWindowOnServer(targetDate, config, new Date());
      return res.json(result);
    } catch (error: any) {
      return res.status(500).json({ error: error.message || "Lỗi kiểm tra thời gian mở cổng." });
    }
  });
}
