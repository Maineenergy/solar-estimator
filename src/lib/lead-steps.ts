/** How far someone got, in order. GoHighLevel gets the name and the number, so don't reorder or rename these. */
export const LEAD_STEPS = [
  'email_given',
  'phone_given',
  'price_changes_opened',
  'materials_chosen',
  'visit_requested',
] as const;
export type LeadStep = (typeof LEAD_STEPS)[number];

/** Asking for the estimate by text or email can happen at any point, so it doesn't change the furthest step */
export type LeadEvent = LeadStep | 'estimate_requested';

/** 1 for the first step. 0 when there isn't one yet. */
export const stepNumber = (step: string) => LEAD_STEPS.indexOf(step as LeadStep) + 1;

/** Ten digits. US numbers never start the area code or the next part with 0 or 1. */
export const isUsPhone = (digits: string) => /^[2-9]\d{2}[2-9]\d{6}$/.test(digits);
