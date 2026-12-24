'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  CreditPicture,
  DronePicture,
  PanelChoicePicture,
  PanelsPicture,
  SatellitePicture,
  UtilityPicture,
} from '../PriceChangePictures';

/** Every claim on the page about what moves the price. `{utility}` becomes CMP, Versant or "your utility". */
const FACTORS = [
  { Picture: SatellitePicture, title: 'Satellite photos miss things', line: 'Photos can be old. Trees grow and roofs change.' },
  { Picture: PanelsPicture, title: 'The panels you pick', line: 'US-made or imported changes the price.' },
  { Picture: CreditPicture, title: 'Your credit score', line: 'If you finance, it can change your rate.' },
  { Picture: UtilityPicture, title: '{utility} has to approve it', line: 'If the grid on your street is full, they can say no.' },
];

const DRONE_ANSWERS = ['Your real roof and shade', 'If {utility} has room in your area', 'If your town would accept it'];

const MATERIALS = ['US-made', 'Imported', 'Not sure'] as const;
const TIMES = ['Morning', 'Afternoon'] as const;

type Material = (typeof MATERIALS)[number];
type Time = (typeof TIMES)[number];

interface PriceChangesProps {
  /** 'CMP', 'Versant' or 'your utility' */
  utility: string;
  firstName: string;
  /** True when Google had this roof, false when we used a typical one */
  usedOwnRoof: boolean;
  /** A visit already asked for, so coming back doesn't show an empty form */
  requested: { day: string; time: Time } | null;
  /** Company phone to call */
  phone: string;
  materials: '' | Material;
  canText: boolean;
  /** No real calendar yet: a visit is only a request until someone confirms it */
  bookingIsStandIn: boolean;
  showStandInNote: boolean;
  onBack: () => void;
  onPickMaterials: (choice: Material) => void;
  onRequestVisit: (day: string, time: Time) => Promise<boolean>;
  onSendEstimate: () => Promise<boolean>;
}

/** New Year's Day, July 4 and Christmas, as MM-DD */
const CLOSED = ['01-01', '07-04', '12-25'];

/** The next 6 days we visit, as YYYY-MM-DD in Maine time: from 2 days out, no Sundays or CLOSED days */
function visitDays() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 2);
  const days: string[] = [];
  while (days.length < 6) {
    const day = date.toISOString().slice(0, 10);
    if (date.getUTCDay() !== 0 && !CLOSED.includes(day.slice(5))) days.push(day);
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return days;
}

const formatDay = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(new Date(`${day}T12:00:00Z`));

/** Treats a thrown error the same as a "no" */
const succeeded = (work: () => Promise<boolean>) => work().catch(() => false);

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';
const CHOICE =
  'flex cursor-pointer select-none items-center justify-center rounded-xl border-2 border-gray-200 bg-white text-center text-gray-900 transition-colors hover:border-blue-400 ' +
  'peer-checked:border-[#1E3A5F] peer-checked:bg-[#1E3A5F] peer-checked:text-white ' +
  'peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600';

