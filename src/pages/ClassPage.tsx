import {useEffect} from 'react';
import {ArrowRight, BookOpen} from 'lucide-react';
import {Link, useParams} from 'react-router-dom';
import {Breadcrumbs} from '../components/Breadcrumbs';
import {useSiteData} from '../context/SiteDataContext';
import {setPageMeta} from '../lib/utils';

export function ClassPage() {
  const {classSlug} = useParams<{classSlug: string}>();
  const {settings, classes, subjects, chapters, loading} = useSiteData();

  const currentClass = classes.find((c) => c.slug === classSlug);
  const classSubjects = currentClass
    ? subjects.filter((s) => s.class_id === currentClass.id)
    : [];

  useEffect(() => {
    if (currentClass) {
      setPageMeta(
        `${currentClass.name} Mathematics — ${settings.site_name}`,
        currentClass.description || `Browse subjects and chapters for ${currentClass.name} Punjab Board.`
      );
    }
  }, [currentClass, settings.site_name]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
        <div className="mt-6 h-40 animate-pulse rounded-xl bg-white" />
      </main>
    );
  }

  if (!currentClass) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-2xl font-bold text-slate-900">Class Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The requested class page could not be found in the syllabus.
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
      <Breadcrumbs items={[{label: 'Home', to: '/'}, {label: currentClass.name}]} />

      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl font-bold text-slate-900">{currentClass.name}</h1>
        {currentClass.description && (
          <p className="mt-2 max-w-2xl text-base text-slate-600">{currentClass.description}</p>
        )}
      </div>

      <section className="mt-8">
        <h2 className="font-display text-lg font-semibold text-slate-900">Subjects</h2>

        {classSubjects.length === 0 ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            No subjects have been added under {currentClass.name} yet.
          </div>
        ) : (
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            {classSubjects.map((subject) => {
              const chCount = chapters.filter((ch) => ch.subject_id === subject.id).length;
              return (
                <Link
                  key={subject.id}
                  to={`/${currentClass.slug}/${subject.slug}`}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-emerald-600"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <BookOpen className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                      <h3 className="font-display text-xl font-bold text-slate-900 group-hover:text-emerald-700">
                        {subject.name}
                      </h3>
                    </div>
                    {subject.description && (
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">{subject.description}</p>
                    )}
                  </div>
                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                    <span className="tabular-nums">
                      {chCount} {chCount === 1 ? 'Chapter' : 'Chapters'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      View Chapters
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
