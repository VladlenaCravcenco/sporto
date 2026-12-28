type BannerCopy = Partial<Record<'title_ro' | 'title_ru' | 'subtitle_ro' | 'subtitle_ru', string | null>>;

export function bannerText(banner: BannerCopy, language: string) {
  const title = (language === 'ru' && banner.title_ru?.trim()) || banner.title_ro?.trim() || '';
  const subtitle = (language === 'ru' && banner.subtitle_ru?.trim()) || banner.subtitle_ro?.trim() || '';
  return { title, subtitle };
}
