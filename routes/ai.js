// ============================================================
// routes/ai.js — AI generation endpoints
// ============================================================
// Base path: /api/ai
//
// Each route:
//   1. Validates the request body
//   2. Calls the appropriate GeminiService method
//   3. Persists the output to Supabase `ai_outputs` table
//   4. Returns the structured JSON to the frontend
//
// ── Adding new AI modes ───────────────────────────────────
// Duplicate the pattern below, change the `mode` value and
// call the new GeminiService method you defined there.

const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const gemini = require("../services/geminiService");
const supabase = require("../services/supabaseClient");

// ── Rate limiting ─────────────────────────────────────────
// Prevents accidental Gemini API quota exhaustion.
// Adjust windowMs / max to match your Gemini quota.
const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,             // max 10 AI requests per minute per IP
  message: { success: false, error: "Too many requests. Please wait a moment." },
});

// ── Helper: save AI output to Supabase ───────────────────
async function saveOutput(lessonId, mode, output) {
  // Silently fails so a DB error doesn't break the AI response to the user
  try {
    await supabase
      .from("ai_outputs")
      .insert([{ lesson_id: lessonId, mode, output }]);
  } catch (err) {
    console.error("[ai.js] Failed to save AI output:", err.message);
  }
}

// ── POST /api/ai/analyze ──────────────────────────────────
// Full analysis: summary + explanation + key terms + quiz
// Body: { notes: string, lessonId?: uuid, subjectTitle?: string }
router.post("/analyze", aiLimiter, async (req, res, next) => {
  try {
    const { notes, lessonId, subjectTitle } = req.body;

    if (!notes || notes.trim().length < 10) {
      return res.status(400).json({
        success: false,
        error: "Please provide at least 10 characters of notes.",
      });
    }

    // ← Gemini prompt is built inside geminiService.analyzeLesson()
    //   Your notes are injected there verbatim into the prompt template.
    const result = await gemini.analyzeLesson(notes, subjectTitle);

    // Persist to Supabase if a lessonId was provided
    if (lessonId) await saveOutput(lessonId, "analyze", result);

    res.json({ success: true, mode: "analyze", data: result });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/ai/explain ──────────────────────────────────
// Quick explanation only (faster, cheaper)
// Body: { notes: string, lessonId?: uuid, subjectTitle?: string }
router.post("/explain", aiLimiter, async (req, res, next) => {
  try {
    const { notes, lessonId, subjectTitle } = req.body;
    if (!notes) return res.status(400).json({ success: false, error: "notes required" });

    const result = await gemini.explainOnly(notes, subjectTitle);
    if (lessonId) await saveOutput(lessonId, "explain", result);

    res.json({ success: true, mode: "explain", data: result });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/ai/quiz ─────────────────────────────────────
// Generate quiz questions from notes
// Body: { notes: string, lessonId?: uuid, subjectTitle?: string, count?: number }
router.post("/quiz", aiLimiter, async (req, res, next) => {
  try {
    const { notes, lessonId, subjectTitle, count = 5 } = req.body;
    if (!notes) return res.status(400).json({ success: false, error: "notes required" });

    const result = await gemini.quizOnly(notes, subjectTitle, count);
    if (lessonId) await saveOutput(lessonId, "quiz", result);

    res.json({ success: true, mode: "quiz", data: result });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/ai/terms ────────────────────────────────────
// Extract key terms / glossary
// Body: { notes: string, lessonId?: uuid, subjectTitle?: string }
router.post("/terms", aiLimiter, async (req, res, next) => {
  try {
    const { notes, lessonId, subjectTitle } = req.body;
    if (!notes) return res.status(400).json({ success: false, error: "notes required" });

    const result = await gemini.extractTerms(notes, subjectTitle);
    if (lessonId) await saveOutput(lessonId, "terms", result);

    res.json({ success: true, mode: "terms", data: result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
