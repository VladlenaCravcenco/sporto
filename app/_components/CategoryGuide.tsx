import type { CategoryGuide as Guide } from '../_lib/category-guides';
import type { CatalogNavigationCategory } from '../_lib/catalog-data';
import { CatalogLink } from './CatalogLink';

export function CategoryGuide({ guide, category, language, subcategory }: {
  guide: Guide; category: CatalogNavigationCategory; language: 'ro' | 'ru'; subcategory?: string;
}) {
  const ru = language === 'ru';
  const related = category.subcategories.filter(child => child.id !== subcategory).slice(0, 4);
  return <section aria-labelledby="category-guide-heading" className="mt-8 border-t border-gray-200">
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-gray-900 [&::-webkit-details-marker]:hidden">
        <h2 id="category-guide-heading" className="text-base font-medium">{guide.heading}</h2>
        <span aria-hidden="true" className="shrink-0 text-xl leading-none group-open:rotate-45">+</span>
      </summary>
      <div className="pb-5">
        <ol className="grid gap-3 md:grid-cols-3">
          {guide.points.map((point, index) => <li key={point.title} className="flex gap-3 rounded-md border border-gray-200 bg-white p-4">
            <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-medium text-gray-600">{index + 1}</span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-gray-900">{point.title}</h3>
              <p className="mt-1 text-sm leading-5 text-gray-600">{point.text}</p>
            </div>
          </li>)}
        </ol>
        <nav aria-label={ru ? 'Связанные разделы' : 'Categorii conexe'} className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-600">
          {related.length > 0 && <span>{ru ? 'Смотрите также:' : 'Vedeți și:'}</span>}
          {related.map(child => <CatalogLink key={child.id} className="underline underline-offset-4 hover:text-black" href={`/${language}/catalog?${new URLSearchParams({ category: category.id, subcategory: child.id })}`}>{child.name[language]}</CatalogLink>)}
          <CatalogLink href={`/${language}/delivery-terms`} className="underline underline-offset-4 hover:text-black">{ru ? 'Доставка' : 'Livrare'}</CatalogLink>
          <CatalogLink href={`/${language}/contacts`} className="underline underline-offset-4 hover:text-black">{ru ? 'Помощь с выбором' : 'Ajutor la alegere'}</CatalogLink>
        </nav>
      </div>
    </details>
  </section>;
}
