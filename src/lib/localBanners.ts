import type { BannerRow } from './supabase';

export const localBanners = process.env.NODE_ENV === 'development';
export const bannerDraftKey = 'sporto:banner-drafts:v1';

export function readBannerDrafts(rows: BannerRow[]) {
  if (!localBanners) return rows;
  const saved = localStorage.getItem(bannerDraftKey);
  if (saved) return JSON.parse(saved) as BannerRow[];
  const recovered = JSON.parse(process.env.NEXT_PUBLIC_BANNER_RECOVERY || '{}') as Record<string, Partial<BannerRow>>;
  return rows.map(row => ({ ...row, ...recovered[row.id] }));
}
