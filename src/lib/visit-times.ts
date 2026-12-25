/** Drone visit times. Everything is shown in Maine time, wherever the visitor's phone is set. */

export const MAINE = 'America/New_York';

/** Open times on one day. `day` is YYYY-MM-DD and each time is a full ISO time with its offset. */
export interface VisitDay {
  day: string;
  times: string[];
}

/** `none` means the calendar can't be read or has nothing open, so the page takes a request instead */
export interface OpenTimes {
  source: 'calendar' | 'sample' | 'none';
  days: VisitDay[];
}

export type VisitTimeOfDay = 'Morning' | 'Afternoon';
/** `already` when this person has a visit coming up, so a second one isn't booked */
export type VisitStatus = 'booked' | 'requested' | 'already';

/** Either one exact open time, or a day and part of the day when there's no calendar to pick from */
export type VisitChoice = { visitStart: string } | { visitDay: string; visitTime: VisitTimeOfDay };

export const maineDay = (at: Date | string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: MAINE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(at));

/** Like "10:30 AM" */
export const maineTime = (at: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone: MAINE, hour: 'numeric', minute: '2-digit' }).format(new Date(at)).replace(/\s/g, ' ');

export const formatDay = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(new Date(`${day}T12:00:00Z`));

/** A moment on Maine's clock, like "2026-12-29 10:30:00", which is how GoHighLevel lists a contact's visits */
export const maineClock = (at: Date | string) =>
  `${maineDay(at)} ${new Date(at).toLocaleTimeString('en-GB', { timeZone: MAINE })}`;

/** Sorts times into days, and drops anything that isn't a coming time */
export function groupByDay(times: string[]): VisitDay[] {
  const days = new Map<string, string[]>();
  const coming = times.filter((time) => Date.parse(time) > Date.now());
  for (const time of coming.sort((a, b) => Date.parse(a) - Date.parse(b))) {
    const day = maineDay(time);
    days.set(day, [...(days.get(day) ?? []), time]);
  }
  return Array.from(days, ([day, list]) => ({ day, times: list }));
}

/** New Year's Day, July 4 and Christmas, as MM-DD */
const CLOSED = ['01-01', '07-04', '12-25'];

/** A GoHighLevel calendar can offer times an hour from now, or on Christmas. Nobody gets a visit with less notice than this. */
const NOTICE_HOURS = 24;

/** `slack` gives someone who is already looking at a time a while to press Book */
export const enoughNotice = (time: string, slack = 0) =>
  Date.parse(time) - Date.now() > (NOTICE_HOURS - slack) * 3600000 && !CLOSED.includes(maineDay(time).slice(5));

/** Coming days to offer when there's no calendar to ask: from 2 days out, no Sundays or CLOSED days */
export function likelyDays(count: number): string[] {
  const date = new Date(`${maineDay(new Date())}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 2);
  const days: string[] = [];
  while (days.length < count) {
    const day = date.toISOString().slice(0, 10);
    if (date.getUTCDay() !== 0 && !CLOSED.includes(day.slice(5))) days.push(day);
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return days;
}

/** Made-up times, so the page can be tried before a calendar is connected. Test builds only. */
export function sampleTimes(): VisitDay[] {
  const starts = ['09:00', '10:30', '12:00', '13:30', '15:00'];
  return likelyDays(10).map((day, i) => {
    const noon = new Date(`${day}T12:00:00Z`);
    const zone = new Intl.DateTimeFormat('en-US', { timeZone: MAINE, timeZoneName: 'longOffset' })
      .formatToParts(noon).find((part) => part.type === 'timeZoneName')!.value.replace('GMT', '');
    // Leave some gaps, like a real calendar
    return { day, times: starts.filter((_, j) => (i + j) % 4 !== 1).map((start) => `${day}T${start}:00${zone}`) };
  });
}
