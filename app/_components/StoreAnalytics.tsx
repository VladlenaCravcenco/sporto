'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { checkReceipts, pageEvents } from '@/src/lib/analytics';

export function StoreAnalytics() {
  const path = usePathname();
  const query = useSearchParams().toString();
  useEffect(() => {
    pageEvents();
    void checkReceipts();
    const timer = setInterval(() => void checkReceipts(), 60000);
    window.addEventListener('sporto:cookie-consent', pageEvents);
    return () => {
      clearInterval(timer);
      window.removeEventListener('sporto:cookie-consent', pageEvents);
    };
  }, [path, query]);
  return null;
}
