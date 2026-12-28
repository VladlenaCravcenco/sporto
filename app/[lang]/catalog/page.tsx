import { CategoryGuide } from '../../_components/CategoryGuide';
import { CatalogScrollRestoration } from '../../_components/CatalogScrollRestoration';
import { CatalogLink } from '../../_components/CatalogLink';
import { productPath } from '../../_lib/product-url';
import { CatalogSortControl } from '../../_components/CatalogSortControl';
import { CatalogFilters } from '../../_components/CatalogFilters';
import { getFilteredCatalog } from '../../_lib/catalog-filter-data';
import type { CatalogQuery } from '../../_lib/catalog-filters';
import { ProductCardView } from '../../../src/app/components/ProductCardView';
import type { Metadata } from 'next';
import { ArrowLeft, ArrowRight, Package } from 'lucide-react';
import { notFound, redirect } from 'next/navigation';
import { getCategoryLanding, hasAdditionalFilters } from '../../_lib/catalog-seo';
import { localizedMetadata } from '../../_lib/page-seo';
import { type CatalogProduct, type CatalogSort } from '../../_lib/catalog-data';
import type { Language } from '../../_components/HeaderPreview';

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.VITE_SITE_URL || 'https://www.sporto.md').replace(/\/+$/, '');
const languages = new Set<Language>(['ro', 'ru']);

interface CatalogPageProps {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const dynamic = 'force-dynamic';

function parsePage(rawValue: string | string[] | undefined) {
  if (rawValue === undefined) return 1;
  if (Array.isArray(rawValue) || !/^\d+$/.test(rawValue)) return null;
  const page = Number(rawValue);
  return Number.isSafeInteger(page) && page > 0 ? page : null;
}

function parseSort(rawValue: string | string[] | undefined): CatalogSort | null {
  if (rawValue === undefined) return 'recommended';
  if (Array.isArray(rawValue)) return null;
  return rawValue === 'recommended' || rawValue === 'price-asc' || rawValue === 'price-desc' || rawValue === 'name-asc'
    ? rawValue
    : null;
}

function catalogHref(language: Language, page: number, sort: CatalogSort, filters: CatalogQuery = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value == null || key === 'page' || key === 'sort') continue;
    for (const item of Array.isArray(value) ? value : [value]) params.append(key, item);
  }
  if (sort !== 'recommended') params.set('sort', sort);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return `/${language}/catalog${query ? `?${query}` : ''}`;
}

export async function generateMetadata({ params, searchParams }: CatalogPageProps): Promise<Metadata> {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!languages.has(lang as Language)) return {};
  const isRo = lang === 'ro';
  const parsedPage = parsePage(query.page);
  const page = parsedPage && parsedPage > 1 ? parsedPage : 1;
  // Parameter combinations remain usable, but are not separate search landing pages.
  const selection = await getCategoryLanding(query, lang as Language);
  const hasFilters = hasAdditionalFilters(query) || Boolean((query.category || query.subcategory) && !selection.landing) || selection.invalid;
  const sort = parseSort(query.sort) || 'recommended';
  const data = await getFilteredCatalog(query, page, sort, lang as Language);
  const canonical = `${siteUrl}${catalogHref(lang as Language, page, 'recommended', query)}`;
  const pageSuffix = page > 1 ? (isRo ? ` — pagina ${page}` : ` — страница ${page}`) : '';

  return {
    ...localizedMetadata(lang as Language, catalogHref(lang as Language, page, 'recommended', query).replace(`/${lang}`, ''),
      selection.name ? `${selection.name}${isRo ? ' în Moldova' : ' в Молдове'}${pageSuffix}` : (isRo ? `Catalog de echipamente sportive${pageSuffix}` : `Каталог спортивного оборудования${pageSuffix}`),
      selection.description || (isRo ? 'Catalogul SPORTO de echipamente sportive profesionale disponibile în Moldova.' : 'Каталог профессионального спортивного оборудования SPORTO в Молдове.')),
    title: isRo
      ? `${selection.name ? selection.name + ' în Moldova' : 'Catalog de echipamente sportive'}${pageSuffix}`
      : `${selection.name ? selection.name + ' в Молдове' : 'Каталог спортивного оборудования'}${pageSuffix}`,
    description: selection.description || (isRo
      ? 'Catalogul SPORTO de echipamente sportive profesionale disponibile în Moldova.'
      : 'Каталог профессионального спортивного оборудования SPORTO в Молдове.'),
    robots: hasFilters || data.status !== 'ready' || data.totalProducts === 0 ? { index: false, follow: true } : { index: true, follow: true },
    alternates: {
      canonical,
      languages: {
        ro: `${siteUrl}${catalogHref('ro', page, 'recommended', query)}`,
        ru: `${siteUrl}${catalogHref('ru', page, 'recommended', query)}`,
        'x-default': `${siteUrl}${catalogHref('ro', page, 'recommended', query)}`,
      },
    },
  };
}

