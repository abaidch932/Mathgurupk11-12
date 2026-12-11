import {useEffect, useMemo, useState} from 'react';
import {ArrowRight, Search} from 'lucide-react';
import {Link, useParams} from 'react-router-dom';
import {Breadcrumbs} from '../components/Breadcrumbs';
import {useSiteData} from '../context/SiteDataContext';
import {setPageMeta} from '../lib/utils';

export function SubjectPage() {
  const {classSlug, subjectSlug} = useParams<{classSlug: string; subjectSlug: string}>();
  const {settings, classes, subjects, chapters, exercises, loading} = useSiteData();
  const [filterText, setFilterText] = useState('');

  const currentClass = classes.find((c) => c.slug === classSlug);
  const currentSubject = currentClass
    ? subjects.find((s) => s.class_id === currentClass.id && s.slug === subjectSlug)
    : undefined;

  const subjectChapters = useMemo(() => {
    if (!currentSubject) return [];
    const list = chapters.filter((ch) => ch.subject_id === currentSubject.id);
    const q = filterText.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (ch) =>
        ch.title.toLowerCase().includes(q) ||
        String(ch.chapter_number).includes(q) ||
        ch.description.toLowerCase().includes(q)
    );
  }, [currentSubject, chapters, filterText]);

  useEffect(() => {
    if (currentClass && currentSubject) {
      setPageMeta(
        `${currentClass.name} ${currentSubject.name} Chapters — ${settings.site_name}`,
        currentSubject.description || `All chapters for ${currentClass.name} ${currentSubject.name}.`
      );
    }
  }, [currentClass, currentSubject, settings.site_name]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-white" />
          ))}
        </div>
      </main>
    );
  }

  if (!currentClass || !currentSubject) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-2xl font-bold text-slate-900">Subject Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">The requested subject could not be found.</p>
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
          {label: currentSubject.name},
        ]}
      />

      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium text-emerald-700">{currentClass.name}</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">{currentSubject.name}</h1>
          {currentSubject.description && (
            <p className="mt-2 max-w-2xl text-base text-slate-600">{currentSubject.description}</p>
          )}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter chapters..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
          />
        </div>
      </div>

      <section className="mt-8">
        {subjectChapters.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            {filterText ? 'No chapters match your filter.' : 'No chapters added yet for this subject.'}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {subjectChapters.map((chapter) => {
              const exCount = exercises.filter((ex) => ex.chapter_id === chapter.id).length;
              return (
                <Link
                  key={chapter.id}
                  to={`/${currentClass.slug}/${currentSubject.slug}/${chapter.slug}`}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-emerald-600"
                >
                  <div>
                    <div className="font-mono text-xs font-medium text-emerald-700 tabular-nums">
                      Chapter {chapter.chapter_number}
                    </div>
                    <h2 className="mt-1.5 font-display text-lg font-bold text-slate-900 group-hover:text-emerald-700">
                      {chapter.title}
                    </h2>
                    {chapter.description && (
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">{chapter.description}</p>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span className="tabular-nums">
                      {exCount} {exCount === 1 ? 'Exercise' : 'Exercises'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      Open Chapter
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
