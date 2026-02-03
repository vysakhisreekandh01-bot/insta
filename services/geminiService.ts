
import { GoogleGenAI } from "@google/genai";

// Always use named parameter for apiKey and direct access to process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateCaption = async (imageUrl: string): Promise<string> => {
  try {
    // Extract base64 part
    const base64Data = imageUrl.split(',')[1];
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: base64Data } },
          { text: "Write a short, engaging, and trendy Instagram caption for this photo. Use 1-2 emojis. Keep it under 15 words." }
        ]
      },
      config: {
        temperature: 0.7,
        topP: 0.9,
      }
    });

    // Access the .text property directly as per guidelines
    const text = response.text;
    return text?.trim() || "Amazing moment! #vibes";
  } catch (error) {
    console.error("Error generating caption:", error);
    return "Beautiful view today! 📸 #explore";
  }
};
