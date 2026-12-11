import {useEffect, useMemo, useState} from 'react';
import {ArrowRight, BookOpen, FileText, Search, Video} from 'lucide-react';
import {Link, useNavigate} from 'react-router-dom';
import {SocialButtons} from '../components/SocialButtons';
import {useSiteData} from '../context/SiteDataContext';
import {isSupabaseConfigured, supabaseConfigError} from '../lib/supabase';
import {setPageMeta} from '../lib/utils';

const HERO_IMAGE_SRC = '/src/assets/images/hero_math_study_1796964242405.jpg';

export function HomePage({onOpenSearch}: {onOpenSearch: () => void}) {
  const {settings, classes, subjects, chapters, exercises, loading, error} = useSiteData();
  const [heroQuery, setHeroQuery] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setPageMeta(`${settings.site_name} — Class 9 & 10 Mathematics (Punjab Board / PCTB)`, settings.hero_subtitle);
  }, [settings.site_name, settings.hero_subtitle]);

  const classStats = useMemo(() => {
    return classes.map((cls) => {
      const clsSubjects = subjects.filter((s) => s.class_id === cls.id);
      const subIds = new Set(clsSubjects.map((s) => s.id));
      const clsChapters = chapters.filter((ch) => subIds.has(ch.subject_id));
      const chIds = new Set(clsChapters.map((ch) => ch.id));
      const clsExercises = exercises.filter((ex) => chIds.has(ex.chapter_id));
      return {
        cls,
        subjectCount: clsSubjects.length,
        chapterCount: clsChapters.length,
        exerciseCount: clsExercises.length,
      };
    });
  }, [classes, subjects, chapters, exercises]);

  const featuredExercises = useMemo(() => {
    const classMap = new Map(classes.map((c) => [c.id, c]));
    const subjectMap = new Map(subjects.map((s) => [s.id, s]));
    const chapterMap = new Map(chapters.map((ch) => [ch.id, ch]));

    return exercises
      .map((ex) => {
        const ch = chapterMap.get(ex.chapter_id);
        const sub = ch ? subjectMap.get(ch.subject_id) : undefined;
        const cls = sub ? classMap.get(sub.class_id) : undefined;
        if (!ch || !sub || !cls) return null;
        return {
          exercise: ex,
          chapter: ch,
          subject: sub,
          cls,
          path: `/${cls.slug}/${sub.slug}/${ch.slug}/${ex.slug}`,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .slice(0, 6);
  }, [classes, subjects, chapters, exercises]);

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroQuery.trim()) {
      onOpenSearch();
      return;
    }
    const q = heroQuery.trim().toLowerCase();
    const match = featuredExercises.find(
      (item) =>
        item.exercise.title.toLowerCase().includes(q) ||
        item.chapter.title.toLowerCase().includes(q)
    );
    if (match) {
      navigate(match.path);
    } else {
      onOpenSearch();
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      {/* Hero Split */}
      <section className="grid items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-center lg:col-span-7">
          <p className="text-sm font-medium text-emerald-700">{settings.syllabus_note}</p>
          <h1
            className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl"
            style={{textWrap: 'balance'}}
          >
            {settings.hero_title}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            {settings.hero_subtitle}
          </p>

          {/* Search Action Bar */}
          <form onSubmit={handleQuickSearchSubmit} className="mt-7 flex max-w-xl flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                onFocus={onOpenSearch}
                placeholder="Search chapter, exercise (e.g. 4.3), or question..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
            >
              <span>Find Solution</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-7">
            <p className="mb-2.5 text-xs font-medium text-slate-500">Official Learning Channels</p>
            <SocialButtons />
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="h-full min-h-64 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {!imgFailed ? (
              <img
                src={HERO_IMAGE_SRC}
                alt="Mathematics study notebook with geometry diagrams and coordinate graph"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-64 flex-col items-center justify-center bg-slate-100 p-8 text-center">
                <BookOpen className="h-10 w-10 text-emerald-700" aria-hidden="true" />
                <p className="mt-3 font-display text-lg font-semibold text-slate-900">{settings.site_name}</p>
                <p className="mt-1 text-sm text-slate-600">Class 9 &amp; 10 Punjab Board Mathematics</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Supabase Setup Notice if environment variables are missing or invalid */}
      {!isSupabaseConfigured && (
        <section className="mt-10 rounded-xl border border-amber-200 bg-amber-50 p-6">
          <h2 className="font-display text-lg font-semibold text-amber-950">
            {supabaseConfigError
              ? 'Supabase URL Configuration Needs Attention'
              : 'Connect Supabase to Load Live Syllabus & Admin Content'}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-amber-900">
            {supabaseConfigError ? (
              supabaseConfigError
            ) : (
              <>
                Add <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">VITE_SUPABASE_URL</code> and{' '}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">VITE_SUPABASE_ANON_KEY</code> in your
                environment variables and run <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">supabase/schema.sql</code>{' '}
                in the Supabase SQL Editor. Once connected, all classes, chapters, exercises, PDFs, and YouTube links load live from your database.
              </>
            )}
          </p>
        </section>
      )}

      {/* Error State */}
      {error && (
        <section className="mt-10 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          Unable to load syllabus data: {error}
        </section>
      )}

      {/* Select Your Class */}
      <section className="mt-14">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Select Your Class</h2>
            <p className="mt-1 text-sm text-slate-600">
              Browse Punjab Curriculum &amp; Textbook Board (PCTB) chapters, exercise PDFs, and video explanations.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {[1, 2].map((skeleton) => (
              <div key={skeleton} className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white p-6" />
            ))}
          </div>
        ) : classStats.length === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm text-slate-600">
              {isSupabaseConfigured
                ? 'No classes have been added yet. Sign in to the Admin Panel to add Class 9 and Class 10.'
                : 'Classes will appear here once Supabase is connected.'}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {classStats.map(({cls, subjectCount, chapterCount, exerciseCount}) => (
              <Link
                key={cls.id}
                to={`/${cls.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-emerald-600"
              >
                <div>
                  <h3 className="font-display text-xl font-bold text-slate-900 group-hover:text-emerald-700">
                    {cls.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {cls.description || 'Complete PCTB syllabus notes, exercises, and solved questions.'}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-2 tabular-nums">
                    <span>{subjectCount} {subjectCount === 1 ? 'Subject' : 'Subjects'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{chapterCount} {chapterCount === 1 ? 'Chapter' : 'Chapters'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{exerciseCount} {exerciseCount === 1 ? 'Exercise' : 'Exercises'}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    Open
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Exercises */}
      {featuredExercises.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-bold text-slate-900">Exercise Quick Access</h2>
          <p className="mt-1 text-sm text-slate-600">
            Jump straight into an exercise to view, download, or print PDF solutions and watch video lectures.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredExercises.map(({exercise, chapter, cls, path}) => (
              <Link
                key={exercise.id}
                to={path}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-600"
              >
                <div>
                  <div className="text-xs text-slate-500">
                    {cls.name} · Chapter {chapter.chapter_number}
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900 group-hover:text-emerald-700">
                    {exercise.title}
                  </h3>
                  {exercise.description && (
                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{exercise.description}</p>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    {exercise.pdf_url ? 'PDF Ready' : 'PDF Soon'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Video className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    {exercise.youtube_url ? 'Video Ready' : 'Video Soon'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
