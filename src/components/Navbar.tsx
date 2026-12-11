import {useState} from 'react';
import {Menu, Search, X} from 'lucide-react';
import {Link, NavLink} from 'react-router-dom';
import {useSiteData} from '../context/SiteDataContext';

const DEFAULT_EMBLEM_SRC = '/src/assets/images/math_guru_emblem_1796964241869.jpg';

export function Navbar({onOpenSearch}: {onOpenSearch: () => void}) {
  const {settings, classes} = useSiteData();
  const [mobileOpen, setMobileOpen] = useState(false);

  const primaryClasses = classes.slice(0, 2);
  const logoSrc = settings.logo_url || DEFAULT_EMBLEM_SRC;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-600"
        >
          <img
            src={logoSrc}
            alt={settings.site_name}
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-lg border border-slate-200 object-cover"
          />
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            {settings.site_name}
          </span>
        </Link>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
          <NavLink
            to="/"
            end
            className={({isActive}) =>
              `text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                isActive ? 'text-emerald-700 underline underline-offset-4' : 'text-slate-600 hover:text-slate-900'
              }`
            }
          >
            Home
          </NavLink>
          {primaryClasses.map((cls) => (
            <NavLink
              key={cls.id}
              to={`/${cls.slug}`}
              className={({isActive}) =>
                `text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive ? 'text-emerald-700 underline underline-offset-4' : 'text-slate-600 hover:text-slate-900'
                }`
              }
            >
              {cls.name}
            </NavLink>
          ))}
          <NavLink
            to="/privacy-policy"
            className={({isActive}) =>
              `text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                isActive ? 'text-emerald-700 underline underline-offset-4' : 'text-slate-600 hover:text-slate-900'
              }`
            }
          >
            Privacy
          </NavLink>
          <NavLink
            to="/disclaimer"
            className={({isActive}) =>
              `text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                isActive ? 'text-emerald-700 underline underline-offset-4' : 'text-slate-600 hover:text-slate-900'
              }`
            }
          >
            Disclaimer
          </NavLink>
        </nav>

        {/* Zone 3: Single primary action + mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 md:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav aria-label="Mobile navigation" className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Home
            </Link>
            {classes.map((cls) => (
              <Link
                key={cls.id}
                to={`/${cls.slug}`}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {cls.name}
              </Link>
            ))}
            <Link
              to="/privacy-policy"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Privacy Policy
            </Link>
            <Link
              to="/disclaimer"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Disclaimer
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
