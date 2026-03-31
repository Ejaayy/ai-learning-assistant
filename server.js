// ============================================================
// server.js — Entry point for The Intelligent Canvas API
// ============================================================
// Loads environment variables FIRST before any other imports
// so all modules that read process.env get the correct values.
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");

// ── Route modules ─────────────────────────────────────────
const subjectsRouter = require("./routes/subjects");
const lessonsRouter = require("./routes/lessons");
const aiRouter = require("./routes/ai");

const app = express();
const PORT = process.env.PORT || 3000;

// ── Security middleware ───────────────────────────────────
// helmet sets secure HTTP headers
app.use(
  helmet({
    // Allow inline scripts/styles used by Tailwind CDN in served HTML
    contentSecurityPolicy: false,
  })
);
app.use(cors());
app.use(morgan("dev")); // HTTP request logger
app.use(express.json({ limit: "2mb" })); // Parse JSON bodies
app.use(express.urlencoded({ extended: true }));

// ── Serve static frontend files ────────────────────────────
// All HTML pages, CSS, and client-side JS live in /public
app.use(express.static(path.join(__dirname, "public")));

// ── API Routes ─────────────────────────────────────────────
// /api/subjects  → CRUD for subjects stored in Supabase
// /api/lessons   → CRUD for lessons stored in Supabase
// /api/ai        → Gemini AI generation endpoints
app.use("/api/subjects", subjectsRouter);
app.use("/api/lessons", lessonsRouter);
app.use("/api/ai", aiRouter);

// ── Catch-all: serve index.html for client-side routing ───
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ── Global error handler ──────────────────────────────────
app.use((err, req, res, _next) => {
  console.error("[Server Error]", err.message);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || "Internal server error",
  });
});

app.listen(PORT, () => {
  console.log(`\n🎨 The Intelligent Canvas is running`);
  console.log(`   Local:   http://localhost:${PORT}`);
  console.log(`   Mode:    ${process.env.NODE_ENV || "development"}\n`);
});
