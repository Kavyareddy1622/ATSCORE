import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface DetailedItem {
  value: string;
  reason: string;
  jdReference?: string;
}

export interface ATSAnalysis {
  score: number;
  summary: string;
  matchedKeywords: string[];
  missingKeywords: DetailedItem[];
  suggestions: DetailedItem[];
  strengths: string[];
  weaknesses: string[];
  mistakes: {
    issue: string;
    correction: string;
  }[];
}

export async function analyzeResume(
  resumeText: string, 
  jobDescription: string,
  pdfBase64?: string
): Promise<ATSAnalysis> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is not configured. Please add GEMINI_API_KEY to your secrets.");
  }

  const prompt = `
    Analyze the provided Resume against the Job Description with the precision of a professional Recruiter and ATS algorithm.
    
    Job Description:
    "${jobDescription}"
    
    ${resumeText ? `Resume Text Content:\n"${resumeText}"` : "The resume is provided as a PDF attachment."}
    
    SCORING RUBRIC (BE RIGOROUS):
    - 0-30%: Significant mismatch or missing core requirements.
    - 31-60%: Some overlap but missing critical tools/experience.
    - 61-80%: Strong match, but lacking specific quantifiable achievements or niche keywords.
    - 81-100%: Excellent match with high relevance and perfect keyword density.
    
    Provide a detailed evaluation in JSON format including:
    1. score: 0-100.
    2. summary: 2-3 objective sentences about the match quality.
    3. matchedKeywords: Simple list of relevant skills/tools found.
    4. missingKeywords: List of objects {value, reason, jdReference}. Focus on high-priority missing items.
    5. suggestions: List of objects {value, reason}. Focus on quantifiable achievements, formatting, and industry-standard phrasing.
    6. strengths: Main professional assets for this role.
    7. weaknesses: Gaps in skills or experience relative to the JD.
    8. mistakes: List of objects {issue, correction} covering grammar, vague bullet points, or missing core sections (e.g., missing LinkedIn, Portfolio).
    
    IMPORTANT: Be extremely critical. If the resume is missing mandatory requirements from the JD, the score must reflect that. Prefer deep analysis over generic praise.
  `;

  try {
    const parts: any[] = [{ text: prompt }];
    
    if (pdfBase64) {
      parts.push({
        inlineData: {
          mimeType: "application/pdf",
          data: pdfBase64
        }
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ parts }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            summary: { type: Type.STRING },
            matchedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingKeywords: { 
              type: Type.ARRAY, 
              items: { 
                type: Type.OBJECT,
                properties: {
                  value: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  jdReference: { type: Type.STRING }
                },
                required: ["value", "reason"]
              } 
            },
            suggestions: { 
              type: Type.ARRAY, 
              items: { 
                type: Type.OBJECT,
                properties: {
                  value: { type: Type.STRING },
                  reason: { type: Type.STRING }
                },
                required: ["value", "reason"]
              } 
            },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
            mistakes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  issue: { type: Type.STRING },
                  correction: { type: Type.STRING }
                },
                required: ["issue", "correction"]
              }
            }
          },
          required: ["score", "summary", "matchedKeywords", "missingKeywords", "suggestions", "strengths", "weaknesses", "mistakes"]
        },
      },
    });

    const result = JSON.parse(response.text || "{}");
    return result as ATSAnalysis;
  } catch (error) {
    console.error("Analysis failed:", error);
    throw new Error("Analysis failed. Please try again or check your parameters.");
  }
}
