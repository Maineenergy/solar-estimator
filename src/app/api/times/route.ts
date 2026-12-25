import { NextResponse } from 'next/server';
import { calendarIsSet, openTimes } from '@/lib/gohighlevel';
import { OpenTimes, sampleTimes } from '@/lib/visit-times';

export const dynamic = 'force-dynamic';

/** Open drone visit times for the price page. Only times go out, never who or what is on the calendar. */
export async function GET() {
  let answer: OpenTimes = { source: 'none', days: [] };
  if (calendarIsSet()) {
    const days = await openTimes();
    if (days?.length) answer = { source: 'calendar', days };
  } else if (process.env.SITE_ENV !== 'production') {
    answer = { source: 'sample', days: sampleTimes() };
  }
  return NextResponse.json(answer, { headers: { 'Cache-Control': 'no-store' } });
}
