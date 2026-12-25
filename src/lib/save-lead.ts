import type { CalculatorData } from '@/types/calculator';
import { getAdClick } from './ad-click';
import type { Roof } from './estimate';
import { LEAD_STEPS, LeadEvent, LeadStep, stepNumber } from './lead-steps';
import { trackConversion, trackStep } from './track';
import type { VisitStatus } from './visit-times';

export interface SaveResult {
  /** True when GoHighLevel took it, or when this is a test build with nowhere to send it */
  ok: boolean;
  roof: Roof | null;
  /** What came of a drone visit. `taken` when someone else got that time first. */
  visit?: VisitStatus | 'taken';
}

/** The furthest of the step they were at and the one that just happened */
export const furthest = (before: LeadStep | '', event: LeadEvent): LeadStep =>
  LEAD_STEPS[Math.max(stepNumber(before), stepNumber(event), 1) - 1];

/** Counts saves, so an old one that failed doesn't try again after a newer one has gone out */
let latest = 0;

/**
 * Saves everything known so far. Each save stands on its own, so one that fails doesn't lose the lead.
 * `retry` tries once more after a moment. Leave it off when the visitor is waiting for the answer.
 */
export async function saveLead(event: LeadEvent, data: CalculatorData, retry = false): Promise<SaveResult> {
  const mine = ++latest;
  trackStep(event);
  const body = JSON.stringify({
    ...getAdClick(), ...data, step: event, furthestStep: furthest(data.furthestStep, event),
  });

  const send = async (): Promise<SaveResult & { saved?: boolean; tryAgain: boolean }> => {
    try {
      // keepalive lets the save finish even if they close the page
      const response = await fetch('/api/lead', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true,
      });
      const answer = await response.json().catch(() => ({}));
      return { ok: response.ok, saved: answer.saved, roof: answer.roof ?? null, visit: answer.visit, tryAgain: response.status >= 500 };
    } catch {
      return { ok: false, roof: null, tryAgain: true };
    }
  };

  let result = await send();
  if (retry && result.tryAgain) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    // Every save carries everything, so a newer one already covers this
    if (mine === latest) result = await send();
  }
  if (result.ok && result.saved) trackConversion(event, data.leadId);
  return { ok: result.ok, roof: result.roof, visit: result.visit };
}
