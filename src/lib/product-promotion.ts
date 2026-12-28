export const PRODUCT_PROMOTION_KEY = 'product_promotion_ids';
export const PRODUCT_PROMOTION_LIMIT = 20;
export function parsePromotionIds(value: string | null | undefined): string[] {
  try {
    const parsed: unknown = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? [...new Set(parsed.filter((id): id is string => typeof id === 'string' && id.length > 0))].slice(0, PRODUCT_PROMOTION_LIMIT) : [];
  } catch { return []; }
}
