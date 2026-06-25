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

      const apiKey = "AQ.Ab8RN6L0e_di0iAtWDDe5RomwthRLLB1N7QAmA2xn-OEOSWSkg";
      if (apiKey) {
        try {
          const ai = new GoogleGenAI({ apiKey });
          const response = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: geminiContents,
            config: {
              ...(systemInstruction ? { systemInstruction } : {}),
              temperature: 0.7,
            }
          });
          return res.json({ reply: response.text || '', model: 'Gemini' });
        } catch (geminiError: any) {
          const errStr = geminiError?.message || String(geminiError);
          const isQuotaOrMissing = errStr.includes('429') || errStr.includes('Quota') || errStr.includes('RESOURCE_EXHAUSTED') || errStr.includes('503');
          if (!isQuotaOrMissing) {
            console.error('Gemini error:', errStr);
            return res.status(400).json({ error: "Lỗi Gemini API: " + errStr });
          }
          console.warn('Gemini failed or missing, falling back to OpenAI...', errStr);
        }
      }

      if (process.env.OPENAI_API_KEY) {
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
        const response = await openai.chat.completions.create({
          model: 'gpt-4o',
          messages: openaiMessages as any,
          temperature: 0.7,
        });
        return res.json({ reply: response.choices[0].message.content || '', model: 'ChatGPT' });
      }

      throw new Error("Chưa cấu hình GEMINI_API_KEY hoặc OPENAI_API_KEY. Vui lòng thêm biến môi trường.");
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
