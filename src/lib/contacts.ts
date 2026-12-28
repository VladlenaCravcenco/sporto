/**
 * ─── Контакты SPORTOSFERA S.R.L. ──────────────────────────────────────────────
 * Единый источник правды — обновляй только здесь.
 */

const defaultAddress = 'str. Albișoara 17, etajul 2, Clădirea Acrilat';

export function contactMapLinks(address?: string) {
  // Floor and building directions are for visitors, not the geocoder.
  const street = (address?.trim() || defaultAddress).split(/,\s*(?:etaj|clădire|reper)/i)[0];
  const destination = encodeURIComponent(/chi[șşs]in[ăa]u/i.test(street) ? street : street + ', Chișinău, Moldova');
  return {
    mapsDirectionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=' + destination,
    mapsEmbedUrl: 'https://maps.google.com/maps?q=' + destination + '&output=embed',
  };
}

export const CONTACTS = {
  phone:     '+37361262777',
  phoneDisplay: '+373 61 262 777',

  viber:     'viber://chat?number=%2B37361262777',
  telegram:  'https://t.me/+37361262777',
  whatsapp:  'https://wa.me/37361262777',

  email:     'sales.sportomd@gmail.com',

  address_ro: defaultAddress,
  address_ru: 'ул. Албишоара 17, 2-й этаж, здание Acrilat',

  hours_ro: 'Luni–Vineri 09:00–18:00',
  hours_ru: 'Пн–Пт 09:00–18:00',

  legal_name: 'SPORTOSFERA S.R.L.',
  legal_idno: '1023600030436',

  ...contactMapLinks(),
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
