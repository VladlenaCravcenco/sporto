interface CatalogResult<T> {
  products: T[];
  totalProducts: number;
  facets: { key: string; value: string; count: number }[];
}

/** Paginate the two stock groups globally, never sort only the current page. */
export async function stockFirstCatalog<T, R extends CatalogResult<T>>(
  initial: R,
  page: number,
  fetchGroup: (stock: 'inStock' | 'onOrder', page: number) => Promise<R>,
): Promise<R> {
  const inStock = Number(initial.facets.find(f => f.key === 'stock' && f.value === 'inStock')?.count || 0);
  if (inStock === 0 || inStock === initial.totalProducts || (page - 1) * 24 >= initial.totalProducts) return initial;
  const start = (page - 1) * 24;
  const end = Math.min(start + 24, initial.totalProducts);
  const groups = [
    { stock: 'inStock' as const, start, end: Math.min(end, inStock) },
    { stock: 'onOrder' as const, start: Math.max(0, start - inStock), end: end - inStock },
  ];
  const chunks = await Promise.all(groups.map(async group => {
    if (group.end <= group.start) return [] as T[];
    const first = Math.floor(group.start / 24) + 1;
    const last = Math.floor((group.end - 1) / 24) + 1;
    const pages = await Promise.all(Array.from({ length: last - first + 1 }, (_, i) => fetchGroup(group.stock, first + i)));
    return pages.flatMap(result => result.products).slice(group.start % 24, group.start % 24 + group.end - group.start);
  }));
  return { ...initial, products: chunks.flat() };
}
