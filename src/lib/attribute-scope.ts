export const ATTRIBUTE_SCOPE_PREFIX = 'attribute_subcategories.';
export type AttributeScopes = Record<string, string[]>;
export function parseAttributeScopes(rows: { key: string; value: string }[]): AttributeScopes {
  const scopes: AttributeScopes = {};
  for (const row of rows) {
    if (!row.key.startsWith(ATTRIBUTE_SCOPE_PREFIX)) continue;
    try {
      const value: unknown = JSON.parse(row.value);
      scopes[row.key.slice(ATTRIBUTE_SCOPE_PREFIX.length)] = Array.isArray(value) && value.every(item => typeof item === 'string') ? value : [];
    } catch { /* Invalid configuration does not broaden an existing scope. */
      scopes[row.key.slice(ATTRIBUTE_SCOPE_PREFIX.length)] = [];
    }
  }
  return scopes;
}
export function attributeApplies(id: string, categoryIds: string[], scopes: AttributeScopes, category: string, subcategory: string) {
  if (!subcategory) return false;
  return scopes[id] !== undefined
    ? scopes[id].includes(`${category}/${subcategory}`)
    : !categoryIds.length || categoryIds.includes(category);
}
