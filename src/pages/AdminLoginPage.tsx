import {useEffect, useState} from 'react';
import {Lock, LogIn} from 'lucide-react';
import {Link, useNavigate} from 'react-router-dom';
import {useSiteData} from '../context/SiteDataContext';
import {isSupabaseConfigured, supabase, supabaseConfigError} from '../lib/supabase';
import {getErrorMessage, setPageMeta} from '../lib/utils';

export function AdminLoginPage() {
  const {settings, isAdmin, authLoading} = useSiteData();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    setPageMeta(`Admin Login — ${settings.site_name}`);
  }, [settings.site_name]);

  useEffect(() => {
    if (!authLoading && isAdmin) {
      navigate('/admin', {replace: true});
    }
  }, [authLoading, isAdmin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setErrorMsg(
        supabaseConfigError ||
          'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const {data, error} = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.session) {
        setErrorMsg(error?.message || 'Invalid email or password.');
        setSubmitting(false);
        return;
      }

      const {data: adminAllowed, error: rpcError} = await supabase.rpc('is_admin');
      if (rpcError || !adminAllowed) {
        await supabase.auth.signOut();
        setErrorMsg('This account is not authorized as an administrator.');
        setSubmitting(false);
        return;
      }

      navigate('/admin', {replace: true});
    } catch (err) {
      setErrorMsg(getErrorMessage(err, 'Unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">Admin Login</h1>
            <p className="text-xs text-slate-500">{settings.site_name} Management Portal</p>
          </div>
        </div>

        {!isSupabaseConfigured ? (
          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
            {supabaseConfigError ? (
              <p className="font-medium text-red-800">{supabaseConfigError}</p>
            ) : (
              <>
                Supabase environment variables (<code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>) are not configured yet. Configure them to enable admin sign-in.
              </>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {errorMsg && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                {errorMsg}
              </div>
            )}

            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-slate-700">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-slate-700">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            </button>

            <p className="pt-2 text-center text-xs text-slate-500">
              Restricted to authorized administrator only. Public registration is disabled.
            </p>
          </form>
        )}

        <div className="mt-6 border-t border-slate-100 pt-4 text-center">
          <Link to="/" className="text-xs font-medium text-slate-600 hover:text-emerald-700">
            ← Return to Public Website
          </Link>
        </div>
      </div>
    </main>
  );
}
