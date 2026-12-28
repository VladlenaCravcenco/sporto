'use client';

import { useEffect, useRef, useState } from 'react';
import { checkReceipts } from '@/src/lib/analytics';
import { X } from 'lucide-react';
import type { Language } from './HeaderPreview';

import { consentCookie as cookieName, permissions, type Consent } from '@/src/lib/tracking';
const cookieLifetime = 60 * 60 * 24 * 180;

const copy = {
  ro: {
    text: 'Folosim cookie-uri esențiale pentru funcționarea site-ului și pentru păstrarea preferințelor. Cu acordul dvs., folosim Google Analytics pentru statistici și Meta Pixel, Conversions API și Google Ads pentru publicitate. Puteți modifica alegerea în subsol.',
    accept: 'Accept',
    decline: 'Refuz',
    policy: 'Politica de confidențialitate',
    close: 'Închide fără a accepta',
  },
  ru: {
    text: 'Мы используем необходимые cookies для работы сайта и сохранения настроек. С вашего согласия используем Google Analytics для статистики, Meta Pixel, Conversions API и Google Ads для рекламы. Изменить выбор можно внизу страницы.',
    accept: 'Принять',
    decline: 'Отказаться',
    policy: 'Политика конфиденциальности',
    close: 'Закрыть без принятия',
  },
} as const;

function readConsent(): Consent | null {
  const value = document.cookie
    .split('; ')
    .find(item => item.startsWith(`${cookieName}=`))
    ?.split('=')[1];
  return value === 'both' || value === 'none' || value === 'analytics' || value === 'ads' ? value : null;
}

function saveConsent(value: Consent) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${cookieName}=${value}; Path=/; Max-Age=${cookieLifetime}; SameSite=Lax${secure}`;
}

export function CookieConsent({ language, initialConsent }: { language: Language; initialConsent: Consent | null }) {
  const [consent, setConsent] = useState<Consent | null>(initialConsent);
  const [custom, setCustom] = useState(false);
  const [options, setOptions] = useState(permissions(initialConsent || undefined));
  const text = copy[language];
  const notice = useRef<HTMLElement>(null);

  useEffect(() => {
    if (consent !== null || !notice.current) return;
    const element = notice.current;
    const positionContacts = () => document.documentElement.style.setProperty('--sporto-contact-bottom', `${element.getBoundingClientRect().height + 16}px`);
    positionContacts();
    const observer = new ResizeObserver(positionContacts);
    observer.observe(element);
    return () => { observer.disconnect(); document.documentElement.style.removeProperty('--sporto-contact-bottom'); };
  }, [consent, language]);

  useEffect(() => {
    setConsent(readConsent());

    function reopenSettings() {
      setOptions(permissions(readConsent() || undefined));
      setCustom(true);
      setConsent(null);
    }

    window.addEventListener('sporto:open-cookie-settings', reopenSettings);
    return () => window.removeEventListener('sporto:open-cookie-settings', reopenSettings);
  }, []);

  function choose(value: Consent) {
    const previous = readConsent();
    saveConsent(value);
    setCustom(false);
    if (previous && previous !== 'none' && value !== previous) {
      const next = permissions(value);
      if (!next.ads) window.fbq?.('consent', 'revoke');
      for (const cookie of document.cookie.split('; ')) {
        const name = cookie.split('=')[0];
        if ((!next.analytics && /^_ga($|_)|^_gid$/.test(name)) || (!next.ads && /^(_fb[cp]$|_gcl_)/.test(name))) {
          for (const domain of ['', '; Domain=' + location.hostname, '; Domain=sporto.md']) {
            document.cookie = name + '=; Max-Age=0; Path=/' + domain;
          }
        }
      }
      void checkReceipts(true).finally(() => window.location.reload());
      return;
    }
    setConsent(value);
    window.dispatchEvent(new CustomEvent('sporto:cookie-consent', { detail: value }));
  }

  return (
    <>
      {consent === null && (
        <section
          ref={notice}
          role="dialog"
          aria-live="polite"
          aria-label={language === 'ro' ? 'Preferințe cookie' : 'Настройки cookies'}
          className="fixed bottom-0 left-0 right-0 z-[140] bg-[#f5f6f7] border-t border-gray-200 shadow-[0_-4px_24px_rgba(0,0,0,0.08)]"
        >
          <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <p className="text-xs text-gray-600 leading-relaxed flex-1">
              {text.text}{' '}
              <a href={`/${language}/privacy-policy`} className="underline underline-offset-2 text-gray-600 hover:text-black transition-colors">
                {text.policy}
              </a>
            </p>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {custom ? <>
                <label><input type="checkbox" checked={options.analytics} onChange={e => setOptions({ ...options, analytics: e.target.checked })} /> {language === 'ru' ? 'Аналитика' : 'Analiză'}</label>
                <label><input type="checkbox" checked={options.ads} onChange={e => setOptions({ ...options, ads: e.target.checked })} /> {language === 'ru' ? 'Реклама' : 'Publicitate'}</label>
                <button type="button" className="underline p-2" onClick={() => choose(options.analytics ? options.ads ? 'both' : 'analytics' : options.ads ? 'ads' : 'none')}>{language === 'ru' ? 'Сохранить' : 'Salvează'}</button>
              </> : <button type="button" className="underline p-2" onClick={() => setCustom(true)}>{language === 'ru' ? 'Настроить' : 'Setări'}</button>}
              <button type="button" onClick={() => choose('none')} className="text-xs font-medium text-gray-600 hover:text-gray-900 px-4 py-2.5 border border-gray-200 hover:border-gray-400 transition-colors">
                {text.decline}
              </button>
              <button type="button" onClick={() => choose('both')} className="text-xs font-semibold text-white bg-black hover:bg-gray-800 px-5 py-2.5 transition-colors">
                {text.accept}
              </button>
              <button type="button" onClick={() => choose('none')} className="text-gray-600 hover:text-black transition-colors ml-1 w-10 h-10 flex items-center justify-center" aria-label={text.close} title={text.close}>
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

declare global {
  interface WindowEventMap {
    'sporto:open-cookie-settings': Event;
    'sporto:cookie-consent': CustomEvent<Consent>;
  }
}
