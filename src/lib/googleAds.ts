declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GOOGLE_ADS_ID = 'AW-18093673978';
const GOOGLE_ADS_LEAD_LABEL = '-cGiCIvh2JwcEPqb3rND';

export function trackGoogleAdsAddToCart() {
  if (typeof window === 'undefined') return;
  window.gtag?.('event', 'conversion', {
    send_to: 'AW-18096324282/4SSTCNKsheccELr9_7RD',
  });
}

export function trackGoogleAdsLead() {
  window.gtag?.('event', 'conversion', {
    send_to: `${GOOGLE_ADS_ID}/${GOOGLE_ADS_LEAD_LABEL}`,
  });
}
