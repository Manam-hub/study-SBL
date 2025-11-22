
import { GoogleGenAI, Type } from "@google/genai";
import { GeminiAnalysis } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeMorningThought = async (text: string): Promise<GeminiAnalysis> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Analyze this Hebrew text describing what makes the user smile in the morning: "${text}". 
      1. Categorize it into a SINGLE short Hebrew word (Noun) that represents the general theme (e.g., "משפחה" for kids/wife, "טבע" for rain/sun, "קפה" for drinks, "שקט" for silence).
      2. Pick a vibrant, happy hex color code that matches the emotion (avoid dark/black/grey).
      3. Give a 'joyScore' from 1 to 10 based on enthusiasm.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            color: { type: Type.STRING },
            joyScore: { type: Type.NUMBER },
          },
          required: ["category", "color", "joyScore"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");
    return {
      category: result.category || "כללי",
      color: result.color || "#FFB347",
      joyScore: result.joyScore || 5,
    };
  } catch (error) {
    console.error("Gemini analysis failed:", error);
    // Fallback if API fails or quota exceeded
    return {
      category: "חיוך",
      color: "#FFD700",
      joyScore: 5,
    };
  }
};

export const generateDemoData = async (): Promise<string[]> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: "Generate a JSON array of 5 short strings (in Hebrew). Each string describes a simple thing that makes someone smile in the morning (e.g. smell of rain, hugging my child, hot coffee, good music, sunrise).",
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                }
            }
        });
        const list = JSON.parse(response.text || "[]");
        return list;
    } catch (e) {
        return ["ריח של גשם", "חיבוק", "קפה חם", "מוזיקה טובה", "שקט של בוקר"];
    }
}
