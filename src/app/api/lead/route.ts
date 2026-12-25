import { NextResponse } from 'next/server';
import { CONSENT_TEXT } from '@/lib/calculator-config';
import { estimateMaineSolar, isMaineZip, Roof, yearlyUse } from '@/lib/estimate';
import { isUsPhone, LEAD_STEPS, stepNumber } from '@/lib/lead-steps';
import { bookVisit, Booking, calendarIsSet } from '@/lib/gohighlevel';
import { lookUpRoof } from '@/lib/roof';
import { enoughNotice, maineDay, maineTime } from '@/lib/visit-times';

/**
 * Sends the lead to GoHighLevel through an inbound webhook, first when the email is given and again at each later step.
 * Every post carries everything known so far. The fields are listed in lead-fields.md, kept with the project's files.
 * A visit at an open time is booked on the GoHighLevel calendar first, so the lead goes out saying whether that worked.
 * At the phone step it also looks up the roof, and always answers with it, so the visitor sees the right numbers even if
 * the lead didn't go through.
 */

/** Booking a visit takes a few calls to GoHighLevel, one after the other */
export const maxDuration = 30;

/** Visit requests allowed from one address in ten minutes. It's per server, so it slows a script down rather than stopping it. */
const VISITS_ALLOWED = 6;
const asked = new Map<string, number[]>();

function tooMany(request: Request): boolean {
  const from = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  const recent = (asked.get(from) ?? []).filter((at) => at > Date.now() - 600000);
  if (asked.size > 5000) asked.clear();
  asked.set(from, [...recent, Date.now()]);
  return recent.length >= VISITS_ALLOWED;
}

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

/** An exact start time in the next 31 days, as a full ISO time with its offset, or blank */
function visitStartTime(value: unknown): string {
  const start = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(String(value)) ? String(value) : '';
  const daysAway = (Date.parse(start) - Date.now()) / 86400000;
  return daysAway > 0 && daysAway < 31 ? start : '';
}

/** For whoever books a visit by hand after this */
function visitNote(booking: Booking): string {
  if (booking.result === 'already') return 'They already have a visit coming up, and asked for this time too.';
  if (booking.result === 'failed' && booking.mayBeBooked) return 'GoHighLevel did not answer. Check the calendar: this visit may already be on it.';
  return '';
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
  // The page was left open and the time went by, or got too close
  const pickedStart = Date.parse(String(body.visitStart));
  if (step === 'visit_requested' && pickedStart && !enoughNotice(new Date(pickedStart).toISOString(), 2)) {
    return NextResponse.json({ ok: false, visit: 'taken' }, { status: 409 });
  }
  const digits = (typeof body.phone === 'string' ? body.phone : '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  const hasPhone = isUsPhone(digits);
  const monthlyBill = Number(body.monthlyBill);
  const visitStart = visitStartTime(body.visitStart);
  const visitDay = visitStart ? maineDay(visitStart) : visitDate(body.visitDay);
  const visitTime = visitStart ? maineTime(visitStart) : oneOf(body.visitTime, ['Morning', 'Afternoon']);
  const materialsChoice = oneOf(body.materialsChoice, ['US-made', 'Imported', 'Not sure']);
  const valid =
    step && lead.firstName && lead.lastName &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email) &&
    // Everything after the email step comes after the phone step too
    (hasPhone || step === 'email_given') &&
    (step !== 'visit_requested' || (visitDay && visitTime && (visitStart || !body.visitStart))) &&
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
  const asksForVisit = step === 'visit_requested';
  // A test build never books on the real calendar unless this is switched on for a planned test
  const canBook = live || process.env.GHL_TEST_BOOKING === 'on';
  let booking: Booking | null = null;
  if (asksForVisit && visitStart && canBook && calendarIsSet()) {
    if (tooMany(request)) return NextResponse.json({ ok: false }, { status: 429 });
    const visitor = { firstName: lead.firstName, lastName: lead.lastName, email: lead.email, phone: `+1${digits}`, address: lead.address };
    booking = await bookVisit(visitStart, visitor);
    if (booking.result === 'taken') return NextResponse.json({ ok: false, visit: 'taken' }, { status: 409 });
  }
  const booked = booking?.result === 'booked';
  // Only this post says whether it's booked, because only the server knows. Later ones leave it blank.
  const visitStatus = asksForVisit ? (booked ? 'booked' : 'requested') : '';
  // On a test build with made-up times, show the page people will see once a real calendar is there
  const visit = asksForVisit ? (visitStart && !canBook ? 'booked' : booking?.result === 'already' ? 'already' : visitStatus) : undefined;

  const webhook = process.env.GHL_WEBHOOK_URL;
  if (!webhook) {
    // Test builds have nowhere to send leads, and answer as if it worked so every page can be tried
    if (!live) return NextResponse.json({ ok: true, saved: false, roof, visit });
    console.error('GHL_WEBHOOK_URL is not set, so this lead was not delivered.');
    // A visit that's on the calendar is what they came for, so don't tell them it failed
    if (booked) return NextResponse.json({ ok: true, saved: true, roof, visit });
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
    visitStart: visitStart && new Date(visitStart).toISOString(),
    visitStatus,
    appointmentId: booking?.result === 'booked' ? booking.appointmentId : '',
    visitHostId: booking?.result === 'booked' ? booking.hostId : '',
    visitNote: booking ? visitNote(booking) : '',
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
    if (!booked) return NextResponse.json({ ok: false, roof }, { status: 502 });
  }
  return NextResponse.json({ ok: true, saved: true, roof, visit });
}
