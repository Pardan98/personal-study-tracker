-- Personal Study Tracker (8 Minggu, Senin–Jumat, 08:00–22:00 WIB)
-- PostgreSQL / Supabase Migration

-- 1. Tabel Minggu (Weeks 1..8)
CREATE TABLE IF NOT EXISTS public.study_weeks (
  week_number SMALLINT PRIMARY KEY CHECK (week_number BETWEEN 1 AND 8),
  theme TEXT NOT NULL,
  weekly_goals JSONB NOT NULL DEFAULT '[]'::jsonb,
  recap_summaries JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Sesi Harian (Sessions)
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id TEXT PRIMARY KEY,
  week_number SMALLINT NOT NULL REFERENCES public.study_weeks(week_number) ON DELETE CASCADE,
  day_name TEXT NOT NULL CHECK (day_name IN ('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat')),
  day_order SMALLINT NOT NULL CHECK (day_order BETWEEN 1 AND 5),
  session_order SMALLINT NOT NULL CHECK (session_order >= 1),
  start_time TEXT NOT NULL CHECK (start_time ~ '^\d{2}:\d{2}$'),
  end_time TEXT NOT NULL CHECK (end_time ~ '^\d{2}:\d{2}$'),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  session_type TEXT NOT NULL CHECK (session_type IN ('study', 'break')),
  track TEXT NOT NULL CHECK (
    track IN ('Cyber Security & VDP', 'Python', 'C++', 'English', 'IoT', 'Break')
  ),
  topic TEXT NOT NULL,
  practical_task TEXT NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Checklist Evaluasi Mingguan (Weekly Recap Evaluation Checklist)
CREATE TABLE IF NOT EXISTS public.weekly_evaluation_items (
  id TEXT PRIMARY KEY,
  week_number SMALLINT NOT NULL REFERENCES public.study_weeks(week_number) ON DELETE CASCADE,
  item_order SMALLINT NOT NULL CHECK (item_order >= 1),
  text TEXT NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabel Pengaturan Tracker (mis. tanggal mulai program)
CREATE TABLE IF NOT EXISTS public.study_tracker_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indeks untuk query filter minggu, hari, dan track secara cepat
CREATE INDEX IF NOT EXISTS idx_study_sessions_week_day
  ON public.study_sessions (week_number, day_order, session_order);

CREATE INDEX IF NOT EXISTS idx_study_sessions_track
  ON public.study_sessions (track);

CREATE INDEX IF NOT EXISTS idx_weekly_evaluation_items_week
  ON public.weekly_evaluation_items (week_number, item_order);

-- Trigger otomatis untuk updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_study_weeks_updated_at ON public.study_weeks;
CREATE TRIGGER trg_study_weeks_updated_at
  BEFORE UPDATE ON public.study_weeks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_study_sessions_updated_at ON public.study_sessions;
CREATE TRIGGER trg_study_sessions_updated_at
  BEFORE UPDATE ON public.study_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_weekly_evaluation_items_updated_at ON public.weekly_evaluation_items;
CREATE TRIGGER trg_weekly_evaluation_items_updated_at
  BEFORE UPDATE ON public.weekly_evaluation_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_study_tracker_settings_updated_at ON public.study_tracker_settings;
CREATE TRIGGER trg_study_tracker_settings_updated_at
  BEFORE UPDATE ON public.study_tracker_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Row Level Security (RLS)
-- Catatan: Policy di bawah mengizinkan akses untuk aplikasi personal tanpa login.
-- Jika kelak menambahkan Supabase Auth multi-user, tambahkan kolom user_id
-- dan ganti USING (true) dengan USING (auth.uid() = user_id).
ALTER TABLE public.study_weeks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_evaluation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_tracker_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all on study_weeks" ON public.study_weeks;
CREATE POLICY "Allow all on study_weeks"
  ON public.study_weeks FOR ALL
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all on study_sessions" ON public.study_sessions;
CREATE POLICY "Allow all on study_sessions"
  ON public.study_sessions FOR ALL
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all on weekly_evaluation_items" ON public.weekly_evaluation_items;
CREATE POLICY "Allow all on weekly_evaluation_items"
  ON public.weekly_evaluation_items FOR ALL
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all on study_tracker_settings" ON public.study_tracker_settings;
CREATE POLICY "Allow all on study_tracker_settings"
  ON public.study_tracker_settings FOR ALL
  USING (true) WITH CHECK (true);
