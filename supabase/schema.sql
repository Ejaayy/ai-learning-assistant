-- ============================================================
-- supabase/schema.sql
-- ============================================================
-- Run this entire file in your Supabase project's SQL Editor:
--   Dashboard → SQL Editor → New query → paste → Run
-- ============================================================

-- Subjects table
create table if not exists subjects (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  emoji       text default '📚',
  created_at  timestamptz default now()
);

-- Lessons table (belongs to a subject)
create table if not exists lessons (
  id          uuid primary key default gen_random_uuid(),
  subject_id  uuid references subjects(id) on delete cascade,
  title       text not null,
  notes       text,                   -- raw user-pasted study notes
  created_at  timestamptz default now()
);

-- AI Outputs table (stores every Gemini response per lesson)
create table if not exists ai_outputs (
  id           uuid primary key default gen_random_uuid(),
  lesson_id    uuid references lessons(id) on delete cascade,
  mode         text not null,          -- 'analyze' | 'explain' | 'quiz' | 'terms'
  prompt_hash  text,                   -- optional: SHA256 of notes for dedup caching
  output       jsonb not null,         -- the full structured Gemini response
  created_at   timestamptz default now()
);

-- Indexes for common queries
create index if not exists lessons_subject_id_idx    on lessons(subject_id);
create index if not exists ai_outputs_lesson_id_idx  on ai_outputs(lesson_id);

-- Row Level Security (enable when adding auth)
-- alter table subjects  enable row level security;
-- alter table lessons   enable row level security;
-- alter table ai_outputs enable row level security;

-- Example RLS policy (uncomment when Supabase Auth is wired up):
-- create policy "Users see own subjects" on subjects
--   for all using (auth.uid() = user_id);
