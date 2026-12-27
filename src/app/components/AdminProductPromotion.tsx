import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { PRODUCT_PROMOTION_KEY, PRODUCT_PROMOTION_LIMIT, parsePromotionIds } from '../../lib/product-promotion';

interface Product { id: string; name_ro: string; name_ru: string | null; sku: string | null }
export function AdminProductPromotion({ products, language }: { products: Product[]; language: 'ro' | 'ru' }) {
  const ru = language === 'ru';
  const [ids, setIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const name = (p: Product) => (ru ? p.name_ru || p.name_ro : p.name_ro);
  useEffect(() => {
    let cancelled = false;
    supabase.from('site_settings').select('value').eq('key', PRODUCT_PROMOTION_KEY).maybeSingle().then(({ data, error }) => {
      if (cancelled) return;
      if (error) { setMessage(ru ? 'Не удалось загрузить подборку. Обновите страницу.' : 'Colecția nu a putut fi încărcată. Reîncărcați pagina.'); return; }
      setIds(parsePromotionIds(data?.value)); setLoaded(true);
    });
    return () => { cancelled = true; };
  }, [ru]);
  const query = search.toLocaleLowerCase().trim();
  const matches = query ? products.filter(p => !ids.includes(p.id) && [p.name_ro, p.name_ru, p.sku].some(value => value?.toLocaleLowerCase().includes(query))).slice(0, 12) : [];
  async function save() {
    setSaving(true); setMessage('');
    const { error } = await supabase.from('site_settings').upsert({ key: PRODUCT_PROMOTION_KEY, value: JSON.stringify(ids) }, { onConflict: 'key' });
    setSaving(false);
    setMessage(error ? (ru ? 'Не удалось сохранить подборку.' : 'Colecția nu a putut fi salvată.') : (ru ? 'Сохранено. Подборка обновится на сайте в течение 30 секунд.' : 'Salvat. Colecția se va actualiza pe site în cel mult 30 de secunde.'));
  }
  function move(index: number, offset: number) {
    setIds(current => { const next = [...current]; [next[index], next[index + offset]] = [next[index + offset], next[index]]; return next; });
  }
  return <section className="admin-card p-4 mb-6">
    <h2 className="text-lg mb-2">{ru ? 'Подборка под похожими товарами' : 'Colecție sub produsele similare'}</h2>
    <p className="text-sm admin-muted mb-4">{ru ? 'Общая для всех карточек. Выберите до 20 товаров и задайте порядок. Пустой список скрывает блок. Текущий товар и неактивные позиции не показываются.' : 'Comună tuturor paginilor de produs. Alegeți până la 20 de produse și ordinea lor. Lista goală ascunde blocul. Produsul curent și produsele inactive sunt excluse.'}</p>
    <fieldset disabled={!loaded || saving} className="space-y-3">
      <label className="block text-sm">{ru ? 'Добавить товар по названию или артикулу' : 'Adăugați un produs după nume sau cod'}
        <input value={search} onChange={e => setSearch(e.target.value)} className="block w-full border admin-border admin-surface p-2 mt-1" />
      </label>
      {query && <div className="space-y-1">{matches.map(p => <button key={p.id} type="button" disabled={ids.length >= PRODUCT_PROMOTION_LIMIT} onClick={() => { setIds(current => [...current, p.id]); setSearch(''); setMessage(''); }} className="block text-left w-full border admin-border p-2 text-sm disabled:opacity-50">+ {name(p)} · {p.sku}</button>)}{!matches.length && <p className="text-sm admin-muted">{ru ? 'Товары не найдены' : 'Nu s-au găsit produse'}</p>}</div>}
      <ol className="space-y-2">{ids.map((id, index) => {
        const p = products.find(product => product.id === id);
        return <li key={id} className="flex items-center gap-2 border admin-border p-2 text-sm">
          <span className="flex-1">{index + 1}. {p ? name(p) : (ru ? 'Недоступный товар' : 'Produs indisponibil')} {p?.sku && `· ${p.sku}`}</span>
          <button type="button" aria-label={ru ? 'Выше' : 'Mai sus'} disabled={index === 0} onClick={() => move(index, -1)} className="p-2 disabled:opacity-30">↑</button>
          <button type="button" aria-label={ru ? 'Ниже' : 'Mai jos'} disabled={index === ids.length - 1} onClick={() => move(index, 1)} className="p-2 disabled:opacity-30">↓</button>
          <button type="button" onClick={() => setIds(current => current.filter(value => value !== id))} className="p-2">{ru ? 'Убрать' : 'Elimină'}</button>
        </li>;
      })}</ol>
      <button type="button" onClick={save} className="admin-solid admin-on-solid px-4 py-2 disabled:opacity-50">{saving ? (ru ? 'Сохранение…' : 'Se salvează…') : (ru ? 'Сохранить подборку' : 'Salvează colecția')} ({ids.length}/{PRODUCT_PROMOTION_LIMIT})</button>
    </fieldset>
    {message && <p role="status" className="mt-3 text-sm">{message}</p>}
  </section>;
}
