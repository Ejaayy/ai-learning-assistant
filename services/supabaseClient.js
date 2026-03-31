// ============================================================
// services/supabaseClient.js — Shared Supabase client
// ============================================================
// ⚠ WHERE TO ADD YOUR KEYS:
//   Add SUPABASE_URL and SUPABASE_ANON_KEY to your .env file.
//   See .env.example for exact variable names.
//
// ⚠ SUPABASE TABLES REQUIRED (run this SQL in your Supabase
//   SQL editor before starting the server):
//
//   create table subjects (
//     id uuid primary key default gen_random_uuid(),
//     title text not null,
//     description text,
//     emoji text default '📚',
//     created_at timestamptz default now()
//   );
//
//   create table lessons (
//     id uuid primary key default gen_random_uuid(),
//     subject_id uuid references subjects(id) on delete cascade,
//     title text not null,
//     notes text,
//     created_at timestamptz default now()
//   );
//
//   create table ai_outputs (
//     id uuid primary key default gen_random_uuid(),
//     lesson_id uuid references lessons(id) on delete cascade,
//     mode text not null,          -- e.g. 'explain', 'quiz', 'terms'
//     prompt_hash text,            -- dedup cache key (optional)
//     output jsonb not null,       -- structured AI response
//     created_at timestamptz default now()
//   );

const { createClient } = require("@supabase/supabase-js");

// These are injected at runtime from .env via dotenv
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "❌ Missing Supabase credentials. Set SUPABASE_URL and SUPABASE_ANON_KEY in your .env file."
  );
}

// Export a single shared client — import this wherever you need DB access
const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = supabase;
