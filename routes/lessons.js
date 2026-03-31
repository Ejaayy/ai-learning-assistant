// ============================================================
// routes/lessons.js — CRUD endpoints for Lessons
// ============================================================
// Base path: /api/lessons
// All data is persisted in the Supabase `lessons` table.

const express = require("express");
const router = express.Router();
const supabase = require("../services/supabaseClient");

// GET /api/lessons?subjectId=xxx — list lessons for a subject
router.get("/", async (req, res, next) => {
  try {
    const { subjectId } = req.query;
    let query = supabase.from("lessons").select("*").order("created_at", { ascending: false });

    if (subjectId) query = query.eq("subject_id", subjectId);

    const { data, error } = await query;
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// GET /api/lessons/:id — get one lesson with its latest AI output
router.get("/:id", async (req, res, next) => {
  try {
    // Fetch the lesson
    const { data: lesson, error: lessonErr } = await supabase
      .from("lessons")
      .select("*")
      .eq("id", req.params.id)
      .single();

    if (lessonErr) throw lessonErr;
    if (!lesson) return res.status(404).json({ success: false, error: "Not found" });

    // Also fetch the most recent AI output for this lesson (if any)
    const { data: aiOutputs } = await supabase
      .from("ai_outputs")
      .select("*")
      .eq("lesson_id", req.params.id)
      .order("created_at", { ascending: false })
      .limit(5);

    res.json({ success: true, data: { ...lesson, aiOutputs: aiOutputs || [] } });
  } catch (err) {
    next(err);
  }
});

// POST /api/lessons — create a new lesson under a subject
// Body: { subject_id, title, notes }
router.post("/", async (req, res, next) => {
  try {
    const { subject_id, title, notes } = req.body;
    if (!subject_id || !title) {
      return res.status(400).json({ success: false, error: "subject_id and title are required" });
    }

    const { data, error } = await supabase
      .from("lessons")
      .insert([{ subject_id, title, notes }])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// PUT /api/lessons/:id — update lesson title / notes
router.put("/:id", async (req, res, next) => {
  try {
    const { title, notes } = req.body;
    const { data, error } = await supabase
      .from("lessons")
      .update({ title, notes })
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/lessons/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const { error } = await supabase
      .from("lessons")
      .delete()
      .eq("id", req.params.id);

    if (error) throw error;
    res.json({ success: true, message: "Lesson deleted" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
