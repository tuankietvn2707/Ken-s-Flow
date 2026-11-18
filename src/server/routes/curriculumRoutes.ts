import type { Express, Request, Response } from "express";
import { GoogleGenAI } from "@google/genai";
import fs from "fs";
import mammoth from "mammoth";
import { createRateLimiter } from "../utils/rateLimiter.js";
import { resolveSafeTempFilePath } from "../utils/uploadSecurity.js";
import {
  ACTIVE_GEMINI_MODELS,
  generateContentWithFallback,
  getGeminiKeys,
  invalidGeminiKeys,
  isFatalAuthKeyError,
} from "../utils/aiRunner.js";

export function registerCurriculumRoutes(app: Express): void {
  const aiRateLimit = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 25,
    bucket: "ai_gen",
  });

  // Direct base64/text curriculum units extraction endpoint (used on both local & Vercel — ISS-07)
  app.post("/api/extract-curriculum-units", aiRateLimit, async (req: Request, res: Response) => {
    try {
      const { fileData, fileType, fileName, textContent } = req.body || {};

      if (!fileData && !textContent) {
        return res
          .status(400)
          .json({ error: "Không tìm thấy dữ liệu tệp hoặc nội dung văn bản." });
      }

      const isImage =
        (fileType && String(fileType).startsWith("image/")) ||
        (fileName && /\.(jpg|jpeg|png|webp|heic|gif)$/i.test(String(fileName)));

      const prompt = isImage
        ? `Phân tích bức ảnh chụp bìa sách / trang mục lục (Table of Contents) của cuốn sách / giáo trình này và trích xuất toàn bộ danh sách các bài học (units, bài, chương, topic) cùng các mục bài học con (1.1, 1.2, 1.3... hoặc 1A, 1B, 1C...) nếu có.
Nếu ảnh không liệt kê chi tiết mục con, hãy tự động phân tích và tạo từ 2 đến 4 mục bài học con (sub-units) logic, bài bản theo tiến trình sư phạm cho mỗi Unit.
Yêu cầu trả về DUY NHẤT một chuỗi JSON chuẩn chứa MẢNG CÁC ĐỐI TƯỢNG (không bọc trong markdown hay kí tự thừa):
[
  {
    "title": "Unit 1: Introductions & Family",
    "description": "Mô tả ngắn gọn chủ đề của Unit",
    "subUnits": [
      { "title": "1.1 Vocabulary: Family members", "description": "Từ vựng gia đình" },
      { "title": "1.2 Grammar: Present Simple", "description": "Ngữ pháp hiện tại đơn" }
    ]
  }
]
Trả về tối đa 35 bài học.`
        : `Phân tích tài liệu đính kèm (hoặc văn bản) sau đây và trích xuất danh sách các bài học (units, chương, module) kèm các mục bài học con (sub-units 1.1, 1.2, 1.3...):
${textContent ? `\n\nNỘI DUNG VĂN BẢN:\n${String(textContent).slice(0, 100000)}` : ""}

Yêu cầu trả về DUY NHẤT một chuỗi JSON chuẩn chứa MẢNG CÁC ĐỐI TƯỢNG (không bọc trong markdown hay kí tự thừa):
[
  {
    "title": "Unit 1: Getting Started",
    "description": "Mô tả ngắn gọn chủ đề của Unit",
    "subUnits": [
      { "title": "1.1 Vocabulary: Greetings", "description": "Từ vựng khởi động" },
      { "title": "1.2 Grammar: Basic Sentences", "description": "Mẫu câu cơ bản" }
    ]
  }
]
Trả về tối đa 35 bài học.`;

      const rawResult = await generateContentWithFallback({
        prompt,
        systemInstruction:
          "Bạn là chuyên gia sư phạm và trợ lý nhận diện tài liệu, sách giáo trình qua hình ảnh / tệp tin với AI. Hãy đọc kỹ các tiêu đề Unit, chương, mục lục và các bài học nhỏ 1.1, 1.2... và trả về JSON chuẩn xác.",
        fileData: fileData || undefined,
        fileType: fileType || (isImage ? "image/jpeg" : "application/pdf"),
        responseJson: true,
      });

      let cleanJson = rawResult.trim();
      if (cleanJson.startsWith("```json"))
        cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
      else if (cleanJson.startsWith("```"))
        cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();

      let units = JSON.parse(cleanJson);
      if (!Array.isArray(units) && units && Array.isArray((units as any).units)) {
        units = (units as any).units;
      }

      if (!Array.isArray(units) || units.length === 0) {
        return res
          .status(404)
          .json({ error: "Không tìm thấy danh sách bài học nào trong tài liệu/ảnh." });
      }

      return res.json(units);
    } catch (error: any) {
      console.error("Extract curriculum units error:", error);
      res.status(500).json({
        error: error.message || "Lỗi khi trích xuất danh sách bài học bằng AI",
      });
    }
  });

  app.post(
    "/api/extract-curriculum-units-process",
    aiRateLimit,
    async (req: Request, res: Response) => {
      const { filePath: rawFilePath, mimeType, originalname } = req.body || {};
      const safeFilePath = resolveSafeTempFilePath(rawFilePath);

      try {
        if (!safeFilePath || !fs.existsSync(safeFilePath)) {
          return res
            .status(400)
            .json({ error: "Không tìm thấy file tài liệu hợp lệ sau khi upload." });
        }

        const fileNameLower = String(originalname || safeFilePath).toLowerCase();
        const prompt = `Phân tích sách giáo trình/tài liệu đính kèm và trích xuất danh sách các bài học (units, chương) cùng các mục bài học con nhỏ hơn nếu có (ví dụ 1.1, 1.2, 1.3... hoặc 1A, 1B, 1C...).
Yêu cầu trả về DUY NHẤT một chuỗi JSON chuẩn chứa MẢNG CÁC ĐỐI TƯỢNG (không bọc trong markdown hay kí tự thừa).
Mỗi đối tượng Unit có cấu trúc:
{
  "title": "Unit 1: Introductions",
  "description": "Mô tả ngắn gọn chủ đề của Unit đó (1-2 câu)",
  "subUnits": [
    { "title": "1.1 Vocabulary: Daily Greetings", "description": "Từ vựng chào hỏi cơ bản" },
    { "title": "1.2 Grammar: Verb To Be", "description": "Ngữ pháp và cách đặt câu" }
  ]
}
Trả về tối đa 40 bài học.`;

        const isImage =
          (mimeType && String(mimeType).startsWith("image/")) ||
          fileNameLower.endsWith(".jpg") ||
          fileNameLower.endsWith(".jpeg") ||
          fileNameLower.endsWith(".png") ||
          fileNameLower.endsWith(".webp") ||
          fileNameLower.endsWith(".gif");

        if (isImage) {
          const imageBuffer = fs.readFileSync(safeFilePath);
          const base64Data = imageBuffer.toString("base64");
          let imageMime = mimeType || "image/jpeg";
          if (fileNameLower.endsWith(".png")) imageMime = "image/png";
          else if (fileNameLower.endsWith(".webp")) imageMime = "image/webp";
          else if (fileNameLower.endsWith(".gif")) imageMime = "image/gif";
          else if (fileNameLower.endsWith(".jpg") || fileNameLower.endsWith(".jpeg"))
            imageMime = "image/jpeg";

          const rawResult = await generateContentWithFallback({
            prompt,
            systemInstruction:
              "Bạn là chuyên gia sư phạm và trợ lý nhận diện tài liệu, sách giáo trình qua hình ảnh với thị giác AI (Vision). Hãy đọc kỹ các tiêu đề Unit, chương, mục lục và các bài học nhỏ 1.1, 1.2... từ ảnh và định dạng JSON chuẩn xác.",
            fileData: base64Data,
            fileType: imageMime,
            responseJson: true,
          });

          let cleanJson = rawResult.trim();
          if (cleanJson.startsWith("```json"))
            cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
          else if (cleanJson.startsWith("```"))
            cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();

          const units = JSON.parse(cleanJson);
          return res.json(Array.isArray(units) ? units : units.units || []);
        }

        if (fileNameLower.endsWith(".docx")) {
          try {
            const { value: extractedText } = await mammoth.extractRawText({ path: safeFilePath });
            if (extractedText && extractedText.trim().length > 20) {
              const rawResult = await generateContentWithFallback({
                prompt: `${prompt}\n\nNỘI DUNG TÀI LIỆU:\n${extractedText.slice(0, 150000)}`,
                systemInstruction:
                  "Bạn là chuyên gia sư phạm phân tích giáo trình và cấu trúc bài giảng.",
                responseJson: true,
              });

              let cleanJson = rawResult.trim();
              if (cleanJson.startsWith("```json"))
                cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
              else if (cleanJson.startsWith("```"))
                cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();

              const units = JSON.parse(cleanJson);
              return res.json(Array.isArray(units) ? units : units.units || []);
            }
          } catch (docxErr: any) {
            console.warn("[AI Extract] Mammoth error:", docxErr);
          }
        }

        if (
          fileNameLower.endsWith(".txt") ||
          fileNameLower.endsWith(".md") ||
          fileNameLower.endsWith(".csv") ||
          fileNameLower.endsWith(".json") ||
          fileNameLower.endsWith(".rtf")
        ) {
          const fileText = fs.readFileSync(safeFilePath, "utf-8");
          if (fileText && fileText.trim().length > 10) {
            const rawResult = await generateContentWithFallback({
              prompt: `${prompt}\n\nNỘI DUNG TÀI LIỆU:\n${fileText.slice(0, 150000)}`,
              systemInstruction:
                "Bạn là chuyên gia sư phạm phân tích giáo trình và cấu trúc bài giảng.",
              responseJson: true,
            });

            let cleanJson = rawResult.trim();
            if (cleanJson.startsWith("```json"))
              cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
            else if (cleanJson.startsWith("```"))
              cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();

            const units = JSON.parse(cleanJson);
            return res.json(Array.isArray(units) ? units : units.units || []);
          }
        }

        const geminiKeys = getGeminiKeys();
        if (geminiKeys.length === 0) {
          throw new Error("Không tìm thấy Gemini API Key.");
        }

        let lastError: any = null;
        for (let k = 0; k < geminiKeys.length; k++) {
          const currentKey = geminiKeys[k];
          const ai = new GoogleGenAI({
            apiKey: currentKey,
            httpOptions: { headers: { "User-Agent": "aistudio-build" } },
          });

          let remoteFileName = "";
          try {
            const uploadResult = await ai.files.upload({
              file: safeFilePath,
              config: {
                mimeType: "application/pdf",
              },
            });

            remoteFileName = uploadResult.name;
            const fileUri = uploadResult.uri;

            let uploadedFile = await ai.files.get({ name: remoteFileName });
            let attempts = 0;
            while (uploadedFile.state === "PROCESSING" && attempts < 30) {
              await new Promise((resolve) => setTimeout(resolve, 2000));
              uploadedFile = await ai.files.get({ name: remoteFileName });
              attempts++;
            }

            if (uploadedFile.state === "FAILED") {
              throw new Error("Xử lý file thất bại trên hệ thống Gemini.");
            }

            let response: any = null;
            for (const modelName of ACTIVE_GEMINI_MODELS) {
              try {
                response = await ai.models.generateContent({
                  model: modelName,
                  contents: [
                    {
                      role: "user",
                      parts: [
                        { fileData: { fileUri, mimeType: "application/pdf" } },
                        { text: prompt },
                      ],
                    },
                  ],
                  config: {
                    responseMimeType: "application/json",
                  },
                });
                if (response && response.text) break;
              } catch (modelErr: any) {
                if (isFatalAuthKeyError(modelErr)) {
                  invalidGeminiKeys.add(currentKey);
                  break;
                }
              }
            }

            try {
              if (remoteFileName) {
                await ai.files.delete({ name: remoteFileName });
              }
            } catch {}

            if (response && response.text) {
              let cleanText = response.text.trim();
              if (cleanText.startsWith("```json"))
                cleanText = cleanText.replace(/^```json/, "").replace(/```$/, "").trim();
              else if (cleanText.startsWith("```"))
                cleanText = cleanText.replace(/^```/, "").replace(/```$/, "").trim();

              const units = JSON.parse(cleanText);
              return res.json(Array.isArray(units) ? units : units.units || []);
            }
          } catch (keyErr: any) {
            lastError = keyErr;
            if (isFatalAuthKeyError(keyErr)) {
              invalidGeminiKeys.add(currentKey);
            }
            try {
              if (remoteFileName) {
                await ai.files.delete({ name: remoteFileName });
              }
            } catch {}
          }
        }

        throw lastError || new Error("Không thể phân tích tài liệu bằng các API Key khả dụng.");
      } catch (error: any) {
        console.error("Extract curriculum error:", error);
        let errorMsg = error.message || "Lỗi khi phân tích giáo trình";
        if (
          errorMsg.includes("invalid argument") ||
          errorMsg.includes("no pages") ||
          errorMsg.includes("Unsupported MIME type")
        ) {
          errorMsg =
            "AI không thể đọc định dạng file này (hoặc file PDF bị lỗi/không có nội dung). Vui lòng thử dùng file PDF chuẩn hoặc file Word (.docx), file Text (.txt).";
        }
        res.status(500).json({ error: errorMsg });
      } finally {
        if (safeFilePath && fs.existsSync(safeFilePath)) {
          try {
            fs.unlinkSync(safeFilePath);
          } catch {}
        }
      }
    }
  );

  app.post("/api/generate-unit-subunits", aiRateLimit, async (req: Request, res: Response) => {
    try {
      const { unitTitle, unitDescription, curriculumTitle, levelOrCategory, count } =
        req.body || {};
      if (!unitTitle) {
        return res.status(400).json({ error: "Tiêu đề Unit không được để trống" });
      }

      const numSubUnits = count ? Math.min(Math.max(parseInt(String(count), 10), 2), 8) : 4;
      const unitNumberMatch = String(unitTitle).match(/(?:Unit|Chương|Bài|Module)\s*(\d+)/i);
      const unitPrefix = unitNumberMatch ? unitNumberMatch[1] : "1";

      const prompt = `Bạn là một chuyên gia thiết kế giáo trình bài giảng chuẩn quốc tế.
Hãy phân tích bài học:
- Giáo trình: "${curriculumTitle || "Tiếng Anh tổng quát"}" (${levelOrCategory || "A1-B2"})
- Bài học / Unit chính: "${unitTitle}"
- Mô tả Unit: "${unitDescription || "Chưa có mô tả"}"

Hãy chia nhỏ Unit này thành đúng ${numSubUnits} mục bài học con (sub-units) logic, bài bản theo tiến trình sư phạm (ví dụ: Từ vựng & Khởi động, Ngữ pháp trọng tâm, Kỹ năng Nghe/Đọc, Thực hành Nói/Viết hoặc Luyện tập).

Định dạng đánh số tiêu đề các mục con bắt đầu bằng "${unitPrefix}.1", "${unitPrefix}.2", "${unitPrefix}.3", "${unitPrefix}.4"... (hoặc nếu là giáo trình Cambridge/Oxford thì "1A", "1B"...).

Yêu cầu trả về DUY NHẤT một chuỗi JSON chuẩn chứa MẢNG CÁC ĐỐI TƯỢNG (không có markdown hay ký tự thừa):
[
  {
    "title": "${unitPrefix}.1 Vocabulary & Warm-up: ...",
    "description": "Mô tả ngắn gọn nội dung trọng tâm của mục này (1 câu)"
  },
  {
    "title": "${unitPrefix}.2 Grammar Focus: ...",
    "description": "Mô tả ngắn cấu trúc ngữ pháp và điểm cần nhớ"
  }
]`;

      const rawResult = await generateContentWithFallback({
        prompt,
        systemInstruction:
          "Bạn là chuyên gia sư phạm phân tích và thiết kế khung chương trình bài giảng chi tiết.",
        responseJson: true,
      });

      let cleanJson = rawResult.trim();
      if (cleanJson.startsWith("```json"))
        cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
      else if (cleanJson.startsWith("```"))
        cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();

      const subUnits = JSON.parse(cleanJson);
      return res.json({
        subUnits: Array.isArray(subUnits) ? subUnits : subUnits.subUnits || [],
      });
    } catch (error: any) {
      console.error("Generate unit sub-units error:", error);
      res.status(500).json({ error: error.message || "Lỗi khi AI tạo mục con cho Unit" });
    }
  });

  app.post(
    "/api/generate-all-curriculum-subunits",
    aiRateLimit,
    async (req: Request, res: Response) => {
      try {
        const { curriculumTitle, levelOrCategory, units } = req.body || {};
        if (!Array.isArray(units) || units.length === 0) {
          return res.status(400).json({ error: "Danh sách units không hợp lệ" });
        }

        const prompt = `Bạn là chuyên gia thiết kế giáo trình sư phạm.
Giáo trình: "${curriculumTitle || "Tài liệu học tập"}" (${levelOrCategory || "Tổng quát"})
Danh sách ${units.length} Unit cần phân nhỏ thành các mục con (1.1, 1.2, 1.3...):
${units
  .slice(0, 40)
  .map((u: any, idx: number) => `${idx + 1}. ID: "${u.id}", Tiêu đề: "${u.title}", Mô tả: "${u.description || ""}"`)
  .join("\n")}

Hãy tạo từ 2 đến 4 mục bài học con (sub-units) logic, phù hợp cho MỖI Unit trên.
Định dạng đánh số: Với Unit n, các mục con là "n.1 Tên mục", "n.2 Tên mục"...

Yêu cầu trả về DUY NHẤT một chuỗi JSON chuẩn chứa MẢNG CÁC ĐỐI TƯỢNG tương ứng với từng Unit (không markdown hay ký tự thừa):
[
  {
    "id": "ID tương ứng của Unit",
    "subUnits": [
      { "title": "1.1 Từ vựng & Khởi động", "description": "Mô tả ngắn" },
      { "title": "1.2 Ngữ pháp trọng tâm", "description": "Mô tả ngắn" }
    ]
  }
]`;

        const rawResult = await generateContentWithFallback({
          prompt,
          systemInstruction: "Bạn là chuyên gia giáo dục và phân rã bài giảng sư phạm.",
          responseJson: true,
        });

        let cleanJson = rawResult.trim();
        if (cleanJson.startsWith("```json"))
          cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
        else if (cleanJson.startsWith("```"))
          cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();

        const result = JSON.parse(cleanJson);
        return res.json({
          unitsWithSubUnits: Array.isArray(result) ? result : result.unitsWithSubUnits || [],
        });
      } catch (error: any) {
        console.error("Generate all curriculum sub-units error:", error);
        res.status(500).json({ error: error.message || "Lỗi khi AI tạo mục con cho giáo trình" });
      }
    }
  );

  app.post("/api/generate-material-toc", aiRateLimit, async (req: Request, res: Response) => {
    try {
      const { materialTitle, pagesSample, totalPages } = req.body || {};
      if (!Array.isArray(pagesSample) || pagesSample.length === 0) {
        return res.status(400).json({ error: "Dữ liệu mẫu trang sách không hợp lệ" });
      }

      const prompt = `Bạn là chuyên gia phân tích cấu trúc sách giáo trình học thuật chuẩn quốc tế (như Oxford Navigate, English File, Cambridge, Family & Friends, SGK Tiếng Anh, Toán học...).
Giáo trình: "${materialTitle || "Tài liệu học tập"}" (Tổng cộng ${totalPages || pagesSample.length} trang).

Dưới đây là trích xuất văn bản tiêu đề và mở đầu từng trang trong sách:
${pagesSample
  .slice(0, 200)
  .map(
    (p: any) =>
      `[Trang ${p.pageNumber}]: ${String(p.textSample || "")
        .replace(/\s+/g, " ")
        .substring(0, 320)}`
  )
  .join("\n")}

QUY TẮC PHÂN CẤP & ĐỊNH DẠNG MỤC LỤC CHÍNH XÁC 100%:
1. LEVEL 1 (UNIT LỚN / CHƯƠNG LỚN / PHẦN CHÍNH):
   - BẮT BUỘC ĐỊNH DẠNG VIẾT HOA TOÀN BỘ (CAPSLOCK) TỰA ĐỀ LỚN.
   - Ví dụ: "UNIT 1: FRIENDS AND FAMILY", "STARTER UNIT: HELLO", "UNIT 2: PLACES AND BUILDINGS", "CHƯƠNG 1: ĐẠI SỐ TUYẾN TÍNH", "REVIEW 1-2", "GRAMMAR REFERENCE", "VOCABULARY BANK", "WRITING BANK", "AUDIOSCRIPTS".
   - Gán level = 1.

2. LEVEL 2 (TOPIC NHỎ / BÀI HỌC CON / BÀI GIẢNG CỤ THỂ):
   - Định dạng chuẩn bài học (Title Case): Ví dụ "1.1 On business or on holiday?", "1.2 Where are you from?", "6.1 In the city", "6.3 Has each flat got a kitchen?", "Lesson 1: Introduction", "Phần 1.2: Phương trình bậc hai".
   - Gán level = 2.

3. QUY TẮC LỌC BỎ RÁC (TUYỆT ĐỐI TUÂN THỦ):
   - TUYỆT ĐỐI KHÔNG LẤY các mã số bài tập nhỏ, câu hỏi hoặc yêu cầu làm bài như: "1a", "1b", "2a", "2b", "3c", "4d", "7a", "7b", "1/1)))", "1a 1/1))) Listen and read", "7a Complete the conversation...", "1a 1", "7a 1".
   - TUYỆT ĐỐI KHÔNG LẤY các câu lệnh thông thường: "Listen and read", "Work in pairs", "Complete the table", "Write sentences", "Check your answers", "Grammar focus box".
   - Mỗi trang bắt đầu của một bài học chỉ trích xuất duy nhất 1 tiêu đề chính (Unit hoặc Topic đại diện), KHÔNG lấy nhiều mục vụn vặt trên cùng một trang.

4. Gán chính xác số trang bắt đầu (pageNumber) theo số trang thực tế trong tài liệu.

Yêu cầu trả về DUY NHẤT một chuỗi JSON chuẩn chứa MẢNG CÁC ĐỐI TƯỢNG (không có giải thích, không có markdown):
[
  {
    "id": "toc-1",
    "title": "UNIT 1: FRIENDS AND FAMILY",
    "pageNumber": 4,
    "level": 1
  },
  {
    "id": "toc-2",
    "title": "1.1 On business or on holiday?",
    "pageNumber": 4,
    "level": 2
  }
]`;

      const rawResult = await generateContentWithFallback({
        prompt,
        systemInstruction:
          "Bạn là AI chuyên gia phân tích cấu trúc mục lục giáo trình sách giáo khoa (Table of Contents / Units / Lessons) với tiêu đề Level 1 viết hoa toàn bộ CAPSLOCK, phân cấp rõ ràng Unit lớn và Topic nhỏ, loại bỏ 100% các bài tập vụn vặt.",
        responseJson: true,
      });

      let cleanJson = rawResult.trim();
      if (cleanJson.startsWith("```json"))
        cleanJson = cleanJson.replace(/^```json/, "").replace(/```$/, "").trim();
      else if (cleanJson.startsWith("```"))
        cleanJson = cleanJson.replace(/^```/, "").replace(/```$/, "").trim();

      const result = JSON.parse(cleanJson);
      const rawTocItems: any[] = Array.isArray(result) ? result : result.toc || result.items || [];

      const bannedPrefixes =
        /^(?:\d+[a-z]|\d+\/\d+|\b(?:listen|complete|work\s+with|practise|read|match|tick|circle|choose|write|check)\b)/i;
      const sanitizedToc: any[] = [];
      const seenTitles = new Set<string>();

      for (let i = 0; i < rawTocItems.length; i++) {
        const item = rawTocItems[i];
        let title = String(item.title || "")
          .trim()
          .replace(/[\r\n]+/g, " ");
        if (!title || title.length < 3) continue;

        if (
          bannedPrefixes.test(title) &&
          !/^(?:unit|chapter|chương|lesson|bài\s+\d|\d+\.\d+)/i.test(title)
        ) {
          continue;
        }

        let level = parseInt(item.level, 10) || 2;
        const isUnit =
          /^(?:unit\s+\d+|starter\s+unit|chapter\s+|chương\s+|module\s+|review\s+|grammar\s+reference|vocabulary\s+bank|wordlist|audioscripts?)/i.test(
            title
          );
        if (isUnit) {
          level = 1;
          title = title.toUpperCase();
        }

        const dedupeKey = `${title.toLowerCase()}-${item.pageNumber}`;
        if (!seenTitles.has(dedupeKey)) {
          seenTitles.add(dedupeKey);
          sanitizedToc.push({
            id: item.id || `toc-${sanitizedToc.length + 1}-${item.pageNumber || 1}`,
            title,
            pageNumber: parseInt(item.pageNumber, 10) || 1,
            level,
          });
        }
      }

      return res.json({ toc: sanitizedToc });
    } catch (error: any) {
      console.error("Generate material TOC error:", error);
      res.status(500).json({ error: error.message || "Lỗi khi AI nhận diện mục lục sách" });
    }
  });
}
