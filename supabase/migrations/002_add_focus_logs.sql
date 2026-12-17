-- Migration 002: Tabel opsional untuk mencatat log Focus Timer & Alarm
-- Jalankan di Supabase SQL Editor bila ingin menyimpan riwayat focus timer ke database.

CREATE TABLE IF NOT EXISTS public.focus_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT REFERENCES public.study_sessions(id) ON DELETE SET NULL,
  track TEXT NOT NULL CHECK (
    track IN ('Cyber Security & VDP', 'Python', 'C++', 'English', 'IoT', 'Break')
  ),
  topic TEXT NOT NULL,
  planned_minutes INTEGER NOT NULL CHECK (planned_minutes > 0),
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_focus_logs_ended_at
  ON public.focus_logs (ended_at DESC);

CREATE INDEX IF NOT EXISTS idx_focus_logs_session_id
  ON public.focus_logs (session_id);

ALTER TABLE public.focus_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all on focus_logs" ON public.focus_logs;
CREATE POLICY "Allow all on focus_logs"
  ON public.focus_logs FOR ALL
  USING (true) WITH CHECK (true);
