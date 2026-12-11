import {Link} from 'react-router-dom';
import {useSiteData} from '../context/SiteDataContext';
import {SocialButtons} from './SocialButtons';

export function Footer() {
  const {settings, classes, isAdmin} = useSiteData();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <Link to="/" className="font-display text-lg font-bold text-slate-900">
              {settings.site_name}
            </Link>
            <p className="mt-2.5 max-w-sm text-sm leading-relaxed text-slate-600">
              {settings.syllabus_note}
            </p>
            <div className="mt-5">
              <SocialButtons compact />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Syllabus</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/" className="transition-colors hover:text-emerald-700">
                  All Classes
                </Link>
              </li>
              {classes.map((cls) => (
                <li key={cls.id}>
                  <Link to={`/${cls.slug}`} className="transition-colors hover:text-emerald-700">
                    {cls.name} Mathematics
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Legal &amp; Portal</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/privacy-policy" className="transition-colors hover:text-emerald-700">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/disclaimer" className="transition-colors hover:text-emerald-700">
                  Disclaimer
                </Link>
              </li>
              <li>
                <Link
                  to={isAdmin ? '/admin' : '/admin/login'}
                  className="transition-colors hover:text-emerald-700"
                >
                  {isAdmin ? 'Admin Dashboard' : 'Admin Login'}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            © {year} {settings.site_name}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/privacy-policy" className="hover:text-slate-900">
              Privacy Policy
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/disclaimer" className="hover:text-slate-900">
              Disclaimer
            </Link>
            <span aria-hidden="true">·</span>
            <Link to={isAdmin ? '/admin' : '/admin/login'} className="hover:text-slate-900">
              Admin Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
