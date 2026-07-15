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
        return res.status(200).json({ reply: geminiReply, model: 'Gemini' });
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
        return res.status(200).json({ reply: geminiReply, model: 'Gemini' });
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
        return res.status(200).json({ reply: response.choices[0].message.content || '', model: 'ChatGPT' });
      } catch (openaiError: any) {
        console.error('OpenAI failed too. Error:', openaiError?.message || String(openaiError));
      }
    }

    return res.status(500).json({ error: "Tất cả các dịch vụ AI (Gemini, OpenAI) đều không thể kết nối hoặc chưa được cấu hình đúng trên máy chủ (Vercel)." });
  } catch (error) {
    console.error("Chat API error:", error);
    return res.status(500).json({ error: error.message || String(error) });
  }
}
