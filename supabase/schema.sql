-- ============================================================================
-- Math Guru PK - Supabase Database, RLS & Storage Schema
-- Class 9 & 10 Mathematics (Punjab Board / PCTB New Syllabus)
-- ============================================================================

-- 1. Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Admin Users Whitelist Table
-- IMPORTANT: After running this script, add your Supabase Auth email below
-- (or run: INSERT INTO public.admin_users (email) VALUES ('your-email@gmail.com');)
CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Security Definer Admin Verification Helper
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- 4. Site Settings Table (Single Row: id = 1)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  site_name text NOT NULL DEFAULT 'Math Guru PK',
  logo_url text,
  logo_path text,
  hero_title text NOT NULL DEFAULT 'Master Class 9 & 10 Mathematics with Clarity',
  hero_subtitle text NOT NULL DEFAULT 'Complete Punjab Board (PCTB New Syllabus) exercise-wise PDF solutions, step-by-step questions, and video lectures.',
  syllabus_note text NOT NULL DEFAULT 'Updated for Punjab Curriculum & Textbook Board (PCTB) New Syllabus.',
  youtube_url text NOT NULL DEFAULT 'https://www.youtube.com/@Mathgurupk9',
  whatsapp_url text NOT NULL DEFAULT 'https://whatsapp.com/channel/0029VbDJqOe2kNFjlrSMfP2x',
  facebook_url text NOT NULL DEFAULT 'https://www.facebook.com/mathwithguru01',
  privacy_policy text NOT NULL DEFAULT E'Math Guru PK respects your privacy.\n\n1. Information We Collect\nWe do not require student registration or collect personal information to browse classes, chapters, exercises, PDFs, or video solutions.\n\n2. Cookies & Embedded Media\nVideo solutions are embedded from YouTube (youtube-nocookie.com) and external social links point to our official YouTube, WhatsApp, and Facebook channels. Those third-party platforms operate under their own privacy policies.\n\n3. Contact\nFor questions regarding this Privacy Policy, please reach out through our official Math Guru PK channels.',
  disclaimer text NOT NULL DEFAULT E'Educational Purpose Only\n\nAll PDF notes, exercise solutions, and video lectures published on Math Guru PK are prepared purely for educational support for Class 9 and Class 10 students following the Punjab Curriculum & Textbook Board (PCTB) syllabus.\n\nWhile every effort is made to ensure accuracy in every step and formula, Math Guru PK does not guarantee error-free content and advises students to verify critical board exam preparations alongside official PCTB textbooks and classroom teachers.',
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Academic Hierarchy Tables: Classes > Subjects > Chapters > Exercises > Questions
CREATE TABLE IF NOT EXISTS public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  description text DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (class_id, slug)
);

CREATE TABLE IF NOT EXISTS public.chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  chapter_number integer NOT NULL DEFAULT 1,
  title text NOT NULL,
  slug text NOT NULL,
  description text DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (subject_id, slug)
);

CREATE TABLE IF NOT EXISTS public.exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id uuid NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  title text NOT NULL,
  slug text NOT NULL,
  description text DEFAULT '',
  pdf_url text,
  pdf_path text,
  pdf_filename text,
  youtube_url text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (chapter_id, slug)
);

CREATE TABLE IF NOT EXISTS public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  question_number text NOT NULL,
  question_text text NOT NULL,
  solution_notes text DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Helpful Indexes for Fast SEO URL Lookups & Search
CREATE INDEX IF NOT EXISTS idx_subjects_class_id ON public.subjects(class_id);
CREATE INDEX IF NOT EXISTS idx_chapters_subject_id ON public.chapters(subject_id);
CREATE INDEX IF NOT EXISTS idx_exercises_chapter_id ON public.exercises(chapter_id);
CREATE INDEX IF NOT EXISTS idx_questions_exercise_id ON public.questions(exercise_id);

-- ============================================================================
-- 6. Row Level Security (RLS): Everyone Can Read, Only Admin Can Write
-- ============================================================================

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

-- admin_users: authenticated users can check only their own email row
DROP POLICY IF EXISTS "Admin self check" ON public.admin_users;
CREATE POLICY "Admin self check"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- site_settings policies
DROP POLICY IF EXISTS "Public read site_settings" ON public.site_settings;
CREATE POLICY "Public read site_settings"
  ON public.site_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin write site_settings" ON public.site_settings;
CREATE POLICY "Admin write site_settings"
  ON public.site_settings FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- classes policies
