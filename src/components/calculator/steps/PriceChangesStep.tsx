'use client';

import { useEffect, useRef, useState } from 'react';
import type { VisitChoice, VisitStatus } from '@/lib/visit-times';
import Check from '../Check';
import {
  CreditPicture,
  DronePicture,
  PanelChoicePicture,
  PanelsPicture,
  SatellitePicture,
  UtilityPicture,
} from '../PriceChangePictures';
import VisitPicker, { Visit } from '../VisitPicker';

/** Every claim on the page about what moves the price. `{utility}` becomes CMP, Versant or "your utility". */
const FACTORS = [
  { Picture: SatellitePicture, title: 'Satellite photos miss things', line: 'Photos can be old. Trees grow and roofs change.' },
  { Picture: PanelsPicture, title: 'The panels you pick', line: 'US-made or imported changes the price.' },
  { Picture: CreditPicture, title: 'Your credit score', line: 'If you finance, it can change your rate.' },
  { Picture: UtilityPicture, title: '{utility} has to approve it', line: 'If the grid on your street is full, they can say no.' },
];

const DRONE_ANSWERS = ['Your real roof and shade', 'If {utility} has room in your area', 'If your town would accept it'];

const MATERIALS = ['US-made', 'Imported', 'Not sure'] as const;

type Material = (typeof MATERIALS)[number];

interface PriceChangesProps {
  /** 'CMP', 'Versant' or 'your utility' */
  utility: string;
  firstName: string;
  /** True when Google had this roof, false when we used a typical one */
  usedOwnRoof: boolean;
  visit: Visit | null;
  /** Company phone to call */
  phone: string;
  materials: '' | Material;
  canText: boolean;
  /** Says on test versions that nothing real gets booked */
  testNote: boolean;
  onBack: () => void;
  onPickMaterials: (choice: Material) => void;
  onChooseVisit: (choice: VisitChoice) => Promise<VisitStatus | 'taken' | 'failed'>;
  onSendEstimate: () => Promise<boolean>;
}

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

export default function PriceChangesStep({
  utility,
  firstName,
  usedOwnRoof,
  visit,
  phone,
  materials,
  canText,
  testNote,
  onBack,
  onPickMaterials,
  onChooseVisit,
  onSendEstimate,
}: PriceChangesProps) {
  const [send, setSend] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle');
  const droneRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => titleRef.current?.focus({ preventScroll: true }), []);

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

  const sendEstimate = async () => {
    if (send === 'sending') return;
    setSend('sending');
    setSend((await onSendEstimate().catch(() => false)) ? 'done' : 'failed');
  };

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

        <VisitPicker firstName={firstName} phone={phone} visit={visit} testNote={testNote} onChoose={onChooseVisit} />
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
