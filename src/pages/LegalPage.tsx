import {useEffect} from 'react';
import {Breadcrumbs} from '../components/Breadcrumbs';
import {useSiteData} from '../context/SiteDataContext';
import {setPageMeta} from '../lib/utils';

export function LegalPage({type}: {type: 'privacy' | 'disclaimer'}) {
  const {settings} = useSiteData();
  const isPrivacy = type === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Disclaimer';
  const content = isPrivacy ? settings.privacy_policy : settings.disclaimer;

  useEffect(() => {
    setPageMeta(`${title} — ${settings.site_name}`, `${title} for ${settings.site_name}.`);
  }, [title, settings.site_name]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Breadcrumbs items={[{label: 'Home', to: '/'}, {label: title}]} />

      <article className="rounded-xl border border-slate-200 bg-white p-6 sm:p-10">
        <h1 className="font-display text-3xl font-bold text-slate-900">{title}</h1>
        <p className="mt-2 text-xs text-slate-500">{settings.site_name}</p>

        <div className="mt-6 space-y-4 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
          {content}
        </div>
      </article>
    </main>
  );
}
