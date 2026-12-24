/**
 * Ad tracking for solarinmaine.org. Goes in src/lib/track.ts, together with public/ad-tag.html.
 * Google's tag runs only inside that hidden page, because it looks for emails on any page it runs on.
 * Only a step name ever leaves the calculator. Never pass a name, email, phone, address, zip, bill, price or answer in here.
 * Nothing loads unless this is the live site, the Google tag ID is set, and the browser isn't asking sites not to share its data.
 */
export const STEPS = [
  'site_opened', 'calculator_started', 'bill_entered', 'address_confirmed', 'contact_started',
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
const CLICK_PARAMS = ['gclid', 'gbraid', 'wbraid', 'gad_source', 'gad_campaignid'];

let frame: HTMLIFrameElement | null = null;
let ready = false;
const waiting: object[] = [];
const sent = new Set<string>();

function allowed(): boolean {
  if (typeof window === 'undefined' || !LIVE || !/^AW-\d+$/.test(TAG_ID)) return false;
  if (!HOSTS.includes(window.location.hostname)) return false;
  return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl !== true;
}

function send(message: object): void {
  if (ready) frame?.contentWindow?.postMessage({ sim: true, ...message }, window.location.origin);
  else waiting.push(message);
}

/** Call once when the site opens, on the page the ad lands on, while the ad click is still in the address. */
export function startTracking(): void {
  if (frame || !allowed()) return;

  window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin || event.source !== frame?.contentWindow) return;
    if (event.data?.sim !== true || event.data.type !== 'ready' || ready) return;
    ready = true;
    waiting.splice(0).forEach(send);
  });

  // Only the ad click ids go along, never the rest of the address
  const here = new URLSearchParams(window.location.search);
  const click = new URLSearchParams();
  CLICK_PARAMS.forEach((name) => {
    const value = here.get(name);
    if (value) click.set(name, value);
  });
  const query = click.toString();

  frame = document.createElement('iframe');
  frame.src = `/ad-tag.html${query ? `?${query}` : ''}`;
  frame.setAttribute('referrerpolicy', 'no-referrer');
  frame.title = 'Ad tag';
  frame.tabIndex = -1;
  frame.setAttribute('aria-hidden', 'true');
  frame.style.display = 'none';

  send({ type: 'start', tagId: TAG_ID });
  document.body.appendChild(frame);
  trackStep('site_opened');
}

/** Call when a step happens. Each step counts once per page load. */
export function trackStep(step: Step): void {
  if (!STEPS.includes(step) || !allowed()) return;
  startTracking();
  if (sent.has(step)) return;
  sent.add(step);
  send({ type: 'step', step });
}

/** Call only after the server says the lead was saved. leadId is random, and stops the same lead counting twice. */
export function trackConversion(step: Step, leadId: string): void {
  const label = LABELS[step];
  if (!label || !allowed()) return;
  startTracking();
  if (sent.has(`c:${step}`)) return;
  sent.add(`c:${step}`);
  send({ type: 'conversion', step, label, leadId });
}
