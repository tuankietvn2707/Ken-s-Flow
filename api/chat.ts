import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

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
        content: m.parts[0].text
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
        return res.status(200).json({ reply: response.text || '', model: 'Gemini' });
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
      return res.status(200).json({ reply: response.choices[0].message.content || '', model: 'ChatGPT' });
    }

    return res.status(500).json({ error: "Chưa cấu hình GEMINI_API_KEY hoặc OPENAI_API_KEY trên máy chủ(Vercel)." });
  } catch (error) {
    console.error("Chat API error:", error);
    return res.status(500).json({ error: error.message || String(error) });
  }
}
