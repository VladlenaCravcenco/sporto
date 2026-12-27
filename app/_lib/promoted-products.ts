import { createClient } from '@supabase/supabase-js';
import { getSupabasePublicConfig } from './supabase-env';
import { publicSnapshot } from './public-cache';
import { PRODUCT_PROMOTION_KEY, parsePromotionIds } from '../../src/lib/product-promotion';
import type { FeaturedProduct } from './home-data';

const loadPromotedProducts = publicSnapshot(async (): Promise<FeaturedProduct[]> => {
  const config = getSupabasePublicConfig();
  if (!config) return [];
  const db = createClient(config.url, config.key, { auth: { persistSession: false, autoRefreshToken: false } });
  const setting = await db.from('site_settings').select('value').eq('key', PRODUCT_PROMOTION_KEY).maybeSingle();
  if (setting.error) throw setting.error;
  const ids = parsePromotionIds(setting.data?.value);
  if (!ids.length) return [];
  const products = await db.from('products').select('id,name_ro,name_ru,sku,brand,price,sale_price,image_url,qty').eq('active', true).in('id', ids);
  if (products.error) throw products.error;
  const byId = new Map((products.data || []).map(product => [product.id, product]));
  return ids.flatMap(id => byId.has(id) ? [byId.get(id)! as FeaturedProduct] : []);
});

export async function getPromotedProducts(currentProductId: string) {
  try { return (await loadPromotedProducts()).filter(product => product.id !== currentProductId); }
  catch (error) { console.error('[promoted products] Could not load collection', error); return []; }
}
