import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Printer,
  Video,
  Youtube,
} from 'lucide-react';
import {Link, useParams} from 'react-router-dom';
import {Breadcrumbs} from '../components/Breadcrumbs';
import {useSiteData} from '../context/SiteDataContext';
import {supabase} from '../lib/supabase';
import {getSafeExternalUrl, getSafeYouTubeEmbedUrl, setPageMeta} from '../lib/utils';
import type {QuestionItem} from '../types/database';

export function ExercisePage() {
  const {classSlug, subjectSlug, chapterSlug, exerciseSlug} = useParams<{
    classSlug: string;
    subjectSlug: string;
    chapterSlug: string;
    exerciseSlug: string;
  }>();

  const {settings, classes, subjects, chapters, exercises, loading} = useSiteData();

  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [showPdfViewer, setShowPdfViewer] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const pdfIframeRef = useRef<HTMLIFrameElement>(null);

  const currentClass = classes.find((c) => c.slug === classSlug);
  const currentSubject = currentClass
    ? subjects.find((s) => s.class_id === currentClass.id && s.slug === subjectSlug)
    : undefined;
  const subjectChapters = currentSubject
    ? chapters.filter((ch) => ch.subject_id === currentSubject.id)
    : [];
  const currentChapter = subjectChapters.find((ch) => ch.slug === chapterSlug);

  const currentExercise = currentChapter
    ? exercises.find((ex) => ex.chapter_id === currentChapter.id && ex.slug === exerciseSlug)
    : undefined;

  // Build ordered list of exercises across the entire subject for seamless Previous / Next navigation
  const orderedSubjectExercises = useMemo(() => {
    const list: Array<{chapterSlug: string; exercise: typeof exercises[number]}> = [];
    for (const ch of subjectChapters) {
      const chEx = exercises.filter((ex) => ex.chapter_id === ch.id);
      for (const ex of chEx) {
        list.push({chapterSlug: ch.slug, exercise: ex});
      }
    }
    return list;
  }, [subjectChapters, exercises]);

  const currentIndex = currentExercise
    ? orderedSubjectExercises.findIndex((item) => item.exercise.id === currentExercise.id)
    : -1;
  const prevExercise = currentIndex > 0 ? orderedSubjectExercises[currentIndex - 1] : null;
  const nextExercise =
    currentIndex >= 0 && currentIndex < orderedSubjectExercises.length - 1
      ? orderedSubjectExercises[currentIndex + 1]
      : null;

  useEffect(() => {
    if (currentClass && currentSubject && currentChapter && currentExercise) {
      setPageMeta(
        `${currentExercise.title} — ${currentClass.name} ${currentSubject.name} Chapter ${currentChapter.chapter_number} | ${settings.site_name}`,
        currentExercise.description ||
          `Download PDF notes and watch video lecture for ${currentClass.name} ${currentExercise.title}.`
      );
    }
  }, [currentClass, currentSubject, currentChapter, currentExercise, settings.site_name]);

  // Fetch questions strictly scoped to THIS exercise.id
  useEffect(() => {
    if (!supabase || !currentExercise) {
      setQuestions([]);
      return;
    }

    let cancelled = false;
    setQuestionsLoading(true);

    supabase
      .from('questions')
      .select('*')
      .eq('exercise_id', currentExercise.id)
      .order('sort_order', {ascending: true})
      .order('question_number', {ascending: true})
      .then(({data, error}) => {
        if (cancelled) return;
        if (!error && data) {
          setQuestions(data);
        } else {
          setQuestions([]);
        }
        setQuestionsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentExercise]);

  const safePdfUrl = getSafeExternalUrl(currentExercise?.pdf_url);
  const safeYoutubeEmbed = getSafeYouTubeEmbedUrl(currentExercise?.youtube_url);
  const safeChannelUrl = getSafeExternalUrl(settings.youtube_url);

  const handleDownloadPdf = async () => {
    if (!safePdfUrl || !currentExercise) return;
    setDownloadingPdf(true);
    try {
      const response = await fetch(safePdfUrl);
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.download =
        currentExercise.pdf_filename || `${currentExercise.slug}-math-guru-pk.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      const anchor = document.createElement('a');
      anchor.href = safePdfUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.download = currentExercise.pdf_filename || `${currentExercise.slug}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrintPdf = () => {
    if (!safePdfUrl) return;
    if (pdfIframeRef.current?.contentWindow) {
      try {
        pdfIframeRef.current.contentWindow.focus();
        pdfIframeRef.current.contentWindow.print();
        return;
      } catch {
        // Cross-origin iframe print falls back to dedicated print window/tab
      }
    }
    const anchor = document.createElement('a');
    anchor.href = safePdfUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="h-6 w-80 animate-pulse rounded bg-slate-200" />
        <div className="mt-6 h-96 animate-pulse rounded-xl bg-white" />
      </main>
    );
  }

  if (!currentClass || !currentSubject || !currentChapter || !currentExercise) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-2xl font-bold text-slate-900">Exercise Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          This exercise page could not be found in the syllabus.
        </p>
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
          {
            label: `Chapter ${currentChapter.chapter_number}`,
            to: `/${currentClass.slug}/${currentSubject.slug}/${currentChapter.slug}`,
          },
          {label: currentExercise.title},
        ]}
      />

      {/* Exercise Header */}
      <header className="border-b border-slate-200 pb-6">
        <p className="font-mono text-xs font-medium text-emerald-700 tabular-nums">
          {currentClass.name} · {currentSubject.name} · Chapter {currentChapter.chapter_number}:{' '}
          {currentChapter.title}
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-bold text-slate-900">
          {currentExercise.title}
        </h1>
        {currentExercise.description && (
          <p className="mt-2 max-w-3xl text-base text-slate-600">{currentExercise.description}</p>
        )}
      </header>

      {/* Main Content Grid: PDF Notes & Video Solution */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* PDF Section (Strict per-exercise isolation) */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <FileText className="h-5 w-5 text-emerald-700" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-slate-900">PDF Solution Notes</h2>
            </div>

            {safePdfUrl && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPdfViewer((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{showPdfViewer ? 'Hide Viewer' : 'View PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{downloadingPdf ? 'Preparing...' : 'Download PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Print</span>
                </button>
              </div>
            )}
          </div>

          {safePdfUrl ? (
            <div className="mt-4">
              {currentExercise.pdf_filename && (
                <p className="mb-3 text-xs text-slate-500">
                  File: <span className="font-mono">{currentExercise.pdf_filename}</span>
                </p>
              )}

              {showPdfViewer && (
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                  <iframe
                    ref={pdfIframeRef}
                    src={`${safePdfUrl}#toolbar=1&navpanes=0`}
                    title={`${currentExercise.title} PDF Notes`}
                    className="h-[540px] w-full bg-white"
                  />
                </div>
              )}

              <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                <span>Having trouble viewing on mobile?</span>
                <a
                  href={safePdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline"
                >
                  Open PDF in new tab
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center">
              <FileText className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-slate-700">
                PDF notes for {currentExercise.title} are not uploaded yet.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Check back soon or watch the video lecture alongside this exercise.
              </p>
            </div>
          )}
        </section>

        {/* YouTube Video Lecture Section */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <Video className="h-5 w-5 text-red-600" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-slate-900">Video Lecture</h2>
          </div>

          {safeYoutubeEmbed ? (
            <div className="mt-4">
              <div className="aspect-video w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-950">
                <iframe
                  src={safeYoutubeEmbed}
                  title={`${currentExercise.title} Video Solution`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              </div>
              {currentExercise.youtube_url && (
                <a
                  href={getSafeExternalUrl(currentExercise.youtube_url) ?? '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:underline"
                >
                  <Youtube className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Watch on YouTube</span>
                </a>
              )}
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center">
              <Youtube className="h-8 w-8 text-slate-400" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-slate-800">Video solution coming soon</p>
              <p className="mt-1 text-xs text-slate-500">
                Subscribe to Math Guru PK on YouTube to get notified when this lecture is uploaded.
              </p>
              {safeChannelUrl && (
                <a
                  href={safeChannelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <Youtube className="h-4 w-4" aria-hidden="true" />
                  <span>Visit Math Guru PK YouTube</span>
                </a>
              )}
            </div>
          )}

          {/* Questions List for this Exercise */}
          <div className="mt-8 border-t border-slate-100 pt-6">
            <h3 className="font-display text-base font-bold text-slate-900">
              Questions Included ({questions.length})
            </h3>

            {questionsLoading ? (
              <p className="mt-3 text-sm text-slate-500">Loading questions...</p>
            ) : questions.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">
                Complete step-by-step questions are available in the PDF notes above.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {questions.map((q) => (
                  <li key={q.id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                    <div className="font-mono text-xs font-semibold text-emerald-700">
                      {q.question_number}
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-900">{q.question_text}</p>
                    {q.solution_notes && (
                      <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                        {q.solution_notes}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Previous / Next Exercise Navigation */}
      <nav
        aria-label="Exercise navigation"
        className="mt-10 flex flex-col justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row"
      >
        {prevExercise ? (
          <Link
            to={`/${currentClass.slug}/${currentSubject.slug}/${prevExercise.chapterSlug}/${prevExercise.exercise.slug}`}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-emerald-600 hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Previous: {prevExercise.exercise.title}</span>
          </Link>
        ) : (
          <div />
        )}

        {nextExercise && (
          <Link
            to={`/${currentClass.slug}/${currentSubject.slug}/${nextExercise.chapterSlug}/${nextExercise.exercise.slug}`}
            className="inline-flex items-center justify-end gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-emerald-600 hover:text-emerald-700"
          >
            <span>Next: {nextExercise.exercise.title}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        )}
      </nav>
    </main>
  );
}
