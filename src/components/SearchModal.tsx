import {useEffect, useRef, useState} from 'react';
import {ArrowRight, BookOpen, FileText, HelpCircle, Layers, Search, X} from 'lucide-react';
import {useNavigate} from 'react-router-dom';
import {useSiteData} from '../context/SiteDataContext';
import type {SearchHit} from '../types/database';

export function SearchModal({open, onClose}: {open: boolean; onClose: () => void}) {
  const {searchContent} = useSiteData();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
      setResults([]);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      const hits = await searchContent(trimmed);
      if (!cancelled) {
        setResults(hits);
        setSearching(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, searchContent]);

  if (!open) return null;

  const iconForType = (type: SearchHit['type']) => {
    switch (type) {
      case 'class':
      case 'subject':
        return BookOpen;
      case 'chapter':
        return Layers;
      case 'question':
        return HelpCircle;
      default:
        return FileText;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 p-4 pt-16 backdrop-blur-xs sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Search syllabus"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chapters, exercises (e.g. Exercise 4.3), or questions..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3">
          {!query.trim() ? (
            <p className="px-3 py-6 text-center text-sm text-slate-500">
              Type a class, chapter name, exercise number (like 4.3), or question keyword.
            </p>
          ) : searching ? (
            <p className="px-3 py-6 text-center text-sm text-slate-500">Searching syllabus...</p>
          ) : results.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-slate-500">
              No matching chapters, exercises, or questions found for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {results.map((hit) => {
                const Icon = iconForType(hit.type);
                return (
                  <li key={hit.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate(hit.path);
                      }}
                      className="flex w-full items-center justify-between gap-4 rounded-lg px-3 py-3 text-left transition-colors hover:bg-slate-50"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">{hit.title}</p>
                          <p className="mt-0.5 truncate text-xs text-slate-500">{hit.subtitle}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
