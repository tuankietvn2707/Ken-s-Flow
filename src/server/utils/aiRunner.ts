import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import mammoth from "mammoth";

function pcmToWav(
  pcmBuffer: Buffer,
  sampleRate: number = 24000,
  numChannels: number = 1,
  bitsPerSample: number = 16
): Buffer {
  const header = Buffer.alloc(44);
  const dataSize = pcmBuffer.length;
  const fileSize = dataSize + 36;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;

  header.write("RIFF", 0);
  header.writeUInt32LE(fileSize, 4);
  header.write("WAVE", 8);

  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);

  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

export const invalidGeminiKeys = new Set<string>();
export const invalidOpenAIKeys = new Set<string>();

export function isFatalAuthKeyError(err: any): boolean {
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    msg.includes("401") ||
    msg.includes("unauthenticated") ||
    msg.includes("account_state_invalid") ||
    msg.includes("deleted or disabled") ||
    msg.includes("api_key_invalid") ||
    msg.includes("api key not valid") ||
    msg.includes("invalid_api_key") ||
    msg.includes("incorrect api key")
  );
}

function isTransientOverloadError(err: any): boolean {
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    msg.includes("503") ||
    msg.includes("429") ||
    msg.includes("unavailable") ||
    msg.includes("overloaded") ||
    msg.includes("resource_exhausted") ||
    msg.includes("quota") ||
    msg.includes("high demand")
  );
}

function summarizeError(err: any): string {
  const raw = String(err?.message || err || "Unknown error");
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) {
      return `${parsed.error.code || ""} ${parsed.error.status || ""}: ${parsed.error.message}`.trim();
    }
  } catch {}
  return raw.length > 180 ? raw.slice(0, 180) + "..." : raw;
}

export function getGeminiKeys(): string[] {
  const keys = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_BACKUP,
    process.env.GEMINI_BACKUP_API_KEY,
    process.env.USER_GEMINI_API_KEY,
  ].filter((k): k is string => !!k && k.trim() !== "" && !invalidGeminiKeys.has(k.trim()));

  return Array.from(new Set(keys.map((k) => k.trim())));
}

export function getOpenAIKeys(): string[] {
  const keys = [process.env.OPENAI_API_KEY, process.env.CHATGPT_API_KEY].filter(
    (k): k is string => !!k && k.trim() !== "" && !invalidOpenAIKeys.has(k.trim())
  );

  return Array.from(new Set(keys.map((k) => k.trim())));
}

export const ACTIVE_GEMINI_MODELS = [
  "gemini-4-hydrogen",
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash",
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
];

export interface GenerateOptions {
  prompt: string;
  systemInstruction?: string;
  fileData?: string;
  fileType?: string;
  responseJson?: boolean;
}