DROP POLICY IF EXISTS "Public read classes" ON public.classes;
CREATE POLICY "Public read classes"
  ON public.classes FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin write classes" ON public.classes;
CREATE POLICY "Admin write classes"
  ON public.classes FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- subjects policies
DROP POLICY IF EXISTS "Public read subjects" ON public.subjects;
CREATE POLICY "Public read subjects"
  ON public.subjects FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin write subjects" ON public.subjects;
CREATE POLICY "Admin write subjects"
  ON public.subjects FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- chapters policies
DROP POLICY IF EXISTS "Public read chapters" ON public.chapters;
CREATE POLICY "Public read chapters"
  ON public.chapters FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin write chapters" ON public.chapters;
CREATE POLICY "Admin write chapters"
  ON public.chapters FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- exercises policies
DROP POLICY IF EXISTS "Public read exercises" ON public.exercises;
CREATE POLICY "Public read exercises"
  ON public.exercises FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin write exercises" ON public.exercises;
CREATE POLICY "Admin write exercises"
  ON public.exercises FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- questions policies
DROP POLICY IF EXISTS "Public read questions" ON public.questions;
CREATE POLICY "Public read questions"
  ON public.questions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin write questions" ON public.questions;
CREATE POLICY "Admin write questions"
  ON public.questions FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 7. Supabase Storage Buckets & RLS Policies
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('exercise-pdfs', 'exercise-pdfs', true, 26214400, ARRAY['application/pdf']),
  ('site-assets', 'site-assets', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read access for exercise PDFs and site logo assets
DROP POLICY IF EXISTS "Public read storage exercise-pdfs" ON storage.objects;
CREATE POLICY "Public read storage exercise-pdfs"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('exercise-pdfs', 'site-assets'));

-- Admin-only upload / update / delete for exercise PDFs and site logo assets
DROP POLICY IF EXISTS "Admin insert storage objects" ON storage.objects;
CREATE POLICY "Admin insert storage objects"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id IN ('exercise-pdfs', 'site-assets') AND public.is_admin());

DROP POLICY IF EXISTS "Admin update storage objects" ON storage.objects;
CREATE POLICY "Admin update storage objects"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id IN ('exercise-pdfs', 'site-assets') AND public.is_admin())
  WITH CHECK (bucket_id IN ('exercise-pdfs', 'site-assets') AND public.is_admin());

DROP POLICY IF EXISTS "Admin delete storage objects" ON storage.objects;
CREATE POLICY "Admin delete storage objects"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id IN ('exercise-pdfs', 'site-assets') AND public.is_admin());

-- ============================================================================
-- 8. Initial Seed Data (Site Settings + Class 9 & Class 10 PCTB Structure)
-- ============================================================================

INSERT INTO public.site_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- Seed Class 9 and Class 10
INSERT INTO public.classes (name, slug, description, sort_order)
VALUES
  ('Class 9', 'class-9', 'Punjab Board (PCTB) Class 9 Mathematics new syllabus notes, exercise PDFs, and video lectures.', 1),
  ('Class 10', 'class-10', 'Punjab Board (PCTB) Class 10 Mathematics new syllabus notes, exercise PDFs, and video lectures.', 2)
ON CONFLICT (slug) DO NOTHING;

-- Seed Mathematics Subject for Class 9 and Class 10
DO $$
DECLARE
  v_class9_id uuid;
  v_class10_id uuid;
  v_sub9_id uuid;
  v_sub10_id uuid;
  v_ch9_1 uuid;
  v_ch9_4 uuid;
  v_ch10_1 uuid;
