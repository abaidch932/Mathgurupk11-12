import {Facebook, MessageCircle, Youtube} from 'lucide-react';
import {useSiteData} from '../context/SiteDataContext';
import {getSafeExternalUrl} from '../lib/utils';

export function SocialButtons({compact = false}: {compact?: boolean}) {
  const {settings} = useSiteData();

  const youtube = getSafeExternalUrl(settings.youtube_url);
  const whatsapp = getSafeExternalUrl(settings.whatsapp_url);
  const facebook = getSafeExternalUrl(settings.facebook_url);

  const items = [
    youtube && {
      label: 'YouTube',
      href: youtube,
      icon: Youtube,
      style: 'border-red-200 bg-red-50/70 text-red-700 hover:bg-red-100',
    },
    whatsapp && {
      label: 'WhatsApp',
      href: whatsapp,
      icon: MessageCircle,
      style: 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100',
    },
    facebook && {
      label: 'Facebook',
      href: facebook,
      icon: Facebook,
      style: 'border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100',
    },
  ].filter(Boolean) as Array<{
    label: string;
    href: string;
    icon: typeof Youtube;
    style: string;
  }>;

  if (items.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <a
            key={item.label}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-2 rounded-lg border font-medium transition-colors whitespace-nowrap shrink-0 ${
              compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'
            } ${item.style}`}
          >
            <Icon className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
            <span>{item.label}</span>
          </a>
        );
      })}
    </div>
  );
}
