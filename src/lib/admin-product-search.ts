function literalPattern(value: string) {
  const normalized = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ё/g, 'е');
  const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return escaped.replace(/[aistе]/g, letter => ({ a: '[aăâ]', i: '[iî]', s: '[sșş]', t: '[tțţ]', е: '[её]' })[letter]!);
}

/** Shared literal matching for storefront and admin product queries. */
export function applyProductSearchTokens<T extends { or(filter: string): T }>(query: T, tokens: string[]): T {
  for (const token of tokens) {
    const pattern = JSON.stringify(literalPattern(token));
    query = query.or(['name_ro', 'name_ru', 'sku', 'brand'].map(field => `${field}.imatch.${pattern}`).join(','));
  }
  return query;
}

export function applyAdminProductSearch<T extends { or(filter: string): T }>(query: T, input: string): T {
  return applyProductSearchTokens(query, [...new Set(input.trim().split(/\s+/).filter(Boolean))]);
}