function Check({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export default function PriceChangesStep({
  utility,
  firstName,
  usedOwnRoof,
  requested,
  phone,
  materials,
  canText,
  bookingIsStandIn,
  showStandInNote,
  onBack,
  onPickMaterials,
  onRequestVisit,
  onSendEstimate,
}: PriceChangesProps) {
  const [days, setDays] = useState<string[]>([]);
  const [day, setDay] = useState(requested?.day ?? '');
  const [time, setTime] = useState<Time | ''>(requested?.time ?? '');
  const [visit, setVisit] = useState<'idle' | 'missing' | 'sending' | 'done' | 'failed'>(requested ? 'done' : 'idle');
  const [send, setSend] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle');
  const droneRef = useRef<HTMLElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const requestedNow = useRef(false);

  // Worked out in the browser so a page built earlier can't show old dates
  useEffect(() => {
    setDays(visitDays());
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  // The form is gone after a request, so take people to the confirmation
  useEffect(() => {
    if (visit === 'done' && requestedNow.current) doneRef.current?.focus();
  }, [visit]);

  const withUtility = (text: string) => {
    const filled = text.replace('{utility}', utility);
    return filled[0].toUpperCase() + filled.slice(1);
  };
  const call = `tel:${phone}`;

  const pickMaterials = (choice: Material) => {
    onPickMaterials(choice);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // A beat to see the choice land before moving on
    window.setTimeout(() => droneRef.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }), 250);
  };

  const requestVisit = async (event: FormEvent) => {
    event.preventDefault();
    if (visit === 'sending') return;
    if (!day || !time) {
      setVisit('missing');
      return;
    }
    setVisit('sending');
    requestedNow.current = true;
    setVisit((await succeeded(() => onRequestVisit(day, time))) ? 'done' : 'failed');
  };

  const sendEstimate = async () => {
    if (send === 'sending') return;
    setSend('sending');
    setSend((await succeeded(onSendEstimate)) ? 'done' : 'failed');
  };

  const callLink = <a href={call} className={`whitespace-nowrap font-bold underline underline-offset-4 ${FOCUS}`}>{phone}</a>;
  const standInTag = bookingIsStandIn && showStandInNote && (
    <p className="mx-auto w-fit rounded-lg bg-yellow-300 px-3 py-2 text-center text-sm font-bold text-gray-900">
      Test version: no calendar yet
    </p>
  );

  return (
    <div className="step-enter">
      <button type="button" onClick={onBack} className={`btn-back -ml-2 min-h-[44px] rounded-lg px-2 ${FOCUS}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 5l-7 7 7 7" />
        </svg>
        Back to my estimate
      </button>

      <div className="mt-4 text-center sm:mt-2">
        <h2 ref={titleRef} tabIndex={-1} className="mx-auto max-w-2xl outline-none text-balance text-[1.7rem] font-black leading-tight text-gray-900 min-[360px]:text-3xl sm:text-4xl">What could change your price</h2>
        <p className="mx-auto mt-3 max-w-md text-balance text-lg text-gray-600 sm:max-w-none">This is {usedOwnRoof ? 'a satellite' : 'an early'} estimate. Not every home qualifies.</p>
      </div>

      <ul className="mt-8 grid grid-cols-1 gap-x-4 gap-y-8 min-[360px]:grid-cols-2 sm:mt-10 sm:gap-x-6 sm:gap-y-10">
        {FACTORS.map(({ Picture, title, line }) => (
          <li key={title}>
            <div className="aspect-[4/3] overflow-hidden rounded-2xl sm:aspect-video"><Picture /></div>
            <h3 className="mt-3 text-balance text-[17px] font-bold leading-snug text-gray-900 sm:mt-4 sm:text-xl">{withUtility(title)}</h3>
            <p className="mt-1 text-[15px] leading-snug text-gray-600 sm:text-base">{line}</p>
          </li>
        ))}
      </ul>

      <section className="mt-14 text-center sm:mt-16" aria-labelledby="pc-materials">
        <h3 id="pc-materials" className="text-balance text-2xl font-bold text-gray-900">Which panels would you want?</h3>
        <div role="group" aria-labelledby="pc-materials" className="mx-auto mt-5 grid max-w-2xl grid-cols-3 gap-2 sm:gap-4">
          {MATERIALS.map((choice) => {
            const picked = materials === choice;
            return (
              <button
                key={choice}
                type="button"
                aria-pressed={picked}
                onClick={() => pickMaterials(choice)}
                className={`relative flex flex-col items-center gap-3 rounded-2xl border-2 whitespace-nowrap px-0.5 pb-4 pt-6 text-sm font-bold min-[360px]:text-[15px] text-gray-900 transition-colors sm:pb-5 sm:pt-7 sm:text-lg ${FOCUS} ${
                  picked ? 'border-[#1E3A5F] bg-[#EBF4FF]' : 'border-gray-200 bg-white hover:border-blue-400 hover:bg-blue-50'
                }`}
              >
                <PanelChoicePicture kind={choice} />
                {choice}
                {picked && (
                  <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#1E3A5F] text-white ring-4 ring-white">
                    <Check className="h-4 w-4" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <section ref={droneRef} className="mt-14 scroll-mt-20 sm:mt-20" aria-labelledby="pc-drone">
        <div className="overflow-hidden rounded-2xl bg-[#1E3A5F]">
          <div className="px-5 pt-9 text-center text-white sm:px-10 sm:pt-12">
            <h3 id="pc-drone" className="text-balance text-[2rem] font-black leading-tight sm:text-5xl">Don&apos;t jump the gun.</h3>
            <p className="mx-auto mt-3 max-w-xl text-balance text-lg leading-snug text-blue-50 sm:mt-4 sm:text-xl">
              Next best step: someone local flies a drone around your house. You get a free estimate that&apos;s actually accurate.
            </p>
          </div>
          <div className="-mb-px aspect-[8/7] sm:aspect-[960/440]"><DronePicture /></div>
        </div>

        <h4 className="mt-9 text-balance text-center text-2xl font-bold text-gray-900">They&apos;ll help you find out</h4>
        <ul className="mx-auto mt-4 grid w-fit gap-3 text-lg text-gray-900 md:flex md:gap-8 md:text-base lg:gap-10 lg:text-lg">
          {DRONE_ANSWERS.map((answer) => (
            <li key={answer} className="flex items-start gap-3 md:gap-2">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-600 text-white"><Check className="h-4 w-4" /></span>
              {answer.replace('{utility}', utility)}
            </li>
          ))}
        </ul>

        {visit === 'done' ? (
          <div className="mt-10">
            <div ref={doneRef} tabIndex={-1} role="status" className="mx-auto max-w-2xl scroll-mt-24 rounded-2xl bg-green-50 px-5 py-9 text-center outline-none">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-600 text-white"><Check className="h-8 w-8" /></span>
              <p className="mt-4 break-words text-balance text-3xl font-black text-gray-900">{firstName ? `Got it, ${firstName}.` : 'Got it.'}</p>
              <p className="mt-2 text-balance text-xl font-bold text-green-800">
                {formatDay(day, { weekday: 'long', month: 'long', day: 'numeric' }).replace(/ (\d+)$/, '\u00a0$1')} in the {time.toLowerCase()}
              </p>
              <p className="mt-2 text-lg text-gray-700">We&apos;ll be in touch to confirm.</p>
            </div>
            {standInTag && <div className="mt-4">{standInTag}</div>}
          </div>
        ) : (
          <form onSubmit={requestVisit} className="mx-auto mt-10 max-w-2xl" noValidate>
            <fieldset disabled={visit === 'sending'}>
              <legend className="w-full text-center text-2xl font-bold text-gray-900">Pick a day</legend>
              <div className="mt-4 grid min-h-[9.5rem] grid-cols-3 gap-2 sm:min-h-[4.75rem] sm:grid-cols-6">
                {days.map((option) => (
                  <label key={option} className="relative">
                    <input
                      type="radio" name="pc-day" value={option} checked={day === option} className="peer sr-only"
                      aria-label={formatDay(option, { weekday: 'long', month: 'long', day: 'numeric' })}
                      onChange={() => { setDay(option); setVisit('idle'); }}
                    />
                    <span className={`${CHOICE} h-[4.5rem] flex-col`}>
                      <span className="text-lg font-bold leading-tight">{formatDay(option, { weekday: 'short' })}</span>
                      <span className="text-[15px] leading-tight">{formatDay(option, { month: 'short', day: 'numeric' })}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset disabled={visit === 'sending'} className="mt-3">
              <legend className="sr-only">Morning or afternoon</legend>
              <div className="grid grid-cols-2 gap-2">
                {TIMES.map((option) => (
                  <label key={option} className="relative">
                    <input
                      type="radio" name="pc-time" value={option} checked={time === option} className="peer sr-only"
                      onChange={() => { setTime(option); setVisit('idle'); }}
                    />
                    <span className={`${CHOICE} h-14 text-lg font-bold`}>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <button type="submit" aria-disabled={visit === 'sending'} className={`btn-primary mt-5 w-full !rounded-xl text-balance !px-3 !py-5 text-lg !font-bold sm:text-xl ${FOCUS}`}>
              {visit === 'sending' ? <><span className="spinner" aria-hidden="true" />Sending</> : `${bookingIsStandIn ? 'Request' : 'Book'} my free drone visit`}
            </button>
            <div role="alert" className="text-balance text-center text-lg font-semibold">
              {visit === 'missing' && <p className="mt-3 text-gray-900">{day ? 'Pick morning or afternoon.' : time ? 'Pick a day first.' : 'Pick a day and a time first.'}</p>}
              {visit === 'failed' && <p className="mt-3 text-red-700">That didn&apos;t go through. Call us and we&apos;ll set it up. {callLink}</p>}
            </div>
            {standInTag && <div className="mt-4">{standInTag}</div>}
          </form>
        )}
      </section>

      <div className="mt-10 flex flex-col items-center text-center text-gray-600">
        <div role="status">
          {send === 'done' && <p className="flex min-h-[44px] items-center gap-2 font-semibold text-green-700"><Check className="h-5 w-5" />Got it. We&apos;ll {canText ? 'text' : 'email'} it to you.</p>}
          {send === 'failed' && <p className="text-balance font-semibold text-red-700">That didn&apos;t go through. Call us and we&apos;ll help.</p>}
        </div>
        {send !== 'done' && (
          <button type="button" onClick={sendEstimate} aria-disabled={send === 'sending'} className={`min-h-[44px] rounded-lg px-3 text-lg font-semibold text-[#1E3A5F] underline underline-offset-4 hover:text-blue-700 ${FOCUS}`}>
            {send === 'sending' ? 'Sending' : `${canText ? 'Text' : 'Email'} me my estimate`}
          </button>
        )}
        <a href={call} className={`flex min-h-[44px] items-center rounded-lg px-3 hover:text-gray-900 ${FOCUS}`}>or call {phone}</a>
      </div>
    </div>
  );
}
