import { NextResponse } from 'next/server';
import { CONSENT_TEXT } from '@/lib/calculator-config';
import { estimateMaineSolar, isMaineZip, yearlyUse } from '@/lib/estimate';
import { lookUpRoof } from '@/lib/roof';

/**
 * Looks up the roof, then sends the finished calculator form to GoHighLevel through an inbound webhook.
 * The answer always includes the roof, so the visitor sees the right numbers even if the lead didn't go through.
 */

const TEXT_FIELDS = [
  'firstName', 'lastName', 'email', 'phone', 'zip', 'utility', 'address', 'buildingType', 'ownership',
  'hasSolar', 'homeType', 'systemType', 'roofType', 'roofRepairs',
  'gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
] as const;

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

  const lead: Record<string, unknown> = {};
  for (const field of TEXT_FIELDS) {
    const value = body[field];
    lead[field] = typeof value === 'string' ? value.trim().slice(0, 300) : '';
  }

  const digits = String(lead.phone).replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  const monthlyBill = Number(body.monthlyBill);
  const valid =
    lead.firstName && lead.lastName &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(lead.email)) &&
    digits.length === 10 &&
    isMaineZip(String(lead.zip)) &&
    Number.isFinite(monthlyBill) && monthlyBill > 0 && monthlyBill <= 10000;
  if (!valid) return NextResponse.json({ ok: false }, { status: 400 });

  const [utility, zip] = [String(lead.utility), String(lead.zip)];
  const lat = Number(body.lat) || null;
  const lng = Number(body.lng) || null;
  // New homes may not be in Google's pictures yet, and condos share a roof
  const ownRoof = lead.roofType !== 'Ground mount' && lead.homeType !== 'New Build' && lead.homeType !== 'Condo';
  const roof = ownRoof && lat && lng ? await lookUpRoof(lat, lng, zip, yearlyUse(monthlyBill, utility, zip)) : null;

  const webhook = process.env.GHL_WEBHOOK_URL;
  if (!webhook) {
    console.error('GHL_WEBHOOK_URL is not set, so this lead was not delivered.');
    return NextResponse.json({ ok: false, roof }, { status: 503 });
  }

  const textConsent = body.textConsent === true;
  const estimate = estimateMaineSolar(monthlyBill, utility, zip, roof);
  const payload = {
    ...lead,
    phone: `+1${digits}`,
    monthlyBill,
    lat,
    lng,
    usedOwnRoof: roof !== null,
    systemKw: estimate.systemKw,
    panels: estimate.panels,
    firstYearSavings: estimate.firstYearSavings,
    thirtyYearsUtilityPower: estimate.longRun.utilityPower,
    thirtyYearsPowerStillBought: estimate.longRun.powerStillBought,
    cashPrice: estimate.cash.price,
    cashPaybackYears: estimate.cash.paybackYears,
    leasePrice: estimate.lease.price,
    leasePaybackYears: estimate.lease.paybackYears,
    textConsent,
    consentText: textConsent ? CONSENT_TEXT : '',
    submittedAt: new Date().toISOString(),
    source: 'solarinmaine.org',
  };

  try {
    const response = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`GoHighLevel answered ${response.status}`);
  } catch (error) {
    console.error('Lead was not delivered:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ ok: false, roof }, { status: 502 });
  }
  return NextResponse.json({ ok: true, roof });
}
