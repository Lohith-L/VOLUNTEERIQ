import { GoogleGenAI, Type } from "@google/genai";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  console.warn("GEMINI_API_KEY is not defined in environment variables.");
}

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY || "" });

export interface MatchResult {
  volunteer_id: string;
  volunteer_name: string;
  match_score: number;
  reason: string;
}

export async function getVolunteerMatches(taskDetails: string, volunteerList: string): Promise<MatchResult[]> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are a volunteer matching assistant. Given this task: ${taskDetails} and these volunteers: ${volunteerList}, return the top 3 best matches as JSON with fields: volunteer_id (from the provided list), volunteer_name, match_score (0-100), reason (2 sentences). Return only valid JSON array, no markdown.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              volunteer_id: { type: Type.STRING },
              volunteer_name: { type: Type.STRING },
              match_score: { type: Type.NUMBER },
              reason: { type: Type.STRING },
            },
            required: ["volunteer_id", "volunteer_name", "match_score", "reason"],
          },
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text);
  } catch (error) {
    console.error("Error generating matches:", error);
    throw error;
  }
}
