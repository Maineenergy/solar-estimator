'use client';

import { FormEvent, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  formatDay, likelyDays, maineDay, maineTime, OpenTimes, VisitChoice, VisitDay, VisitStatus, VisitTimeOfDay,
} from '@/lib/visit-times';
import Check from './Check';

const PARTS: VisitTimeOfDay[] = ['Morning', 'Afternoon'];
const DAYS_SHOWN = 6;

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';
const CHOICE =
  'flex cursor-pointer select-none items-center justify-center rounded-xl border-2 border-gray-200 bg-white text-center text-gray-900 transition-colors hover:border-blue-400 ' +
  'peer-checked:border-[#1E3A5F] peer-checked:bg-[#1E3A5F] peer-checked:text-white ' +
  'peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600';

export interface Visit { day: string; time: string; status: VisitStatus }

interface VisitPickerProps {
  firstName: string;
  /** Company phone to call */
  phone: string;
  /** A visit already booked or asked for, so coming back doesn't show an empty form */
  visit: Visit | null;
  /** Says on test versions that nothing real gets booked */
  testNote: boolean;
  onChoose: (choice: VisitChoice) => Promise<VisitStatus | 'taken' | 'failed'>;
}

async function getOpenTimes(): Promise<OpenTimes> {
  try {
    const response = await fetch('/api/times', { cache: 'no-store', signal: AbortSignal.timeout(9000) });
    const answer = await response.json();
    if (response.ok && Array.isArray(answer.days)) return answer;
  } catch {
    // Falls through to asking for a day instead
  }
  return { source: 'none', days: [] };
}

const longDay = (day: string) => formatDay(day, { weekday: 'long', month: 'long', day: 'numeric' }).replace(/ (\d+)$/, '\u00a0$1');
const withPart = ({ day, time }: Visit) => `${longDay(day)} ${PARTS.includes(time as VisitTimeOfDay) ? `in the ${time.toLowerCase()}` : `at ${time.replace(' ', '\u00a0')}`}`;

function DayChoice({ day, picked, onPick }: { day: string; picked: boolean; onPick: () => void }) {
  return (
    <label className="relative">
      <input type="radio" name="visit-day" value={day} checked={picked} className="peer sr-only" aria-label={longDay(day)} onChange={onPick} />
      <span className={`${CHOICE} h-[4.5rem] flex-col`}>
        <span className="text-lg font-bold leading-tight">{formatDay(day, { weekday: 'short' })}</span>
        <span className="text-[15px] leading-tight">{formatDay(day, { month: 'short', day: 'numeric' })}</span>
      </span>
    </label>
  );
}

