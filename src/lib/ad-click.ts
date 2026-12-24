/** Remembers which ad brought the visitor, so the lead in GoHighLevel can be tied back to it. */
const KEY = 'sim-ad-click';
const PARAMS = [
  'gclid', 'gbraid', 'wbraid', 'fbclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
];

export function rememberAdClick(): void {
  try {
    const query = new URLSearchParams(window.location.search);
    const found: Record<string, string> = {};
    PARAMS.forEach((name) => {
      const value = query.get(name);
      if (value) found[name] = value;
    });
    if (Object.keys(found).length) sessionStorage.setItem(KEY, JSON.stringify(found));
  } catch {
    // Storage can be blocked. The lead still goes through without the ad details.
  }
}

export function getAdClick(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}
