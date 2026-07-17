import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
app.use(express.json({ limit: "50mb" }));

// Helper function to lazily initialize GoogleGenAI
function getGoogleGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Không tìm thấy GEMINI_API_KEY. Vui lòng cấu hình GEMINI_API_KEY trong phần Settings (Cài đặt) của ứng dụng.");
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

// Server-side AI Chat API for generating quiz questions
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Missing or invalid messages array" });
    }

    const lastMessage = messages[messages.length - 1];
    if (!lastMessage || !lastMessage.parts || !Array.isArray(lastMessage.parts)) {
      return res.status(400).json({ error: "Invalid message parts" });
    }

    // Map parts safely (handling text and inlineData for file uploads)
    const parts = lastMessage.parts.map((part: any) => {
      if (part.inlineData) {
        return {
          inlineData: {
            mimeType: part.inlineData.mimeType,
            data: part.inlineData.data
          }
        };
      }
      return { text: part.text || "" };
    });

    const ai = getGoogleGenAI();
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { role: "user", parts },
      config: {
        temperature: 0.2, // Low temperature for high precision and structured JSON
      }
    });

    res.json({ reply: response.text });
  } catch (error: any) {
    console.error("Error in /api/chat:", error);
    res.status(500).json({ error: error.message || "Lỗi xử lý yêu cầu AI" });
  }
});

async function startServer() {
  const PORT = 3000;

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

  // Only bind port when not running as a Vercel Serverless Function
  if (!process.env.VERCEL) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  }
}

startServer();

export default app;
