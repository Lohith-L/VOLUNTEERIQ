import { GoogleGenAI, Type } from "@google/genai";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  console.warn("GEMINI_API_KEY is not defined in environment variables. Falling back to local matching.");
}

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY || "" });

export interface MatchResult {
  volunteer_id: string;
  volunteer_name: string;
  volunteer_email: string;
  match_score: number;
  matched_skills: string[];
  availability_status: string;
  language_match: string;
  reason: string;
  suggested_role: string;
}

export async function getVolunteerMatches(taskDetails: string, volunteerList: string): Promise<MatchResult[]> {
  if (!GEMINI_API_KEY) {
    return fallbackMatching(taskDetails, volunteerList);
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{
        role: "user",
        parts: [{
          text: `You are a crisis response coordinator. 
          Task Details: ${taskDetails}
          Responders Available: ${volunteerList}
          
          Rank responders based on these weights:
          - Skill match: 40%
          - Availability: 25%
          - Location closeness: 20%
          - Language match: 10%
          - Experience: 5%
          
          Return ONLY a JSON array of the top 3 matches with this exact structure:
          [{
            "volunteer_id": "string",
            "volunteer_name": "string",
            "volunteer_email": "string",
            "match_score": number (0-100),
            "matched_skills": ["string"],
            "availability_status": "string",
            "language_match": "string",
            "reason": "2 sentences",
            "suggested_role": "string"
          }]`
        }]
      }],
      config: {
        responseMimeType: "application/json",
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text);
  } catch (error) {
    console.error("Error generating matches, using fallback:", error);
    return fallbackMatching(taskDetails, volunteerList);
  }
}

function fallbackMatching(taskDetails: string, volunteerListStr: string): MatchResult[] {
  try {
    const volunteers = JSON.parse(volunteerListStr);
    const task = JSON.parse(taskDetails);
    
    return volunteers
      .map((vol: any) => {
        const matchedSkills = vol.skills?.filter((s: string) => task.skillsRequired?.includes(s)) || [];
        const skillScore = (matchedSkills.length / Math.max(1, task.skillsRequired?.length || 1)) * 40;
        const statusScore = vol.currentStatus === "Available Now" ? 25 : vol.currentStatus === "Available Later" ? 15 : 0;
        const totalScore = Math.min(100, Math.round(skillScore + statusScore + 30)); // Base for demo
        
        return {
          volunteer_id: vol.id,
          volunteer_name: vol.name,
          volunteer_email: vol.email || "",
          match_score: totalScore,
          matched_skills: matchedSkills.length > 0 ? matchedSkills : ["General Support"],
          availability_status: vol.currentStatus || "Unknown",
          language_match: "Likely Match",
          reason: `${vol.name} has ${matchedSkills.length} key skills matching this crisis task.`,
          suggested_role: matchedSkills[0] || "General Assistant"
        };
      })
      .sort((a: any, b: any) => b.match_score - a.match_score)
      .slice(0, 3);
  } catch (e) {
    console.error("Fallback error:", e);
    return [];
  }
}

export async function generateSafetyInstructions(taskDetails: string): Promise<string> {
  if (!GEMINI_API_KEY) return "Safety Protocol: 1. Wear high-visibility gear. 2. Establish a communication loop. 3. Check for structural stability before entry.";

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{
        role: "user",
        parts: [{
          text: `Generate 3 vital safety instructions for responders to this task: ${taskDetails}. Be specific to the crisis type.`
        }]
      }]
    });
    return response.text || "Prioritize safety at all times.";
  } catch (error) {
    return "Maintain constant contact with base and use required safety equipment.";
  }
}
