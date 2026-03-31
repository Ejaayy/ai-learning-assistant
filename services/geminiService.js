// ============================================================
// services/geminiService.js — Simplified Gemini AI wrapper
// ============================================================

const { GoogleGenerativeAI } = require("@google/generative-ai");

class GeminiService {
  constructor() {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("❌ GEMINI_API_KEY is not set. Add it to your .env file.");
    }

    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    this.model = this.genAI.getGenerativeModel({
      model: "gemini-3-flash-preview",
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2048,
        responseMimeType: "application/json",
      },
    });
  }

  // Core helper
  async generate(prompt) {
    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text();
      const clean = text.replace(/```json|```/g, "").trim();
      return JSON.parse(clean);
    } catch (err) {
      console.error("[GeminiService] Generation error:", err.message);
      throw new Error("AI generation failed: " + err.message);
    }
  }

  // Full lesson analysis (summary, explanation, key terms, quiz)
  async analyzeLesson(notes, subjectTitle = "General") {
    const prompt = `
You are an expert in ${subjectTitle}.
Analyze these notes and return ONLY JSON:

{
  "summary": "2-3 sentence summary",
  "explanation": "2-3 paragraph clear explanation",
  "keyTerms": [{"term":"...","definition":"..."}],
  "quiz": [{"question":"...","options":["A","B","C","D"],"answer":"A","rationale":"..."}],
  "difficulty":"beginner|intermediate|advanced",
  "estimatedReadTime":"X min"
}

NOTES:
"""
${notes}
"""
`;
    return this.generate(prompt);
  }

  // Quick explanation only
  async explainOnly(notes, subjectTitle = "General") {
    const prompt = `
Explain these notes in ${subjectTitle} clearly.
Return ONLY JSON:

{
  "summary": "2-sentence summary",
  "explanation": "2-3 paragraph explanation"
}

NOTES:
"""
${notes}
"""
`;
    return this.generate(prompt);
  }

  // Quiz only
  async quizOnly(notes, subjectTitle = "General", count = 5) {
    const prompt = `
Create ${count} multiple-choice questions from these ${subjectTitle} notes.
Return ONLY JSON:

{
  "quiz": [
    {"question":"...","options":["A","B","C","D"],"answer":"A","rationale":"..."}
  ]
}

NOTES:
"""
${notes}
"""
`;
    return this.generate(prompt);
  }

  // Key terms only
  async extractTerms(notes, subjectTitle = "General") {
    const prompt = `
Extract 5-10 key terms with definitions from these ${subjectTitle} notes.
Return ONLY JSON:

{
  "keyTerms": [{"term":"...","definition":"..."}]
}

NOTES:
"""
${notes}
"""
`;
    return this.generate(prompt);
  }
}

module.exports = new GeminiService();