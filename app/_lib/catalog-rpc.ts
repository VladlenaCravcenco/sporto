import { stockFirstCatalog } from './stock-first-catalog';
import { ATTRIBUTE_SCOPE_PREFIX, parseAttributeScopes, attributeApplies } from '../../src/lib/attribute-scope';
import { searchCatalog } from './search-catalog';
import { createClient } from '@supabase/supabase-js';
import { getSupabasePublicConfig } from './supabase-env';
import { getCatalogNavigation, type CatalogProduct, type CatalogSort, type CatalogLanguage } from './catalog-data';
import { prepareSearchQuery } from './search-query';
import { publicSnapshot } from './public-cache';
import { valuesOf, type AttributeDefinition, type CatalogQuery, type CatalogFacets, type FilterGroup } from './catalog-filters';

type FacetCount = { key: string; value: string; count: number };
interface CatalogResponse {
  products: CatalogProduct[]; totalProducts: number; page: number;
  facets: FacetCount[]; minPrice: number; maxPrice: number;
}
function database() {
  const config = getSupabasePublicConfig();
  if (!config) throw new Error('Missing public Supabase configuration');
  return createClient(config.url, config.key, { auth: { persistSession: false, autoRefreshToken: false } });
}
const definitions = publicSnapshot(async () => {
  const result: AttributeDefinition[] = [];
  const db = database();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('product_attributes')
      .select('id,name_ro,name_ru,value_type,unit,unit_ro,unit_ru,category_ids')
      .eq('active', true).eq('filter_enabled', true).neq('value_type', 'text')
      .order('sort_order').order('id').range(from, from + 999);
    if (error) throw error;
    result.push(...data);
    if (data.length < 1000) return result;
  }
});

const attributeScopes = publicSnapshot(async () => {
  const { data, error } = await database().from('site_settings').select('key,value').like('key', ATTRIBUTE_SCOPE_PREFIX + '%');
  if (error) throw error;
  return parseAttributeScopes(data || []);
});

export async function getRpcCatalog(query: CatalogQuery, page: number, sort: CatalogSort, language: CatalogLanguage) {
  const filters: Record<string, unknown> = Object.fromEntries(Object.entries(query).filter(([key, value]) =>
    value !== undefined && (['category','subcategory','brand','stock','sale','warranty','minPrice','maxPrice'].includes(key) || key.startsWith('attr.'))));
  for (const key of ['minPrice','maxPrice']) {
    const value = valuesOf(query,key)[0];
    if (!value || !Number.isFinite(Number(value))) delete filters[key];
  }
  const search = (valuesOf(query, 'search')[0] || '').trim();
  if (search) filters.searchSpec = prepareSearchQuery(search);
  const [categories, allDefinitions, scopes] = await Promise.all([getCatalogNavigation(), definitions(), attributeScopes()]);
  const selectedSubs = valuesOf(query, 'subcategory');
  const selectedCats = valuesOf(query, 'category');
  const applicableDefinitions = allDefinitions.filter(def => categories.some(category =>
    (!selectedCats.length || selectedCats.includes(category.id)) && category.subcategories.some(sub =>
      selectedSubs.includes(sub.id) && attributeApplies(def.id, def.category_ids || [], scopes, category.id, sub.id))));
  const applicableKeys = new Set(applicableDefinitions.map(def => 'attr.' + def.id));
  const cleanQuery = { ...query };
  for (const key of Object.keys(cleanQuery)) {
    if (key.startsWith('attr.') && !applicableKeys.has(key)) { delete cleanQuery[key]; delete filters[key]; }
  }
  let data: CatalogResponse;
  if (search) {
    data = await searchCatalog(database(), cleanQuery, page, sort, language, applicableDefinitions);
  } else {
    const request = async (requestFilters: Record<string, unknown>, requestPage: number) => {
      const response = await database().rpc('sporto_catalog_v1', { filters: requestFilters, page_number: requestPage, sort_order: sort, locale: language });
      if (response.error) throw response.error;
      return response.data as CatalogResponse;
    };
    data = await request(filters, page);
    if (sort === 'recommended' && valuesOf(query, 'stock').length !== 1) {
      data = await stockFirstCatalog<CatalogProduct, CatalogResponse>(data, page,
        (stock, groupPage) => request({ ...filters, stock }, groupPage));
    }
  }
  if (!data || !Array.isArray(data.products) || !Array.isArray(data.facets) || !Number.isFinite(data.totalProducts))
    throw new Error('Invalid catalog RPC response');
  const totalPages = Math.ceil(data.totalProducts / 24);
  if (page > Math.max(totalPages, 1)) return { status: 'out-of-range' as const };
  const counts = new Map<string, Map<string, number>>();
  for (const row of data.facets) {
    if (!counts.has(row.key)) counts.set(row.key, new Map());
    counts.get(row.key)!.set(row.value, Number(row.count));
  }
  const groups: FilterGroup[] = [];
  const group = (key: string, label: string, options: { value: string; label: string }[]) =>
    groups.push({ key, label, options: options.map(option => ({ ...option, count: counts.get(key)?.get(option.value) || 0 })) });
  const ro = language === 'ro';
  const cats = valuesOf(query, 'category');
  group('stock', ro ? 'Disponibilitate' : 'Наличие', [
    { value: 'inStock', label: ro ? 'În stoc' : 'В наличии' },
    { value: 'onOrder', label: ro ? 'La comandă' : 'Под заказ' },
  ]);
  group('category', ro ? 'Categorii' : 'Категории', categories.map(c => ({ value: c.id, label: c.name[language] })));
  if (cats.length) group('subcategory', ro ? 'Subcategorii' : 'Подкатегории',
    categories.filter(c => cats.includes(c.id)).flatMap(c => c.subcategories.map(s => ({ value: s.id, label: s.name[language] }))));
  group('sale', ro ? 'Promoții' : 'Акции', [{ value: 'true', label: ro ? 'Doar produse la reducere' : 'Только со скидкой' }]);
  group('brand', ro ? 'Brand' : 'Бренд', [...(counts.get('brand')?.keys() || [])].sort().map(value => ({value,label:value})));
  group('warranty', ro ? 'Garanție' : 'Гарантия', [{ value: 'true', label: ro ? 'Cu garanție' : 'С гарантией' }]);
  for (const def of applicableDefinitions) {
    if (cats.length && def.category_ids?.length && !def.category_ids.some(id => cats.includes(id))) continue;
    const key = 'attr.' + def.id;
    const options = [...(counts.get(key)?.keys() || [])].sort((a,b) =>
      def.value_type === 'number' ? Number(a.slice(4))-Number(b.slice(4)) : a.localeCompare(b));
    if (!options.length) continue;
    const unit = (ro ? def.unit_ro : def.unit_ru) || def.unit || '';
    group(key, (ro ? def.name_ro : def.name_ru) || def.name_ro, options.map(value => ({
      value, label: def.value_type === 'boolean'
        ? (value === 'true' ? (ro ? 'Da' : 'Да') : (ro ? 'Nu' : 'Нет'))
        : (def.value_type === 'number' ? value.slice(4) : value) + (unit ? ' ' + unit : ''),
    })));
  }
  const facets: CatalogFacets = { minPrice: data.minPrice, maxPrice: data.maxPrice, groups };
  return { status: 'ready' as const, products: data.products, totalProducts: data.totalProducts, totalPages, page, facets };
}