BEGIN
  SELECT id INTO v_class9_id FROM public.classes WHERE slug = 'class-9';
  SELECT id INTO v_class10_id FROM public.classes WHERE slug = 'class-10';

  IF v_class9_id IS NOT NULL THEN
    INSERT INTO public.subjects (class_id, name, slug, description, sort_order)
    VALUES (v_class9_id, 'Mathematics', 'mathematics', 'Class 9 Science Group Mathematics (PCTB New Syllabus)', 1)
    ON CONFLICT (class_id, slug) DO NOTHING;

    SELECT id INTO v_sub9_id FROM public.subjects WHERE class_id = v_class9_id AND slug = 'mathematics';

    IF v_sub9_id IS NOT NULL THEN
      INSERT INTO public.chapters (subject_id, chapter_number, title, slug, description, sort_order)
      VALUES
        (v_sub9_id, 1, 'Real Numbers', 'chapter-1', 'Properties of real numbers, radicals, and exponents.', 1),
        (v_sub9_id, 2, 'Logarithms', 'chapter-2', 'Scientific notation, common and natural logarithms.', 2),
        (v_sub9_id, 3, 'Sets and Functions', 'chapter-3', 'Operations on sets, Venn diagrams, and binary relations.', 3),
        (v_sub9_id, 4, 'Factorization and Algebraic Manipulation', 'chapter-4', 'Algebraic expressions, factorization formulas, and HCF/LCM.', 4)
      ON CONFLICT (subject_id, slug) DO NOTHING;

      SELECT id INTO v_ch9_1 FROM public.chapters WHERE subject_id = v_sub9_id AND slug = 'chapter-1';
      SELECT id INTO v_ch9_4 FROM public.chapters WHERE subject_id = v_sub9_id AND slug = 'chapter-4';

      IF v_ch9_1 IS NOT NULL THEN
        INSERT INTO public.exercises (chapter_id, title, slug, description, sort_order)
        VALUES
          (v_ch9_1, 'Exercise 1.1', 'exercise-1-1', 'Rational, irrational numbers, and decimal representations.', 1),
          (v_ch9_1, 'Exercise 1.2', 'exercise-1-2', 'Properties of real numbers under addition and multiplication.', 2),
          (v_ch9_1, 'Exercise 1.3', 'exercise-1-3', 'Radicals, radicands, and laws of exponents.', 3)
        ON CONFLICT (chapter_id, slug) DO NOTHING;
      END IF;

      IF v_ch9_4 IS NOT NULL THEN
        INSERT INTO public.exercises (chapter_id, title, slug, description, sort_order)
        VALUES
          (v_ch9_4, 'Exercise 4.1', 'exercise-4-1', 'Factorization of algebraic expressions.', 1),
          (v_ch9_4, 'Exercise 4.2', 'exercise-4-2', 'Factorization using cubic and quadratic identities.', 2),
          (v_ch9_4, 'Exercise 4.3', 'exercise-4-3', 'Remainder theorem, factor theorem, and synthetic factorization.', 3)
        ON CONFLICT (chapter_id, slug) DO NOTHING;
      END IF;
    END IF;
  END IF;

  IF v_class10_id IS NOT NULL THEN
    INSERT INTO public.subjects (class_id, name, slug, description, sort_order)
    VALUES (v_class10_id, 'Mathematics', 'mathematics', 'Class 10 Science Group Mathematics (PCTB New Syllabus)', 1)
    ON CONFLICT (class_id, slug) DO NOTHING;

    SELECT id INTO v_sub10_id FROM public.subjects WHERE class_id = v_class10_id AND slug = 'mathematics';

    IF v_sub10_id IS NOT NULL THEN
      INSERT INTO public.chapters (subject_id, chapter_number, title, slug, description, sort_order)
      VALUES
        (v_sub10_id, 1, 'Quadratic Equations', 'chapter-1', 'Solution of quadratic equations by factorization, completing square, and formula.', 1),
        (v_sub10_id, 2, 'Theory of Quadratic Equations', 'chapter-2', 'Nature of roots, discriminant, and symmetric functions.', 2),
        (v_sub10_id, 3, 'Variations', 'chapter-3', 'Ratio, proportion, direct and inverse variations.', 3)
      ON CONFLICT (subject_id, slug) DO NOTHING;

      SELECT id INTO v_ch10_1 FROM public.chapters WHERE subject_id = v_sub10_id AND slug = 'chapter-1';

      IF v_ch10_1 IS NOT NULL THEN
        INSERT INTO public.exercises (chapter_id, title, slug, description, sort_order)
        VALUES
          (v_ch10_1, 'Exercise 1.1', 'exercise-1-1', 'Standard form of quadratic equations and factorization.', 1),
          (v_ch10_1, 'Exercise 1.2', 'exercise-1-2', 'Solving quadratic equations using the quadratic formula.', 2)
        ON CONFLICT (chapter_id, slug) DO NOTHING;
      END IF;
    END IF;
  END IF;
END $$;

-- ============================================================================
-- 9. GRANT YOUR ADMIN ACCOUNT ACCESS (RUN THIS WITH YOUR OWN EMAIL)
-- ============================================================================
-- Replace 'your-admin-email@gmail.com' with the exact email you create in
-- Supabase Dashboard > Authentication > Users, then run this line:
--
-- INSERT INTO public.admin_users (email) VALUES ('your-admin-email@gmail.com') ON CONFLICT DO NOTHING;
