// ============================================================
// routes/subjects.js — CRUD endpoints for Subjects
// ============================================================
// Base path: /api/subjects
// All data is persisted in the Supabase `subjects` table.

const express = require("express");
const router = express.Router();
const supabase = require("../services/supabaseClient");

// GET /api/subjects — list all subjects
router.get("/", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("subjects")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// GET /api/subjects/:id — get one subject
router.get("/:id", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("subjects")
      .select("*")
      .eq("id", req.params.id)
      .single();

    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, error: "Not found" });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// POST /api/subjects — create a new subject
// Body: { title, description, emoji }
router.post("/", async (req, res, next) => {
  try {
    const { title, description, emoji = "📚" } = req.body;
    if (!title) return res.status(400).json({ success: false, error: "title is required" });

    const { data, error } = await supabase
      .from("subjects")
      .insert([{ title, description, emoji }])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// PUT /api/subjects/:id — update a subject
router.put("/:id", async (req, res, next) => {
  try {
    const { title, description, emoji } = req.body;
    const { data, error } = await supabase
      .from("subjects")
      .update({ title, description, emoji })
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/subjects/:id — delete a subject (cascades to lessons)
router.delete("/:id", async (req, res, next) => {
  try {
    const { error } = await supabase
      .from("subjects")
      .delete()
      .eq("id", req.params.id);

    if (error) throw error;
    res.json({ success: true, message: "Subject deleted" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