/** Picks a drone visit from the real calendar's open times. When there are none to show, takes a day and part of the day instead. */
export default function VisitPicker({ firstName, phone, visit, testNote, onChoose }: VisitPickerProps) {
  const [open, setOpen] = useState<VisitDay[] | null>(null);
  const [made, setMade] = useState(false);
  const [shown, setShown] = useState(DAYS_SHOWN);
  const [day, setDay] = useState('');
  /** A full ISO time from the calendar, or Morning or Afternoon */
  const [time, setTime] = useState('');
  const [state, setState] = useState<'idle' | 'missing' | 'sending' | 'taken' | 'failed'>('idle');
  const [farAway, setFarAway] = useState(false);
  const doneRef = useRef<HTMLDivElement>(null);
  const choseNow = useRef(false);

  const load = useCallback(async () => {
    const { source, days } = await getOpenTimes();
    setMade(source === 'sample');
    setOpen(days);
    // Opens on the first day, or the same one again if it still has room
    setDay((before) => (days.length && !days.some((option) => option.day === before) ? days[0].day : before));
    return days;
  }, []);

  useEffect(() => {
    if (!visit) void load();
    const now = new Date();
    const clock = (timeZone?: string) => now.toLocaleTimeString('en-US', { timeZone });
    setFarAway(clock() !== clock('America/New_York'));
    // Only when the page opens: a finished visit doesn't need times
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The form is gone once it's booked, so take people to the confirmation
  useEffect(() => {
    if (visit && choseNow.current) doneRef.current?.focus();
  }, [visit]);

  const note = testNote && (
    <p className="mx-auto mt-4 w-fit rounded-lg bg-yellow-300 px-3 py-2 text-center text-sm font-bold text-gray-900">
      Test version: {made ? 'made-up times, ' : ''}nothing gets booked
    </p>
  );
  const callLink = <a href={`tel:${phone}`} className={`whitespace-nowrap font-bold underline underline-offset-4 ${FOCUS}`}>{phone}</a>;

  if (visit) {
    const booked = visit.status === 'booked';
    return (
      <div className="mt-10">
        <div ref={doneRef} tabIndex={-1} role="status" className="mx-auto max-w-2xl scroll-mt-24 rounded-2xl bg-green-50 px-5 py-9 text-center outline-none">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-600 text-white"><Check className="h-8 w-8" /></span>
          <p className="mt-4 break-words text-balance text-3xl font-black text-gray-900">{booked ? "You're booked" : 'Got it'}{firstName && `, ${firstName}`}.</p>
          <p className="mt-2 text-balance text-xl font-bold text-green-800">{withPart(visit)}</p>
          <p className="mt-2 text-lg text-gray-700">{booked ? <>Need to change it? Call {callLink}</> : <>We&apos;ll be in touch to confirm.</>}</p>
        </div>
        {note}
      </div>
    );
  }

  const exact = open !== null && open.length > 0;
  const days = exact ? open.map((option) => option.day) : likelyDays(DAYS_SHOWN);
  const times = open?.find((option) => option.day === day)?.times ?? [];
  const sending = state === 'sending';

  const choose = async (event: FormEvent) => {
    event.preventDefault();
    if (sending || !open) return;
    if (!day || !time) {
      setState('missing');
      return;
    }
    setState('sending');
    choseNow.current = true;
    const choice: VisitChoice = exact ? { visitStart: time } : { visitDay: day, visitTime: time as VisitTimeOfDay };
    const result = await onChoose(choice).catch(() => 'failed' as const);
    if (result === 'taken') {
      await load();
      setTime('');
      setState('taken');
    } else if (result === 'failed') setState('failed');
  };

  if (!open) {
    return (
      <div role="status" className="mx-auto mt-10 flex min-h-[26rem] max-w-2xl flex-col items-center gap-4 text-center text-2xl font-bold text-gray-900 sm:min-h-[22rem]">
        Finding open times
        <span className="spinner !border-gray-200 !border-t-[#1E3A5F]" aria-hidden="true" />
      </div>
    );
  }

  const missing = !day ? (time ? 'Pick a day first.' : 'Pick a day and a time first.') : exact ? 'Pick a time first.' : 'Pick morning or afternoon.';
  const picked = exact && time ? `Book ${formatDay(maineDay(time), { weekday: 'short', month: 'short', day: 'numeric' })} at ${maineTime(time)}` : '';

  return (
    <form onSubmit={choose} className="mx-auto mt-10 max-w-2xl" noValidate>
      <fieldset disabled={sending}>
        <legend className="w-full text-center text-2xl font-bold text-gray-900">{exact ? 'Pick a time' : 'Pick a day'}</legend>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {days.slice(0, shown).map((option) => (
            <DayChoice
              key={option} day={option} picked={day === option}
              onPick={() => { setDay(option); if (exact) setTime(''); setState('idle'); }}
            />
          ))}
        </div>
        {days.length > shown && (
          <button type="button" onClick={() => setShown(shown + DAYS_SHOWN)} className={`mx-auto mt-1 flex min-h-[44px] items-center rounded-lg px-3 font-semibold text-[#1E3A5F] underline underline-offset-4 ${FOCUS}`}>
            More days
          </button>
        )}
      </fieldset>

      <fieldset disabled={sending} className={exact ? 'mt-4 border-t border-gray-200 pt-5' : 'mt-3'}>
        <legend className="sr-only">{exact ? `Times on ${longDay(day)}` : 'Morning or afternoon'}</legend>
        <div className={`grid gap-2 ${exact ? 'grid-cols-2 min-[360px]:grid-cols-3 sm:grid-cols-4' : 'grid-cols-2'}`}>
          {(exact ? times : PARTS).map((option) => (
            <label key={option} className="relative">
              <input
                type="radio" name="visit-time" value={option} checked={time === option} className="peer sr-only"
                onChange={() => { setTime(option); setState('idle'); }}
              />
              <span className={`${CHOICE} h-14 whitespace-nowrap text-lg font-bold`}>{exact ? maineTime(option) : option}</span>
            </label>
          ))}
        </div>
        {exact && farAway && <p className="mt-3 text-center text-gray-600">Times are in Maine time.</p>}
      </fieldset>

      <button type="submit" aria-disabled={sending} className={`btn-primary mt-5 w-full !rounded-xl text-balance !px-3 !py-5 text-lg !font-bold sm:text-xl ${FOCUS}`}>
        {sending ? <><span className="spinner" aria-hidden="true" />{exact ? 'Booking' : 'Sending'}</> : picked || `${exact ? 'Book' : 'Request'} my free drone visit`}
      </button>
      <div role="alert" className="text-balance text-center text-lg font-semibold">
        <Message show={state === 'missing'} className="text-gray-900">{missing}</Message>
        <Message show={state === 'taken'} className="text-gray-900">Someone just took that time. Pick another one.</Message>
        <Message show={state === 'failed'} className="text-red-700">That didn&apos;t go through. Call us and we&apos;ll set it up. {callLink}</Message>
      </div>
      {note}
    </form>
  );
}

function Message({ show, className, children }: { show: boolean; className: string; children: ReactNode }) {
  return show ? <p className={`mt-3 ${className}`}>{children}</p> : null;
}