export default async function CatalogPage({ params, searchParams }: CatalogPageProps) {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!languages.has(lang as Language)) notFound();
  const language = lang as Language;
  const selection = await getCategoryLanding(query, language);
  if (selection.invalid) notFound();
  const filters = query;
  const page = parsePage(query.page);
  const sort = parseSort(query.sort);
  if (page === null || sort === null) redirect(`/${language}/catalog`);
  if ((page === 1 && query.page !== undefined) || (sort === 'recommended' && query.sort !== undefined)) {
    redirect(catalogHref(language, page, sort, filters));
  }

  const data = await getFilteredCatalog(query, page, sort, language);
  if (data.status === 'error' || data.status === 'unavailable') throw new Error('Catalog unavailable');
  if (data.status === 'out-of-range') notFound();

  return (
    <section className="min-h-[70vh] bg-[#f5f6f7] py-10 md:py-14">
      <CatalogScrollRestoration />
      <div className="mx-auto w-full max-w-[1920px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-2">
          <h1 className="text-3xl font-semibold text-gray-950 md:text-4xl">
            {selection.name || (language === 'ro' ? 'Catalog de produse' : 'Каталог товаров')}
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-gray-600">
            {(selection.guide ? (language === 'ro' ? 'Comparați modelele, caracteristicile și prețurile.' : 'Сравните модели, характеристики и цены.') : selection.description) || (language === 'ro'
              ? 'Echipamente sportive pentru săli, cluburi, instituții și antrenamente personale.'
              : 'Спортивное оборудование для залов, клубов, учреждений и личных тренировок.')}
          </p>
          {(selection.landing?.child ? [selection.landing.category] : selection.landing ? selection.landing.category.subcategories : selection.categories).length > 0 && <nav aria-label={language === 'ro' ? 'Categorii de produse' : 'Категории товаров'} className="mt-3 flex flex-wrap gap-2">
            {(selection.landing?.child ? [selection.landing.category] : selection.landing ? selection.landing.category.subcategories : selection.categories).map(item => <CatalogLink key={item.id} href={catalogHref(language, 1, 'recommended', selection.landing && !selection.landing.child ? { category: selection.landing.category.id, subcategory: item.id } : { category: item.id })} className="rounded border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 hover:border-gray-900">{item.name[language]}</CatalogLink>)}
          </nav>}
        </div>

        {data.status === 'ready' && <div className="mb-3 flex items-center justify-between gap-3">
          <p className="min-w-0 text-sm text-gray-600">
            <span className="font-medium text-gray-900">{data.facets.groups
              .filter(group => group.key === (query.subcategory ? 'subcategory' : 'category'))
              .flatMap(group => group.options.filter(option => (Array.isArray(query[group.key]) ? query[group.key] : [query[group.key]])?.includes(option.value)).map(option => option.label))
              .join(', ') || (language === 'ro' ? 'Toate produsele' : 'Все товары')}</span>
            {' · '}{data.totalProducts} {language === 'ro' ? 'produse' : 'товаров'}
          </p>
          <div className="hidden shrink-0 lg:block"><CatalogSortControl query={query} language={language} /></div>
        </div>}
        <div className="grid items-start gap-3 lg:gap-6 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)]">
        {data.status === 'ready' && <CatalogFilters key={JSON.stringify(query)} facets={data.facets} query={query} language={language} />}
        <div className="min-w-0">
        {data.status === 'ready' && data.products.length > 0 && (
          <>

            <div className="grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-4">
              {data.products.map(product => (
                <ProductCardView linkComponent={CatalogLink} key={product.id}
                  imageSizes="(max-width: 639px) calc(50vw - 46px), (max-width: 1023px) calc(50vw - 58px), (max-width: 1279px) calc(50vw - 218px), (max-width: 1535px) calc(33.333vw - 166px), (max-width: 1919px) calc(25vw - 135px), 345px"
                  product={product} language={language} href={productPath(product, language)} />
              ))}
            </div>

            {data.totalPages > 1 && (
              <nav aria-label={language === 'ro' ? 'Paginarea catalogului' : 'Пагинация каталога'} className="mt-10 flex items-center justify-between gap-4 border-t border-gray-200 pt-6">
                {data.page > 1 ? (
                  <CatalogLink href={catalogHref(language, data.page - 1, sort, filters)} className="inline-flex min-h-11 items-center gap-2 rounded-[5px] border border-gray-300 bg-white px-5 text-sm font-semibold text-gray-800 transition-colors hover:border-gray-900">
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    {language === 'ro' ? 'Înapoi' : 'Назад'}
                  </CatalogLink>
                ) : <span />}

                <div className="hidden items-center gap-2 sm:flex">
                  {Array.from({ length: data.totalPages }, (_, index) => index + 1)
                    .filter(item => item === 1 || item === data.totalPages || Math.abs(item - data.page) <= 1)
                    .map((item, index, visiblePages) => (
                      <span key={item} className="flex items-center gap-2">
                        {index > 0 && item - visiblePages[index - 1] > 1 && <span className="px-1 text-gray-400">…</span>}
                        <CatalogLink
                          href={catalogHref(language, item, sort, filters)}
                          aria-current={item === data.page ? 'page' : undefined}
                          className={`flex h-11 min-w-11 items-center justify-center rounded-[5px] border px-3 text-sm font-semibold transition-colors ${item === data.page ? 'border-black bg-black text-white' : 'border-gray-300 bg-white text-gray-700 hover:border-gray-900'}`}
                        >
                          {item}
                        </CatalogLink>
                      </span>
                    ))}
                </div>

                {data.page < data.totalPages ? (
                  <CatalogLink href={catalogHref(language, data.page + 1, sort, filters)} className="inline-flex min-h-11 items-center gap-2 rounded-[5px] bg-black px-5 text-sm font-semibold text-white transition-colors hover:bg-gray-800">
                    {language === 'ro' ? 'Înainte' : 'Далее'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </CatalogLink>
                ) : <span />}
              </nav>
            )}
          </>
        )}

        {data.status === 'ready' && data.products.length === 0 && (
          <div className="rounded-[5px] border border-gray-200 bg-white px-6 py-16 text-center">
            <Package className="mx-auto mb-4 h-8 w-8 text-gray-300" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-gray-900">
              {language === 'ro' ? 'Nu există produse pentru filtrele selectate' : 'По выбранным фильтрам товаров нет'}
            </h2>
          </div>
        )}


        {page === 1 && !hasAdditionalFilters(query) && data.status === 'ready' && data.products.length > 0 && selection.guide && selection.landing && <CategoryGuide guide={selection.guide} category={selection.landing.category} language={language} subcategory={selection.landing.child?.id} />}
        </div>
        </div>
      </div>
    </section>
  );
}