export async function generateContentWithFallback(options: GenerateOptions): Promise<string> {
  const initialGeminiKeys = getGeminiKeys();
  const initialOpenaiKeys = getOpenAIKeys();

  if (initialGeminiKeys.length === 0 && initialOpenaiKeys.length === 0) {
    throw new Error(
      "Chưa tìm thấy API Key hợp lệ nào! Vui lòng kiểm tra GEMINI_API_KEY hoặc OPENAI_API_KEY trong Environment Variables."
    );
  }

  const errors: string[] = [];

  let effectivePrompt = options.prompt;
  if (options.fileData && options.fileType) {
    if (options.fileType.startsWith("text/")) {
      try {
        let cleanBase64 = options.fileData;
        if (cleanBase64.includes(",")) cleanBase64 = cleanBase64.split(",")[1];
        const decodedText = Buffer.from(cleanBase64, "base64").toString("utf8").trim();
        if (decodedText) {
          effectivePrompt = `${options.prompt}\n\nNỘI DUNG TÀI LIỆU ĐÍNH KÈM:\n"""\n${decodedText.slice(0, 60000)}\n"""`;
        }
      } catch {}
    } else if (
      options.fileType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      options.fileType.includes("wordprocessingml")
    ) {
      try {
        let cleanBase64 = options.fileData;
        if (cleanBase64.includes(",")) cleanBase64 = cleanBase64.split(",")[1];
        const docBuffer = Buffer.from(cleanBase64, "base64");
        const { value: extractedText } = await mammoth.extractRawText({ buffer: docBuffer });
        if (extractedText && extractedText.trim()) {
          effectivePrompt = `${options.prompt}\n\nNỘI DUNG TÀI LIỆU WORD (.DOCX) ĐÍNH KÈM:\n"""\n${extractedText.trim().slice(0, 60000)}\n"""`;
        }
      } catch (docxErr) {
        console.warn("[AI Runner] Failed to extract .docx text:", docxErr);
      }
    }
  }

  let contents: any[] = [];
  if (
    options.fileData &&
    options.fileType &&
    (options.fileType.startsWith("image/") || options.fileType === "application/pdf")
  ) {
    let cleanBase64 = options.fileData;
    if (cleanBase64.includes(",")) {
      cleanBase64 = cleanBase64.split(",")[1];
    }
    cleanBase64 = cleanBase64.replace(/\s/g, "").replace(/-/g, "+").replace(/_/g, "/");
    const padNeeded = (4 - (cleanBase64.length % 4)) % 4;
    if (padNeeded > 0) cleanBase64 += "=".repeat(padNeeded);

    contents = [
      {
        role: "user",
        parts: [
          { text: effectivePrompt },
          { inlineData: { mimeType: options.fileType, data: cleanBase64 } },
        ],
      },
    ];
  } else {
    contents = [
      {
        role: "user",
        parts: [{ text: effectivePrompt }],
      },
    ];
  }

  for (let pass = 0; pass < 2; pass++) {
    const activeGeminiKeys = getGeminiKeys();
    if (activeGeminiKeys.length === 0) break;

    if (pass > 0) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    let encounteredTransientOverload = false;

    for (let i = 0; i < activeGeminiKeys.length; i++) {
      const key = activeGeminiKeys[i];
      if (invalidGeminiKeys.has(key)) continue;

      try {
        const ai = new GoogleGenAI({
          apiKey: key,
          httpOptions: { headers: { "User-Agent": "aistudio-build" } },
        });

        for (const modelName of ACTIVE_GEMINI_MODELS) {
          try {
            const response = await ai.models.generateContent({
              model: modelName,
              contents,
              config: {
                systemInstruction: options.systemInstruction,
                responseMimeType: options.responseJson ? "application/json" : undefined,
              },
            });

            if (response.text) {
              console.log(`[AI Runner] Gemini Model ${modelName} (Key ${i + 1}) xử lý thành công!`);
              return response.text;
            }
          } catch (modelErr: any) {
            const shortErr = summarizeError(modelErr);
            if (isFatalAuthKeyError(modelErr)) {
              invalidGeminiKeys.add(key);
              console.log(
                `[AI Runner] Bỏ qua Gemini Key ${i + 1} do tài khoản/key không hợp lệ (${shortErr}). Chuyển sang Key tiếp theo...`
              );
              errors.push(`Gemini Key ${i + 1} (Invalid/Disabled): ${shortErr}`);
              break;
            }

            if (isTransientOverloadError(modelErr)) {
              encounteredTransientOverload = true;
            }

            console.log(`[AI Runner] Chuyển model dự phòng từ ${modelName} (Key ${i + 1}): ${shortErr}`);
            if (pass === 0) {
              errors.push(`Gemini ${modelName} (Key ${i + 1}): ${shortErr}`);
            }
          }
        }
      } catch (err: any) {
        const shortErr = summarizeError(err);
        if (isFatalAuthKeyError(err)) {
          invalidGeminiKeys.add(key);
        }
        console.log(`[AI Runner] Gemini Key ${i + 1} gặp lỗi khởi tạo: ${shortErr}`);
        errors.push(`Gemini Key ${i + 1}: ${shortErr}`);
      }
    }

    if (!encounteredTransientOverload) {
      break;
    }
  }

  const activeOpenaiKeys = getOpenAIKeys();
  for (let i = 0; i < activeOpenaiKeys.length; i++) {
    const key = activeOpenaiKeys[i];
    try {
      console.log(
        `[AI Runner] Chuyển hướng dự phòng sang ChatGPT / OpenAI API Key ${i + 1}/${activeOpenaiKeys.length}...`
      );
      const openai = new OpenAI({ apiKey: key });

      let userContent: any = effectivePrompt;

      if (options.fileData && options.fileType && options.fileType.startsWith("image/")) {
        let cleanBase64 = options.fileData;
        if (cleanBase64.includes(",")) {
          cleanBase64 = cleanBase64.split(",")[1];
        }
        userContent = [
          { type: "text", text: effectivePrompt },
          {
            type: "image_url",
            image_url: { url: `data:${options.fileType};base64,${cleanBase64}` },
          },
        ];
      }

      const messages: any[] = [];
      if (options.systemInstruction) {
        messages.push({ role: "system", content: options.systemInstruction });
      }
      messages.push({ role: "user", content: userContent });

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages,
        response_format: options.responseJson ? { type: "json_object" } : undefined,
      });

      const text = completion.choices[0]?.message?.content;
      if (text) {
        console.log(`[AI Runner] ChatGPT / OpenAI API xử lý thành công!`);
        return text;
      }
    } catch (err: any) {
      const shortErr = summarizeError(err);
      if (isFatalAuthKeyError(err)) {
        invalidOpenAIKeys.add(key);
      }
      console.log(`[AI Runner] OpenAI Key ${i + 1} không khả dụng: ${shortErr}`);
      errors.push(`OpenAI Key ${i + 1}: ${shortErr}`);
    }
  }

  throw new Error(
    `Hệ thống AI đang bận hoặc các API Key dự phòng đều không khả dụng. Chi tiết: ${errors.join("; ")}`
  );
}

