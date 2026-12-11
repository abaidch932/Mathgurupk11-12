import {useEffect} from 'react';
import {ArrowLeft, ArrowRight, FileText, Video} from 'lucide-react';
import {Link, useParams} from 'react-router-dom';
import {Breadcrumbs} from '../components/Breadcrumbs';
import {useSiteData} from '../context/SiteDataContext';
import {setPageMeta} from '../lib/utils';

export function ChapterPage() {
  const {classSlug, subjectSlug, chapterSlug} = useParams<{
    classSlug: string;
    subjectSlug: string;
    chapterSlug: string;
  }>();
  const {settings, classes, subjects, chapters, exercises, loading} = useSiteData();

  const currentClass = classes.find((c) => c.slug === classSlug);
  const currentSubject = currentClass
    ? subjects.find((s) => s.class_id === currentClass.id && s.slug === subjectSlug)
    : undefined;
  const subjectChapters = currentSubject
    ? chapters.filter((ch) => ch.subject_id === currentSubject.id)
    : [];
  const currentChapterIndex = subjectChapters.findIndex((ch) => ch.slug === chapterSlug);
  const currentChapter = currentChapterIndex >= 0 ? subjectChapters[currentChapterIndex] : undefined;

  const chapterExercises = currentChapter
    ? exercises.filter((ex) => ex.chapter_id === currentChapter.id)
    : [];

  const prevChapter = currentChapterIndex > 0 ? subjectChapters[currentChapterIndex - 1] : null;
  const nextChapter =
    currentChapterIndex >= 0 && currentChapterIndex < subjectChapters.length - 1
      ? subjectChapters[currentChapterIndex + 1]
      : null;

  useEffect(() => {
    if (currentClass && currentSubject && currentChapter) {
      setPageMeta(
        `Chapter ${currentChapter.chapter_number}: ${currentChapter.title} (${currentClass.name}) — ${settings.site_name}`,
        currentChapter.description || `Exercises and solutions for Chapter ${currentChapter.chapter_number}.`
      );
    }
  }, [currentClass, currentSubject, currentChapter, settings.site_name]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="h-8 w-72 animate-pulse rounded bg-slate-200" />
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-white" />
          ))}
        </div>
      </main>
    );
  }

  if (!currentClass || !currentSubject || !currentChapter) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-2xl font-bold text-slate-900">Chapter Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">The requested chapter could not be found.</p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Back to Home
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Breadcrumbs
        items={[
          {label: 'Home', to: '/'},
          {label: currentClass.name, to: `/${currentClass.slug}`},
          {label: currentSubject.name, to: `/${currentClass.slug}/${currentSubject.slug}`},
          {label: `Chapter ${currentChapter.chapter_number}: ${currentChapter.title}`},
        ]}
      />

      <div className="border-b border-slate-200 pb-6">
        <p className="font-mono text-xs font-medium text-emerald-700 tabular-nums">
          {currentClass.name} · {currentSubject.name} · Chapter {currentChapter.chapter_number}
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-bold text-slate-900">{currentChapter.title}</h1>
        {currentChapter.description && (
          <p className="mt-2 max-w-3xl text-base text-slate-600">{currentChapter.description}</p>
        )}
      </div>

      <section className="mt-8">
        <h2 className="font-display text-lg font-semibold text-slate-900">Exercises</h2>

        {chapterExercises.length === 0 ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            No exercises added to this chapter yet.
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {chapterExercises.map((ex) => (
              <Link
                key={ex.id}
                to={`/${currentClass.slug}/${currentSubject.slug}/${currentChapter.slug}/${ex.slug}`}
                className="group flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-emerald-700">
                    {ex.title}
                  </h3>
                  {ex.description && <p className="mt-1 text-sm text-slate-600">{ex.description}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {ex.pdf_url ? 'PDF Solution Included' : 'PDF Not Uploaded Yet'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Video className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {ex.youtube_url ? 'Video Lecture Available' : 'Video Coming Soon'}
                    </span>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                  Open Exercise
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Previous / Next Chapter */}
      {(prevChapter || nextChapter) && (
        <div className="mt-10 flex flex-col justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row">
          {prevChapter ? (
            <Link
              to={`/${currentClass.slug}/${currentSubject.slug}/${prevChapter.slug}`}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-emerald-600 hover:text-emerald-700"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>
                Previous: Chapter {prevChapter.chapter_number}
              </span>
            </Link>
          ) : (
            <div />
          )}

          {nextChapter && (
            <Link
              to={`/${currentClass.slug}/${currentSubject.slug}/${nextChapter.slug}`}
              className="inline-flex items-center justify-end gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-emerald-600 hover:text-emerald-700"
            >
              <span>
                Next: Chapter {nextChapter.chapter_number}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
