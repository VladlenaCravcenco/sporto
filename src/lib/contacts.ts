/**
 * ─── Контакты SPORTOSFERA S.R.L. ──────────────────────────────────────────────
 * Единый источник правды — обновляй только здесь.
 */

export const CONTACTS = {
  phone:     '+37361262777',
  phoneDisplay: '+373 61 262 777',

  viber:     'viber://chat?number=%2B37361262777',
  telegram:  'https://t.me/+37361262777',
  whatsapp:  'https://wa.me/37361262777',

  email:     'sales.sportomd@gmail.com',

  address_ro: 'str. Uzinelor 104, Chișinău (reper: Volta2)',
  address_ru: 'ул. Uzinelor 104, Кишинёв (ориентир: Volta2)',

  hours_ro: 'Luni–Vineri 09:00–18:00',
  hours_ru: 'Пн–Пт 09:00–18:00',

  legal_name: 'SPORTOSFERA S.R.L.',
  legal_idno: '1023600030436',

  /** Google Maps — открывает маршрут до склада */
  mapsDirectionsUrl:
    'https://www.google.com/maps/dir/?api=1&destination=str.+Uzinelor+104,+Chisinau,+Moldova',

  /** Embed для iframe (без API-ключа) */
  mapsEmbedUrl:
    'https://maps.google.com/maps?q=Uzinelor+104+Chisinau+Moldova&output=embed&hl=ru',
};

/** Map links always follow the address entered in the admin panel. */
export function getContactLocation(address: string | null | undefined, language: 'ro' | 'ru') {
  const value = address?.trim() || '';
  if (!value) return null;
  const query = encodeURIComponent(value);
  return {
    address: value,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${query}`,
    embedUrl: `https://maps.google.com/maps?q=${query}&output=embed&hl=${language}`,
  };
}
