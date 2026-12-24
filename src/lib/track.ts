/**
 * Ad tracking for solarinmaine.org. Suggested file for src/lib/track.ts.
 * Only a step name ever leaves the browser. Never pass a name, email, phone, address, zip, bill, price or answer in here.
 * Nothing loads unless this is the live site, the Google tag ID is set, and the browser isn't asking sites not to share its data.
 */
export const STEPS = [
  'calculator_started', 'bill_entered', 'address_confirmed', 'contact_started',
  'email_given', 'phone_given', 'results_viewed',
  'price_changes_opened', 'materials_chosen', 'visit_requested', 'estimate_requested',
] as const;
export type Step = (typeof STEPS)[number];

// Next.js only fills these in when each one is written out in full
const TAG_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || '';
const LABELS: Partial<Record<Step, string>> = {
  email_given: process.env.NEXT_PUBLIC_ADS_LABEL_LEAD || '',
  phone_given: process.env.NEXT_PUBLIC_ADS_LABEL_PHONE || '',
  visit_requested: process.env.NEXT_PUBLIC_ADS_LABEL_VISIT || '',
};
const LIVE = process.env.SITE_ENV === 'production';
const HOSTS = ['solarinmaine.org', 'www.solarinmaine.org'];

type Win = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
let started = false;
const sent = new Set<string>();

function allowed(): boolean {
  if (typeof window === 'undefined' || !LIVE || !/^AW-\d+$/.test(TAG_ID)) return false;
  if (!HOSTS.includes(window.location.hostname)) return false;
  return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl !== true;
}

/** Call once when the site opens, on the page the ad lands on, while the ad click is still in the address. */
export function startTracking(): void {
  if (started || !allowed()) return;
  started = true;
  const w = window as Win;
  w.dataLayer = w.dataLayer || [];
  // Google's tag only reads the real `arguments` object, so this can't be an arrow function or use ...args
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  w.gtag('js', new Date());
  w.gtag('config', TAG_ID, { allow_enhanced_conversions: false });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${TAG_ID}`;
  document.head.appendChild(script);
}

/** Call when a step happens. Each step counts once per visit. */
export function trackStep(step: Step): void {
  if (!STEPS.includes(step) || !allowed()) return;
  startTracking();
  if (sent.has(step)) return;
  sent.add(step);
  // The calculator is one page, so each step reports its own made-up address. Google Ads builds audiences from these.
  (window as Win).gtag!('event', 'page_view', {
    send_to: TAG_ID,
    page_location: `https://solarinmaine.org/calculator/step/${step}`,
    page_title: step,
  });
}

/** Call only after the server says the lead was saved. leadId is random, and stops the same lead counting twice. */
export function trackConversion(step: Step, leadId: string): void {
  const label = LABELS[step];
  if (!label || !allowed()) return;
  startTracking();
  if (sent.has(`c:${step}`)) return;
  sent.add(`c:${step}`);
  (window as Win).gtag!('event', 'conversion', { send_to: `${TAG_ID}/${label}`, transaction_id: `${leadId}:${step}` });
}
