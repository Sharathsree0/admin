// Shared helpers for the B2B admin.

// Pull an array out of {success, products:[...]} | {data:[...]} | [...]
export function pickList<T = any>(data: any, key: string): T[] {
  if (Array.isArray(data)) return data;
  if (!data) return [];
  if (Array.isArray(data[key])) return data[key];
  if (Array.isArray(data.data)) return data.data;
  if (data.data && Array.isArray(data.data[key])) return data.data[key];
  return [];
}

// Uploaded files are served by the backend at /uploads/... .
// next.config.ts proxies /uploads/* to the backend, so a root-relative path works in dev AND production.
export function resolveMediaUrl(path?: string | null): string {
  if (!path) return '';
  if (/^(https?:)?\/\//i.test(path) || path.startsWith('blob:') || path.startsWith('data:')) return path;
  const normalized = path.replace(/\\/g, '/');
  const clean = normalized.replace(/^\/?(uploads\/)?/, '');
  return `/uploads/${clean}`;
}

export const isVideoUrl = (url?: string | null): boolean => {
  if (!url) return false;
  const p = url.split('?')[0].toLowerCase();
  return ['.mp4', '.webm', '.ogg', '.mov', '.m4v', '.avi'].some((e) => p.endsWith(e));
};

export function formatDate(iso?: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export const waLink = (phone?: string | null, text?: string): string => {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  return digits ? `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}` : '';
};

export type InquiryStatus = 'new' | 'contacted' | 'closed';

export const STATUS_STYLES: Record<InquiryStatus, string> = {
  new: 'bg-blue-50 text-blue-700 border-blue-200',
  contacted: 'bg-amber-50 text-amber-700 border-amber-200',
  closed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};
