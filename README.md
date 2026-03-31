# 🎨 The Intelligent Canvas — AI Learning Assistant

A personal AI-powered learning workspace. Paste your notes, get structured explanations, key terms, and auto-generated quizzes via **Gemini AI**. Data is persisted in **Supabase**.

---

## 📁 Folder Structure

```
intelligent-canvas/
├── server.js                  # Express entry point
├── .env.example               # ← Copy to .env and fill in keys
├── package.json
├── routes/
│   ├── subjects.js            # CRUD: /api/subjects
│   ├── lessons.js             # CRUD: /api/lessons
│   └── ai.js                  # AI endpoints: /api/ai/*
├── services/
│   ├── geminiService.js       # ← Gemini API wrapper (all prompt logic here)
│   └── supabaseClient.js      # ← Supabase client (reads from .env)
├── public/
│   ├── index.html             # Full SPA frontend
│   └── js/
│       └── app.js             # Client-side routing + API calls + rendering
└── supabase/
    └── schema.sql             # ← Run this in Supabase SQL Editor first
```

---

## 🚀 Setup Guide

### 1. Clone and install

```bash
git clone <your-repo>
cd intelligent-canvas
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in:

```env
# Get from: https://aistudio.google.com/app/apikey
GEMINI_API_KEY=your_gemini_api_key_here

# Get from: Supabase Dashboard → Project Settings → API
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key_here

PORT=3000
```

### 3. Set up Supabase database

1. Go to [supabase.com](https://supabase.com) → create a free project
2. Open **SQL Editor** → **New query**
3. Paste the contents of `supabase/schema.sql`
4. Click **Run**

This creates the `subjects`, `lessons`, and `ai_outputs` tables.

### 4. Start the server

```bash
# Development (auto-restart)
npm run dev

# Production
npm start
```

Open [http://localhost:3000](http://localhost:3000)

---

## 🤖 How Gemini Integration Works

All AI logic lives in `services/geminiService.js`:

- **`analyzeLesson(notes, subject)`** → Full analysis (summary + explanation + key terms + quiz)
- **`explainOnly(notes, subject)`** → Quick explanation only
- **`quizOnly(notes, subject, count)`** → Just quiz questions
- **`extractTerms(notes, subject)`** → Key terms glossary

Each method builds a prompt string, injects your notes verbatim, and requests a structured JSON response. The `routes/ai.js` file exposes these as HTTP endpoints and saves results to Supabase.

**To add a new AI mode:**
1. Add a new method in `services/geminiService.js` with your prompt
2. Add a matching route in `routes/ai.js`
3. Add a radio button in `public/index.html` and a handler in `public/js/app.js`

---

## 🗄️ API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/subjects` | List all subjects |
| POST | `/api/subjects` | Create subject |
| GET | `/api/lessons?subjectId=` | List lessons |
| POST | `/api/lessons` | Create lesson |
| PUT | `/api/lessons/:id` | Update lesson notes |
| POST | `/api/ai/analyze` | Full AI analysis |
| POST | `/api/ai/explain` | Explanation only |
| POST | `/api/ai/quiz` | Quiz generation |
| POST | `/api/ai/terms` | Key terms extraction |

---

## 📦 Tech Stack

- **Backend**: Node.js, Express
- **AI**: Google Gemini (`gemini-1.5-flash`)
- **Database**: Supabase (PostgreSQL)
- **Frontend**: Vanilla JS SPA, Tailwind CSS, Material Symbols
- **Security**: Helmet, express-rate-limit, dotenv
