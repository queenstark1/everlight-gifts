
-- Everlight: multi-recipient experience migration
-- Additive migration. Preserves all existing tables and records.
-- Existing administrator authentication is retained.

BEGIN;

-- ============================================================
-- 1. RECIPIENT EXPERIENCES
-- ============================================================

CREATE TABLE IF NOT EXISTS public.experiences (
    id TEXT PRIMARY KEY,
    recipient_name TEXT NOT NULL,
    preferred_name TEXT NOT NULL DEFAULT '',
    occasion TEXT NOT NULL DEFAULT 'Just Because',
    relationship TEXT NOT NULL DEFAULT '',
    gift_title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    recipient_email TEXT NOT NULL DEFAULT '',
    sender_name TEXT NOT NULL DEFAULT '',
    slug TEXT NOT NULL UNIQUE,
    access_token TEXT NOT NULL UNIQUE,
    access_pin_hash TEXT,
    template TEXT NOT NULL DEFAULT 'custom',
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'archived')),
    theme JSONB NOT NULL DEFAULT '{}'::jsonb,
    vars JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    published_at TIMESTAMPTZ
);

-- ============================================================
-- 2. EXPERIENCE SECTIONS
-- ============================================================

CREATE TABLE IF NOT EXISTS public.experience_sections (
    id TEXT PRIMARY KEY,
    experience_id TEXT NOT NULL
        REFERENCES public.experiences(id) ON DELETE CASCADE,
    section_type TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    position INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 3. EXPERIENCE MEDIA
-- ============================================================

CREATE TABLE IF NOT EXISTS public.experience_media (
    id TEXT PRIMARY KEY,
    experience_id TEXT NOT NULL
        REFERENCES public.experiences(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    url TEXT NOT NULL,
    kind TEXT NOT NULL
        CHECK (kind IN ('image', 'video', 'audio')),
    mime TEXT NOT NULL,
    size BIGINT NOT NULL DEFAULT 0,
    original_name TEXT NOT NULL,
    caption TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    position INTEGER NOT NULL DEFAULT 0,
    is_cover BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (experience_id, filename)
);

-- ============================================================
-- 4. EXPERIENCE MUSIC
-- ============================================================

CREATE TABLE IF NOT EXISTS public.experience_music (
    id TEXT PRIMARY KEY,
    experience_id TEXT NOT NULL
        REFERENCES public.experiences(id) ON DELETE CASCADE,
    music_type TEXT NOT NULL
        CHECK (music_type IN ('welcome', 'memory', 'background')),
    url TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL DEFAULT '',
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (experience_id, music_type)
);

-- ============================================================
-- 5. EXPERIENCE QUESTIONS
-- Correct answers are never available to anonymous users.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.experience_questions (
    id TEXT PRIMARY KEY,
    experience_id TEXT NOT NULL
        REFERENCES public.experiences(id) ON DELETE CASCADE,
    kind TEXT NOT NULL DEFAULT 'quiz'
        CHECK (kind IN ('quiz', 'riddle')),
    prompt TEXT NOT NULL,
    options JSONB NOT NULL DEFAULT '[]'::jsonb,
    correct_index INTEGER NOT NULL DEFAULT 0,
    correct_answer TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    position INTEGER NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 6. EXPERIENCE VISITORS
-- ============================================================

CREATE TABLE IF NOT EXISTS public.experience_visitors (
    id TEXT PRIMARY KEY,
    experience_id TEXT NOT NULL
        REFERENCES public.experiences(id) ON DELETE CASCADE,
    visitor_id TEXT NOT NULL,
    visitor_name TEXT NOT NULL,
    quiz_score INTEGER,
    quiz_total INTEGER,
    progress JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (experience_id, visitor_id)
);

-- ============================================================
-- 7. EXPERIENCE RESPONSES
-- ============================================================

CREATE TABLE IF NOT EXISTS public.experience_responses (
    id TEXT PRIMARY KEY,
    experience_id TEXT NOT NULL
        REFERENCES public.experiences(id) ON DELETE CASCADE,
    visitor_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    response TEXT NOT NULL,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 8. CONNECT EXISTING WISHES TO EXPERIENCES
-- Existing family celebration wishes remain NULL.
-- ============================================================

ALTER TABLE public.wishes
ADD COLUMN IF NOT EXISTS experience_id TEXT
REFERENCES public.experiences(id) ON DELETE CASCADE;

-- ============================================================
-- 9. INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_experiences_status
ON public.experiences(status, updated_at);

CREATE INDEX IF NOT EXISTS idx_experience_sections_experience
ON public.experience_sections(experience_id, position);

CREATE INDEX IF NOT EXISTS idx_experience_media_experience
ON public.experience_media(experience_id, position);

CREATE INDEX IF NOT EXISTS idx_experience_music_experience
ON public.experience_music(experience_id);

CREATE INDEX IF NOT EXISTS idx_experience_questions_experience
ON public.experience_questions(experience_id, position);

CREATE INDEX IF NOT EXISTS idx_experience_visitors_experience
ON public.experience_visitors(experience_id, last_seen_at);

CREATE INDEX IF NOT EXISTS idx_experience_responses_experience
ON public.experience_responses(experience_id, created_at);

CREATE INDEX IF NOT EXISTS idx_wishes_experience
ON public.wishes(experience_id, approved, created_at);

-- ============================================================
-- 10. ENABLE ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_music ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_visitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_responses ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 11. ADMIN-ONLY POLICIES
-- Visitor access will be implemented through validated,
-- server-side operations, not direct anonymous table access.
-- ============================================================

CREATE POLICY "Admins manage experiences"
ON public.experiences
FOR ALL TO authenticated
USING (public.is_everlight_admin())
WITH CHECK (public.is_everlight_admin());

CREATE POLICY "Admins manage experience sections"
ON public.experience_sections
FOR ALL TO authenticated
USING (public.is_everlight_admin())
WITH CHECK (public.is_everlight_admin());

CREATE POLICY "Admins manage experience media"
ON public.experience_media
FOR ALL TO authenticated
USING (public.is_everlight_admin())
WITH CHECK (public.is_everlight_admin());

CREATE POLICY "Admins manage experience music"
ON public.experience_music
FOR ALL TO authenticated
USING (public.is_everlight_admin())
WITH CHECK (public.is_everlight_admin());

CREATE POLICY "Admins manage experience questions"
ON public.experience_questions
FOR ALL TO authenticated
USING (public.is_everlight_admin())
WITH CHECK (public.is_everlight_admin());

CREATE POLICY "Admins manage experience visitors"
ON public.experience_visitors
FOR ALL TO authenticated
USING (public.is_everlight_admin())
WITH CHECK (public.is_everlight_admin());

CREATE POLICY "Admins manage experience responses"
ON public.experience_responses
FOR ALL TO authenticated
USING (public.is_everlight_admin())
WITH CHECK (public.is_everlight_admin());

-- ============================================================
-- 12. TABLE PRIVILEGES
-- ============================================================

REVOKE ALL ON public.experiences FROM anon;
REVOKE ALL ON public.experience_sections FROM anon;
REVOKE ALL ON public.experience_media FROM anon;
REVOKE ALL ON public.experience_music FROM anon;
REVOKE ALL ON public.experience_questions FROM anon;
REVOKE ALL ON public.experience_visitors FROM anon;
REVOKE ALL ON public.experience_responses FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.experiences TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.experience_sections TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.experience_media TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.experience_music TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.experience_questions TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.experience_visitors TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.experience_responses TO authenticated;

-- ============================================================
-- 13. PRIVATE STORAGE ACCESS
-- Preserve the existing everlight-media bucket.
-- Only authenticated Everlight administrators can access it
-- directly. Visitor media delivery will use server validation
-- and short-lived signed URLs.
-- ============================================================

CREATE POLICY "Everlight admins read private media"
ON storage.objects
FOR SELECT TO authenticated
USING (
    bucket_id = 'everlight-media'
    AND public.is_everlight_admin()
);

CREATE POLICY "Everlight admins upload private media"
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'everlight-media'
    AND public.is_everlight_admin()
);

CREATE POLICY "Everlight admins update private media"
ON storage.objects
FOR UPDATE TO authenticated
USING (
    bucket_id = 'everlight-media'
    AND public.is_everlight_admin()
)
WITH CHECK (
    bucket_id = 'everlight-media'
    AND public.is_everlight_admin()
);

CREATE POLICY "Everlight admins delete private media"
ON storage.objects
FOR DELETE TO authenticated
USING (
    bucket_id = 'everlight-media'
    AND public.is_everlight_admin()
);

COMMIT;
