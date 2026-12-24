'use client';

import { MouseEvent, ReactNode } from 'react';
import {
  formatCurrency, formatRateGrowth, LEASE_DISCOUNT, LONG_RUN_YEARS, LOW_RATE_GROWTH, MaineEstimate, Roof,
} from '@/lib/estimate';
import { LOANS, programFacts, SHOW_LOANS } from '@/lib/offers';

const ID = 'how-we-got-these-numbers';

/** An asterisk that opens the details below and scrolls to them */
export function DetailsStar() {
  const open = (event: MouseEvent) => {
    const details = document.getElementById(ID) as HTMLDetailsElement | null;
    if (!details) return;
    event.preventDefault();
    details.open = true;
    details.scrollIntoView({ behavior: 'smooth' });
  };
  return <a href={`#${ID}`} onClick={open} aria-label="How we got this number" className="align-top text-[0.6em] font-semibold">*</a>;
}

function Topic({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="font-bold text-gray-900">{title}</h4>
      <div className="mt-1 space-y-2">{children}</div>
    </div>
  );
}

interface Props {
  estimate: MaineEstimate;
  leaseFits: boolean;
  roof: Roof | null;
  /** Things about this home that the estimate leaves out */
  notes: string[];
}

/** Every assumption and condition on the results page, closed until someone taps it */
export default function EstimateDetails({ estimate, leaseFits, roof, notes }: Props) {
  const { utilityLabel: utility, connectionFee, longRun, longRunLowGrowth, coverage } = estimate;
  const { onLease, billNow, powerLeft, match, zeroAfter, saved } = programFacts(estimate, leaseFits);
  const upFront = leaseFits ? estimate.lease : estimate.cash;
  const sunny = leaseFits ? estimate.sunnyLease : estimate.sunnyCash;
  const lowGrowthSaved = longRunLowGrowth.utilityPower - longRunLowGrowth.powerStillBought - upFront.price;
  const fee = formatCurrency(connectionFee);
  const percent = Math.round(Math.abs(roof?.comparedToAverage ?? 0) * 100);

  return (
    <div className="text-center text-sm text-gray-500">
      <p>Estimates for your home.{roof && ' Includes solar data from Google.'}</p>
      <details id={ID} className="group mt-1 scroll-mt-20">
        <summary className="inline-block cursor-pointer list-none py-1 underline [&::-webkit-details-marker]:hidden">
          How we got these numbers
        </summary>
        <div className="mt-4 space-y-5 rounded-2xl bg-gray-50 p-5 text-left leading-relaxed text-gray-700 sm:p-6">
          {notes.length > 0 && (
            <Topic title="About your home">
              <ul className="list-disc space-y-1 pl-5">
                {notes.map((note) => <li key={note}>{note}</li>)}
              </ul>
            </Topic>
          )}

          <Topic title="Your system">
            <p>
              About {estimate.systemKw.toFixed(1)} kW, or {estimate.panels} panels. It would take about{' '}
              {formatCurrency(estimate.firstYearSavings)} off your electric bill in the first year.
            </p>
            {roof ? (
              <p>
                We used the sun on your own roof.{' '}
                {percent === 0
                  ? 'The best spots on it make about as much power as the average Maine roof that suits solar.'
                  : `The best spots on it make about ${percent}% ${roof.comparedToAverage > 0 ? 'more' : 'less'} power than the average Maine roof that suits solar.`}
                {roof.sunHours > 0 && ` The sunniest spot gets about ${roof.sunHours.toLocaleString('en-US')} hours of usable sun a year.`}
                {' '}Source: Includes solar data from Google.
              </p>
            ) : (
              <p>
                We used a typical Maine roof. Shade and the direction your roof faces can change it a lot. A sunny, south-facing roof
                needs fewer panels: about {formatCurrency(sunny.price)} up front, paid back in about {sunny.paybackYears} years.
              </p>
            )}
          </Topic>

          <Topic title="Your electric bill">
            <p>
              We started from a {formatCurrency(billNow)} bill and electric rates that rise {formatRateGrowth()} a year. The Maine
              average was 6.4% a year from 2016 to 2025. If rates rise less, you save less and payback takes longer.
            </p>
            <p>
              With or without solar, you pay {utility} a connection fee of about {fee} a month. The monthly bills above include it at
              today&apos;s price. The {LONG_RUN_YEARS}-year costs leave it out on both sides.
            </p>
            <p>
              Over {LONG_RUN_YEARS} years, {utility} power would cost about {formatCurrency(longRun.utilityPower)}, or{' '}
              {formatCurrency(longRunLowGrowth.utilityPower)} if rates rise {LOW_RATE_GROWTH * 100}% a year.{' '}
              {coverage >= 0.98
                ? `Panels make a little less each year, so with solar you'd still buy about ${formatCurrency(longRun.powerStillBought)} of power over that time. That's on top of the solar price above.`
                : `Your roof covers about ${Math.round(coverage * 100)}% of your power, so the solar cost above is ${formatCurrency(upFront.price)} for the system plus ${formatCurrency(longRun.powerStillBought)} of power you'd still buy. The monthly bills include ${formatCurrency(powerLeft)} for that power.`}{' '}
              Solar repairs aren&apos;t included.
            </p>
          </Topic>

          {saved.upFront !== null && (
            <Topic title="Estimated savings">
              <p>
                We took the {LONG_RUN_YEARS}-year cost of {utility} power and subtracted everything you&apos;d pay for solar
                {SHOW_LOANS && ', loan interest included,'} and the {formatCurrency(longRun.powerStillBought)} of power you&apos;d
                still buy. The connection fee {SHOW_LOANS ? 'and SRECs aren\'t' : 'isn\'t'} counted.
              </p>
              {lowGrowthSaved > 0 && (
                <p>
                  If rates rise {LOW_RATE_GROWTH * 100}% a year instead, paying up front would save about {formatCurrency(lowGrowthSaved)}.
                </p>
              )}
            </Topic>
          )}

          {SHOW_LOANS && (
            <Topic title="Loans">
              <p>
                {match
                  ? `Bill match: estimated ${LOANS.matchAprPercent}%, ${LOANS.matchYears}-year loan, paid off early by paying each year what ${utility} would have charged for that power.`
                  : 'Bill match isn\'t shown because on this house it would cost more a month than you pay now.'}{' '}
                Bill swap: estimated {LOANS.swapAprPercent}%, {LOANS.swapYears}-year loan. Its payment stays the same. The connection
                fee can still change.
              </p>
              <p>
                Loans are on the {onLease ? 'prepaid lease' : 'cash'} price and need approval. We recommend getting your own loan for
                better rates.
              </p>
            </Topic>
          )}

          {match && zeroAfter && (
            <Topic title="$0 a month">
              <p>
                This counts selling your SRECs, credits your panels earn for making solar power. We estimate they cover the
                connection fee. SREC prices change.
              </p>
            </Topic>
          )}

          {leaseFits && (
            <Topic title="Prepaid lease">
              <p>
                The federal tax credit for homeowners has ended. A leasing company can still claim a business credit and takes about{' '}
                {Math.round(LEASE_DISCOUNT * 100)}% off for you. Our lease price uses US-made equipment, which costs more. Buying the system
                outright with standard equipment would be about {formatCurrency(estimate.cash.price)} and take about{' '}
                {estimate.cash.paybackYears} years to pay back.
              </p>
              <p>
                The leasing company owns the system for about five years, then it becomes yours. You need to be approved, the
                equipment has to qualify, and under current rules the system has to be running by the end of 2027.
              </p>
            </Topic>
          )}

          <p>
            This is an estimate, not a quote, and not legal, financial or engineering advice. {SHOW_LOANS && 'Payback years don\'t include loan interest. '} <a href="/accuracy" target="_blank" className="underline">More on how we work it out</a>
          </p>
        </div>
      </details>
    </div>
  );
}
