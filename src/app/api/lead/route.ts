import { NextResponse } from 'next/server';
import { CONSENT_TEXT } from '@/lib/calculator-config';
import { estimateMaineSolar, isMaineZip, Roof, yearlyUse } from '@/lib/estimate';
import { isUsPhone, LEAD_STEPS, stepNumber } from '@/lib/lead-steps';
import { lookUpRoof } from '@/lib/roof';

/**
 * Sends the lead to GoHighLevel through an inbound webhook, first when the email is given and again at each later step.
 * Every post carries everything known so far. The fields are listed in lead-fields.md, kept with the project's files.
 * At the phone step it also looks up the roof, and always answers with it, so the visitor sees the right numbers even if
 * the lead didn't go through.
 */

const TEXT_FIELDS = [
  'leadId', 'firstName', 'lastName', 'email', 'zip', 'utility', 'address', 'buildingType', 'ownership',
  'hasSolar', 'homeType', 'systemType', 'roofType', 'roofRepairs',
  'gclid', 'gbraid', 'wbraid', 'fbclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
] as const;

const EVENTS = ['email_given', 'phone_given', 'price_changes_opened', 'materials_chosen', 'visit_requested', 'estimate_requested'];

const oneOf = (value: unknown, allowed: string[]) => (allowed.includes(String(value)) ? String(value) : '');

/** A coming day we visit, up to 60 days out, or blank */
function visitDate(value: unknown): string {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? String(value) : '';
  const daysAway = (Date.parse(`${day}T12:00:00Z`) - Date.now()) / 86400000;
  return daysAway > 0 && daysAway < 60 && new Date(`${day}T12:00:00Z`).getUTCDay() !== 0 ? day : '';
}

/** The roof we found at the phone step, sent back by the browser on later steps so Google isn't asked twice */
function knownRoof(value: unknown): Roof | null {
  if (!value || typeof value !== 'object') return null;
  const { kwhPerKw, maxPanels, sunHours, comparedToAverage } = value as Record<string, number>;
  const inRange = kwhPerKw > 200 && kwhPerKw < 2000 && maxPanels >= 1 && maxPanels < 5000;
  return inRange && Number.isFinite(sunHours) && Number.isFinite(comparedToAverage)
    ? { kwhPerKw, maxPanels, sunHours, comparedToAverage }
    : null;
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!body || typeof body !== 'object') return NextResponse.json({ ok: false }, { status: 400 });

  // Hidden field that people never see. Bots fill it in.
  if (body.website) return NextResponse.json({ ok: true });

  const lead: Record<string, string> = {};
  for (const field of TEXT_FIELDS) {
    const value = body[field];
    lead[field] = typeof value === 'string' ? value.replace(/[<>]/g, '').trim().slice(0, 300) : '';
  }

  const step = oneOf(body.step, EVENTS);
  const digits = (typeof body.phone === 'string' ? body.phone : '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  const hasPhone = isUsPhone(digits);
  const monthlyBill = Number(body.monthlyBill);
  const visitDay = visitDate(body.visitDay);
  const visitTime = oneOf(body.visitTime, ['Morning', 'Afternoon']);
  const materialsChoice = oneOf(body.materialsChoice, ['US-made', 'Imported', 'Not sure']);
  const valid =
    step && lead.firstName && lead.lastName &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email) &&
    // Everything after the email step comes after the phone step too
    (hasPhone || step === 'email_given') &&
    (step !== 'visit_requested' || (visitDay && visitTime)) &&
    (step !== 'materials_chosen' || materialsChoice) &&
    isMaineZip(lead.zip) &&
    Number.isFinite(monthlyBill) && monthlyBill > 0 && monthlyBill <= 10000;
  if (!valid) return NextResponse.json({ ok: false }, { status: 400 });

  if (lead.utility === 'OTHER') lead.utility = 'Other';
  const { utility, zip } = lead;
  const lat = Number(body.lat) || null;
  const lng = Number(body.lng) || null;
  let roof = step === 'email_given' ? null : knownRoof(body.roof);
  if (step === 'phone_given') {
    // New homes may not be in Google's pictures yet, and condos share a roof
    const ownRoof = lead.roofType !== 'Ground mount' && lead.homeType !== 'New Build' && lead.homeType !== 'Condo';
    roof ??= ownRoof && lat && lng ? await lookUpRoof(lat, lng, zip, yearlyUse(monthlyBill, utility, zip)) : null;
  }

  const live = process.env.SITE_ENV === 'production';
  const webhook = process.env.GHL_WEBHOOK_URL;
  if (!webhook) {
    // Test builds have nowhere to send leads, and answer as if it worked so every page can be tried
    if (!live) return NextResponse.json({ ok: true, saved: false, roof });
    console.error('GHL_WEBHOOK_URL is not set, so this lead was not delivered.');
    return NextResponse.json({ ok: false, roof }, { status: 503 });
  }

  // They can type a phone number and tick the box, but neither counts until they send that step
  const pastPhone = step !== 'email_given';
  const textConsent = pastPhone && body.textConsent === true;
  const consentTime = Date.parse(String(body.consentAt));
  const consentIsRecent = consentTime <= Date.now() + 60000 && consentTime > Date.now() - 86400000;
  const furthestStepNumber = Math.max(stepNumber(step), Math.min(stepNumber(String(body.furthestStep)), 5), 1);
  const estimate = pastPhone ? estimateMaineSolar(monthlyBill, utility, zip, roof) : null;
  const payload = {
    ...lead,
    step,
    furthestStep: LEAD_STEPS[furthestStepNumber - 1],
    furthestStepNumber,
    tags: ['solarinmaine.org'],
    source: 'solarinmaine.org',
    testLead: !live,
    phone: pastPhone ? `+1${digits}` : '',
    monthlyBill,
    lat,
    lng,
    usedOwnRoof: estimate ? roof !== null : '',
    systemKw: estimate?.systemKw ?? '',
    panels: estimate?.panels ?? '',
    firstYearSavings: estimate?.firstYearSavings ?? '',
    thirtyYearsUtilityPower: estimate?.longRun.utilityPower ?? '',
    thirtyYearsPowerStillBought: estimate?.longRun.powerStillBought ?? '',
    cashPrice: estimate?.cash.price ?? '',
    cashPaybackYears: estimate?.cash.paybackYears ?? '',
    leasePrice: estimate?.lease.price ?? '',
    leasePaybackYears: estimate?.lease.paybackYears ?? '',
    textConsent,
    consentText: textConsent ? CONSENT_TEXT : '',
    consentAt: textConsent ? new Date(consentIsRecent ? consentTime : Date.now()).toISOString() : '',
    materialsChoice,
    visitDay,
    visitTime,
    estimateBy: step === 'estimate_requested' ? (textConsent ? 'text' : 'email') : '',
    sentAt: new Date().toISOString(),
  };

  try {
    const response = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) throw new Error(`GoHighLevel answered ${response.status}`);
  } catch (error) {
    console.error('Lead was not delivered:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ ok: false, roof }, { status: 502 });
  }
  return NextResponse.json({ ok: true, saved: true, roof });
}