function sanitizeTextForTTS(input: string): string {
  return String(input || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isWavBuffer(buf: Buffer): boolean {
  return (
    buf.length >= 44 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WAVE"
  );
}

function isMp3OrOggBuffer(buf: Buffer): boolean {
  if (buf.length < 4) return false;
  const head3 = buf.toString("ascii", 0, 3);
  const head4 = buf.toString("ascii", 0, 4);
  if (head3 === "ID3" || head4 === "OggS" || head4 === "fLaC") return true;
  // MPEG Audio frame sync (11 set bits: 0xFF followed by 0xE0 mask)
  if (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) return true;
  return false;
}

function parseSampleRateFromMime(mimeType?: string): number {
  if (!mimeType) return 24000;
  const match = mimeType.match(/rate=(\d+)/i);
  const parsed = match ? parseInt(match[1], 10) : NaN;
  return Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96000 ? parsed : 24000;
}

function applyPcmEdgeFade(pcmBuffer: Buffer, sampleRate: number): Buffer {
  // Align to 16-bit (2-byte) samples so an odd byte length never scrambles sample phase
  const evenLen = pcmBuffer.length - (pcmBuffer.length % 2);
  if (evenLen <= 4) return pcmBuffer.subarray(0, evenLen);

  const aligned = Buffer.from(pcmBuffer.subarray(0, evenLen));
  const totalSamples = evenLen / 2;
  const fadeSamples = Math.min(Math.floor(sampleRate * 0.004), Math.floor(totalSamples / 4));

  for (let i = 0; i < fadeSamples; i++) {
    const gain = i / fadeSamples;
    const startSample = aligned.readInt16LE(i * 2);
    aligned.writeInt16LE(Math.round(startSample * gain), i * 2);

    const endIdx = (totalSamples - 1 - i) * 2;
    const endSample = aligned.readInt16LE(endIdx);
    aligned.writeInt16LE(Math.round(endSample * gain), endIdx);
  }
  return aligned;
}

export async function generateTTSWithFallback(text: string, gender?: string): Promise<string> {
  const geminiKeys = getGeminiKeys();
  const openaiKeys = getOpenAIKeys();

  const cleanText = sanitizeTextForTTS(text);
  if (!cleanText) {
    throw new Error("Văn bản TTS trống.");
  }

  const voiceName = gender === "Male" ? "Charon" : "Aoede";
  const errors: string[] = [];

  const geminiTtsModels = [
    "gemini-3.8-flash-lite-tts",
    "gemini-3.1-flash-tts-preview",
    "gemini-2.5-flash-preview-tts",
  ];

  for (let i = 0; i < geminiKeys.length; i++) {
    const key = geminiKeys[i];
    if (invalidGeminiKeys.has(key)) continue;
    const ai = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
    for (const ttsModel of geminiTtsModels) {
      try {
        const ttsResp = await ai.models.generateContent({
          model: ttsModel,
          contents: [{ role: "user", parts: [{ text: cleanText }] }],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        });
        const audioPart = ttsResp.candidates?.[0]?.content?.parts?.find(
          (p: any) => p?.inlineData?.data
        );
        const inlineData = audioPart?.inlineData;
        if (inlineData?.data) {
          const rawBuffer = Buffer.from(inlineData.data, "base64");
          if (isWavBuffer(rawBuffer) || isMp3OrOggBuffer(rawBuffer)) {
            return rawBuffer.toString("base64");
          }
          const sampleRate = parseSampleRateFromMime(inlineData.mimeType);
          const cleanPcm = applyPcmEdgeFade(rawBuffer, sampleRate);
          const wavBuffer = pcmToWav(cleanPcm, sampleRate, 1, 16);
          return wavBuffer.toString("base64");
        }
      } catch (err: any) {
        const shortErr = summarizeError(err);
        if (isFatalAuthKeyError(err)) {
          invalidGeminiKeys.add(key);
          errors.push(`Gemini TTS Key ${i + 1}: ${shortErr}`);
          break;
        }
        console.log(`[TTS Runner] Gemini TTS ${ttsModel} (Key ${i + 1}) chuyển dự phòng: ${shortErr}`);
        errors.push(`Gemini ${ttsModel} (Key ${i + 1}): ${shortErr}`);
      }
    }
  }

  for (let i = 0; i < openaiKeys.length; i++) {
    const key = openaiKeys[i];
    if (invalidOpenAIKeys.has(key)) continue;
    try {
      console.log(`[TTS Runner] Chuyển hướng sang OpenAI TTS dự phòng...`);
      const openai = new OpenAI({ apiKey: key });
      const voice = gender === "Male" ? "onyx" : "alloy";
      const mp3Response = await openai.audio.speech.create({
        model: "tts-1",
        voice,
        input: cleanText,
      });
      const buffer = Buffer.from(await mp3Response.arrayBuffer());
      return buffer.toString("base64");
    } catch (err: any) {
      const shortErr = summarizeError(err);
      if (isFatalAuthKeyError(err)) {
        invalidOpenAIKeys.add(key);
      }
      console.log(`[TTS Runner] OpenAI TTS Key ${i + 1} gặp lỗi: ${shortErr}`);
      errors.push(`OpenAI TTS Key ${i + 1}: ${shortErr}`);
    }
  }

  throw new Error(
    `Không thể khởi tạo âm thanh TTS (tất cả Gemini/ChatGPT API đều quá tải hoặc chưa cấu hình). Chi tiết: ${errors.join("; ")}`
  );
}
