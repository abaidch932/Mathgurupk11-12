export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/\./g, '-')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function getSafeExternalUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function extractYouTubeId(rawUrl: string | null | undefined): string | null {
  const safeUrl = getSafeExternalUrl(rawUrl);
  if (!safeUrl) return null;

  try {
    const parsed = new URL(safeUrl);
    const hostname = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let candidate = '';

    if (hostname === 'youtu.be') {
      candidate = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
    } else if (
      hostname === 'youtube.com' ||
      hostname === 'm.youtube.com' ||
      hostname === 'youtube-nocookie.com'
    ) {
      if (parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v') ?? '';
      } else if (
        parsed.pathname.startsWith('/embed/') ||
        parsed.pathname.startsWith('/shorts/') ||
        parsed.pathname.startsWith('/live/')
      ) {
        candidate = parsed.pathname.split('/').filter(Boolean)[1] ?? '';
      }
    }

    if (/^[a-zA-Z0-9_-]{11}$/.test(candidate)) {
      return candidate;
    }
    return null;
  } catch {
    return null;
  }
}

export function getSafeYouTubeEmbedUrl(rawUrl: string | null | undefined): string | null {
  const videoId = extractYouTubeId(rawUrl);
  if (!videoId) return null;
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
}

export function setPageMeta(title: string, description?: string) {
  document.title = title;
  if (description) {
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', description);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', title);
    }
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) {
      ogDesc.setAttribute('content', description);
    }
  }
}

export function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    return err.message || fallback;
  }
  if (err && typeof err === 'object') {
    const record = err as {code?: unknown; message?: unknown; details?: unknown; hint?: unknown};
    const code = typeof record.code === 'string' ? record.code : '';
    const message = typeof record.message === 'string' ? record.message : '';

    if (code === '23505') {
      return 'An item with this URL slug already exists. Use a different URL slug or edit the existing item.';
    }
    if (code === '42501' || message.toLowerCase().includes('row-level security')) {
      return 'Permission denied by Row Level Security. Make sure your login email is added to public.admin_users in Supabase SQL Editor.';
    }
    if (code === '42P01' || message.toLowerCase().includes('does not exist')) {
      return 'Database table not found. Please run supabase/schema.sql in your Supabase SQL Editor.';
    }
    if (message) {
      return message;
    }
  }
  return fallback;
}

