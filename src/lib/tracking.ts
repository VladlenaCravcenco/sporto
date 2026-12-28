export const pixelId = '1475687881315817';
export const consentCookie = 'sporto_consent_v2';
export type Consent = 'none' | 'analytics' | 'ads' | 'both';
export function permissions(value?: string) {
  return { analytics: value === 'both' || value === 'analytics', ads: value === 'both' || value === 'ads' };
}
export const metaNames = {
  page_view: 'PageView', view_item: 'ViewContent', search: 'Search',
  add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout',
  generate_lead: 'Lead', purchase: 'Purchase',
} as const;
export type EventName = keyof typeof metaNames;
export type Item = { item_id: string; item_name?: string; price: number; quantity: number };
export type Payload = { items?: Item[]; value?: number; currency?: 'MDL'; transaction_id?: string; search_term?: string };
export function commerce(items: Item[]): Payload {
  return { items, currency: 'MDL', value: Math.round(items.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) / 100 };
}
export function metaData(data: Payload) {
  return {
    ...(data.search_term && { search_string: data.search_term }),
    ...(data.transaction_id && { order_id: data.transaction_id }),
    ...(data.items && {
      content_type: 'product', content_ids: data.items.map(i => i.item_id),
      contents: data.items.map(i => ({ id: i.item_id, quantity: i.quantity, item_price: i.price })),
      value: data.value, currency: 'MDL',
    }),
  };
}
export function safeSearch(term: string) {
  return /@|(?:\d[\s().+-]*){8}|https?:/i.test(term) ? '' : term.trim().slice(0, 100);
}
