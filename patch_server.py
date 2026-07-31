with open('server.ts', 'r') as f:
    content = f.read()

import_stmt = "import { GoogleGenAI, Modality } from '@google/genai';\n"
content = content.replace("import { GoogleGenAI } from '@google/genai';", import_stmt)

new_route = """
app.post("/api/tts", async (req, res) => {
  try {
    const { text, gender, rate } = req.body;
    const apiKey = process.env.USER_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(401).json({ error: "Vui lòng cấu hình USER_GEMINI_API_KEY" });
    }
    const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
    
    // Choose a voice based on gender
    let voiceName = 'Kore'; // Default female-sounding voice
    if (gender === 'Male') {
      voiceName = 'Puck'; // Male-sounding voice
    }
    
    // Using gemini-3.1-flash-tts-preview for TTS
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }
          }
        }
      }
    });
    
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      res.json({ audioData: base64Audio });
    } else {
      res.status(500).json({ error: "No audio generated" });
    }
  } catch (error: any) {
    console.error("TTS error:", error);
    res.status(500).json({ error: error.message || "Lỗi tạo TTS" });
  }
});
"""

content = content.replace('async function startServer', new_route + '\nasync function startServer')

with open('server.ts', 'w') as f:
    f.write(content)
