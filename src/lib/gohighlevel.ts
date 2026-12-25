/**
 * Reads open times from a GoHighLevel calendar and books on it. Server only, so the token stays private.
 *
 * Settings: GHL_TOKEN (a Private Integration token for the sub-account), GHL_LOCATION_ID and GHL_CALENDAR_ID.
 * GHL_SEND_MESSAGES=on lets the account's booking automations run. They text and email the customer, so it's off until
 * their wording fits a drone visit and they check for text consent.
 * Token scopes: calendars.readonly, calendars/events.write, contacts.readonly, contacts.write.
 * Docs: marketplace.gohighlevel.com/docs, read December 25, 2026.
 */
import { enoughNotice, groupByDay, MAINE, maineClock, VisitDay } from './visit-times';

const API = 'https://services.leadconnectorhq.com';
/** The API version these calls were written against. Each version has its own docs, so check them before changing it. */
const VERSION = 'v4';
/** GoHighLevel allows 31 at most */
const DAYS_AHEAD = 30;

const settings = () => ({
  token: process.env.GHL_TOKEN || '',
  locationId: process.env.GHL_LOCATION_ID || '',
  calendarId: process.env.GHL_CALENDAR_ID || '',
});

export function calendarIsSet(): boolean {
  const { token, locationId, calendarId } = settings();
  return Boolean(token && locationId && calendarId);
}

interface Answer { status: number; body: Record<string, any> }

async function call(path: string, wait: number, body?: object): Promise<Answer> {
  const response = await fetch(`${API}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${settings().token}`, Version: VERSION, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(wait),
  });
  return { status: response.status, body: (await response.json().catch(() => null)) ?? {} };
}

const worked = ({ status }: Answer) => status >= 200 && status < 300;

/** What GoHighLevel said went wrong. Its docs show it in one of two places. */
const said = ({ body }: Answer) => String(body.error?.message ?? body.message ?? '').slice(0, 200);

/** Only the reason. Never the lead's details. */
function complain(what: string, answer: Answer) {
  console.error(`GoHighLevel: ${what} answered ${answer.status}. ${said(answer)}`);
}

/** Open times are kept this long, so a busy day or a script can't use up GoHighLevel's limit */
const KEEP_MS = 20000;
let kept: { at: number; days: VisitDay[] } | null = null;

/** Null when the calendar can't be read */
export async function openTimes(): Promise<VisitDay[] | null> {
  const now = Date.now();
  if (kept && now - kept.at < KEEP_MS) return kept.days;
  const query = new URLSearchParams({
    startDate: String(now),
    endDate: String(now + DAYS_AHEAD * 86400000),
    timezone: MAINE,
  });
  try {
    const answer = await call(`/calendars/${encodeURIComponent(settings().calendarId)}/free-slots?${query}`, 6000);
    if (!worked(answer)) {
      complain('open times', answer);
      return null;
    }
    // One entry per day, plus a trace id that isn't a day
    const times = Object.values(answer.body).flatMap((day) => (Array.isArray(day?.slots) ? day.slots : []));
    const days = groupByDay(times.filter((time): time is string => typeof time === 'string' && enoughNotice(time)));
    kept = { at: now, days };
    return days;
  } catch (error) {
    console.error('GoHighLevel: open times failed.', error instanceof Error ? error.name : '');
    return null;
  }
}

export interface Visitor { firstName: string; lastName: string; email: string; phone: string; address: string }

/** Whether they have a visit coming up on this calendar, and if it's at the same time as the one they just picked */
async function comingVisit(contactId: string, start: string): Promise<'same' | 'other' | null> {
  try {
    const answer = await call(`/contacts/${encodeURIComponent(contactId)}/appointments`, 4000);
    if (!worked(answer)) {
      complain('visits', answer);
      return null;
    }
    const now = maineClock(new Date());
    const coming = (Array.isArray(answer.body.events) ? answer.body.events : [])
      .filter((visit) => visit.calendarId === settings().calendarId && !/cancel|invalid|no.?show/i.test(String(visit.appointmentStatus)))
      .map((visit) => String(visit.startTime))
      .filter((clock: string) => clock > now);
    if (!coming.length) return null;
    return coming.includes(maineClock(start)) ? 'same' : 'other';
  } catch {
    // Not knowing shouldn't stop a booking
    console.error('GoHighLevel: visits failed.');
    return null;
  }
}

export type Booking =
  | { result: 'booked'; appointmentId: string; hostId: string }
  /** Someone else got that time first */
  | { result: 'taken' }
  /** They have a different visit coming up, so this one wasn't booked */
  | { result: 'already' }
  /** `mayBeBooked` when GoHighLevel never answered, so the visit could be on the calendar anyway */
  | { result: 'failed'; mayBeBooked: boolean };

/** Books one visit on the visitor's own contact */
export async function bookVisit(start: string, visitor: Visitor): Promise<Booking> {
  const { locationId, calendarId } = settings();
  const { firstName, lastName, email, phone, address } = visitor;
  let booking = false;
  try {
    // Finds the contact the earlier steps made, or makes one. No tags here: this call would replace the ones they have.
    const contact = await call('/contacts/upsert', 5000, { firstName, lastName, email, phone });
    // When two contacts match, GoHighLevel can refuse but still name the one it found
    const contactId = contact.body.contact?.id ?? contact.body.error?.details?.contactId;
    if (!contactId) {
      complain('contact', contact);
      return { result: 'failed', mayBeBooked: false };
    }
    const tagged = call(`/contacts/${encodeURIComponent(contactId)}/tags`, 4000, { tags: ['solarinmaine.org'] })
      .then((answer) => worked(answer) || complain('tag', answer))
      .catch(() => console.error('GoHighLevel: tag failed.'));

    // They may have pressed Book again after the answer got lost, or refreshed the page while it was booking
    const coming = await comingVisit(contactId, start);
    if (coming) {
      await tagged;
      return coming === 'same' ? { result: 'booked', appointmentId: '', hostId: '' } : { result: 'already' };
    }

    booking = true;
    // GoHighLevel checks that the time is still open, and gives the visit to someone on the calendar's team
    const visit = await call('/calendars/events/appointments', 9000, {
      calendarId,
      locationId,
      contactId,
      startTime: start,
      title: `Drone visit: ${firstName} ${lastName}`,
      appointmentStatus: 'confirmed',
      ...(address && { meetingLocationType: 'custom', overrideLocationConfig: true, address }),
      toNotify: process.env.SITE_ENV === 'production' && process.env.GHL_SEND_MESSAGES === 'on',
    });
    await tagged;
    if (worked(visit) && visit.body.id) {
      return { result: 'booked', appointmentId: String(visit.body.id), hostId: String(visit.body.assignedUserId ?? '') };
    }
    if (visit.status === 400 && /slot|no longer available/i.test(said(visit))) return { result: 'taken' };
    complain('booking', visit);
    return { result: 'failed', mayBeBooked: visit.status >= 500 || worked(visit) };
  } catch (error) {
    console.error('GoHighLevel: booking failed.', error instanceof Error ? error.name : '');
    return { result: 'failed', mayBeBooked: booking };
  }
}
