'use client';

import { useCalculator } from '@/context/CalculatorContext';
import { BRAND } from '@/lib/calculator-config';
import {
  estimateMaineSolar, formatCurrency, formatRateGrowth, LEASE_DISCOUNT, LONG_RUN_YEARS, LOW_RATE_GROWTH, RATE_GROWTH, Roof,
} from '@/lib/estimate';
import { BILL_MATCH, BILL_SWAP, billMatchYears, monthlyPayment, showOffer } from '@/lib/offers';

function ExampleTerms() {
  return (
    <span className="ml-2 rounded bg-yellow-200 px-1.5 py-0.5 text-xs font-semibold text-yellow-900">Example terms</span>
  );
}

/** Differences smaller than this are too close to call */
const CLEAR_DIFFERENCE = 0.05;

function RoofVerdict({ roof }: { roof: Roof }) {
  const percent = Math.round(Math.abs(roof.comparedToAverage) * 100);
  let tone = 'border-gray-200 bg-gray-50';
  let title = 'Your roof is about average for solar in Maine';
  let detail = 'The best spots on it get about as much sun as the average Maine roof that suits solar.';
  if (roof.comparedToAverage >= CLEAR_DIFFERENCE) {
    tone = 'border-green-300 bg-green-50';
    title = percent >= 10 ? 'Wow, your house is really good for solar!' : 'Good news, your house is good for solar!';
    detail = `The best spots on your roof would make about ${percent}% more power than the average Maine roof that suits solar.`;
  } else if (roof.comparedToAverage <= -CLEAR_DIFFERENCE) {
    title = 'Here is what solar looks like on your roof';
    detail = `It gets less sun than most. The best spots would make about ${percent}% less power than the average Maine roof that suits solar, and the numbers below already count that. Panels on the ground may do better.`;
  }
  return (
    <div className={`rounded-xl border p-4 text-center ${tone}`}>
      <h2 className="text-xl font-black text-gray-900">{title}</h2>
      <p className="mt-1 text-sm text-gray-700">{detail}</p>
      <p className="mt-2 text-xs text-gray-500">
        {roof.sunHours > 0 && `About ${roof.sunHours.toLocaleString('en-US')} hours of usable sun a year in the sunniest spot. `}
        Source: Includes solar data from Google.
      </p>
    </div>
  );
}

export default function ResultsStep() {
  const { data } = useCalculator();

  const estimate = estimateMaineSolar(data.monthlyBill || 200, data.utility, data.zip, data.roof);
  const coverage = Math.round(estimate.coverage * 100);
  const firstName = data.firstName || 'there';

  // The prepaid lease is for homeowners putting a first system on their own house
  const leaseFits =
    data.buildingType !== 'Commercial' &&
    data.ownership !== 'No' &&
    data.isOwner !== false &&
    data.hasSolar !== 'Yes' &&
    data.homeType !== 'Condo' &&
    data.homeType !== 'Mobile Home';
  const main = leaseFits ? estimate.lease : estimate.cash;
  const sunny = leaseFits ? estimate.sunnyLease : estimate.sunnyCash;

  const { longRun, longRunLowGrowth } = estimate;
  const swapPayment = monthlyPayment(estimate.cash.price, BILL_SWAP.aprPercent, BILL_SWAP.years);
  const matchPayment = estimate.monthlyBill * estimate.coverage;
  const matchYears = billMatchYears(main.price, matchPayment, RATE_GROWTH, BILL_MATCH.aprPercent);

  // Things about this home that the estimate leaves out
  const notes: string[] = [];
  if (data.monthlyBill >= 600) notes.push('This uses a $600 monthly bill. If yours is higher, your system would be bigger.');
  if (coverage < 98) notes.push(`Your roof looks like it fits about ${estimate.panels} panels, enough for about ${coverage}% of your power. Panels on the ground could cover the rest.`);
  if (estimate.panels < 10) notes.push('This is a small system, and small jobs cost more per panel. Call us first and we\'ll tell you if it\'s worth doing.');
  if (data.hasSolar === 'Yes') notes.push('You already have panels, so adding more is likely to look different from this.');
  if (data.buildingType === 'Commercial') notes.push('These are home prices. Businesses pay different rates and may have other incentives.');
  if (data.ownership === 'No' || !data.isOwner) notes.push('Solar needs the owner\'s approval, so talk to them before you plan on this.');
  if (data.homeType === 'Condo' || data.homeType === 'Mobile Home') notes.push('Condos and mobile homes often can\'t take roof panels. We\'d check that first.');
  if (data.systemType === 'Solar with battery storage') notes.push('This price is for solar only. A battery is extra.');
  if (data.roofType === 'Ground mount') notes.push('These are roof prices. A ground mount usually costs more.');
  if (data.roofRepairs === 'Need to re-roof' || data.roofRepairs === 'Minor repairs') notes.push('Roof work isn\'t in this price.');

  return (
    <div className="step-enter space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-3">
          <svg viewBox="0 0 24 24" fill="none" className="w-8 h-8 text-green-500" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900">
          Thanks, {firstName}!
        </h2>
        <p className="text-gray-500 mt-1 text-sm">
          Here is your solar estimate{data.address ? ` for ${data.address}` : ''}.
        </p>
      </div>

      {data.roof && <RoofVerdict roof={data.roof} />}

      {/* 30 years of utility power against buying solar with cash */}
      <div className="rounded-xl border border-gray-200 p-4 space-y-3">
        <h3 className="font-bold text-gray-900 text-center">Cost of power over {LONG_RUN_YEARS} years</h3>
        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="rounded-lg bg-gray-100 px-2 py-4">
            <p className="text-sm font-semibold text-gray-700">
              {estimate.utilityLabel === 'your utility' ? 'Your utility' : estimate.utilityLabel}
            </p>
            <p className="text-2xl font-black text-gray-900">{formatCurrency(longRun.utilityPower)}*</p>
          </div>
          <div className="rounded-lg bg-green-50 px-2 py-4">
            <p className="text-sm font-semibold text-gray-700">Solar, paid in cash</p>
            <p className="text-2xl font-black text-green-600">{formatCurrency(estimate.cash.price)}*</p>
            {/* Too big to leave in the footnote when the roof only covers part of the home */}
            {coverage < 98 && (
              <p className="mt-1 text-sm font-semibold text-gray-700">
                plus {formatCurrency(longRun.powerStillBought)} for the power your roof can&apos;t cover
              </p>
            )}
          </div>
        </div>
        <p className="text-xs text-gray-500 leading-relaxed">
          * With either option, you still pay {estimate.utilityLabel} roughly {formatCurrency(estimate.connectionFee)} a month as your
          connection fee.{' '}
          {coverage >= 98 && (
            <>
              Panels also make a little less each year, so with solar you&apos;d still buy about{' '}
              {formatCurrency(longRun.powerStillBought)} of power from {estimate.utilityLabel} over the {LONG_RUN_YEARS} years.
            </>
          )}
        </p>
        <p className="text-xs text-gray-500 leading-relaxed">
          These are estimates. They assume electric rates rise {formatRateGrowth()} a year. At {LOW_RATE_GROWTH * 100}% a year, the{' '}
          {estimate.utilityLabel === 'your utility' ? 'utility' : estimate.utilityLabel} figure would be about{' '}
          {formatCurrency(longRunLowGrowth.utilityPower)}. Solar repairs aren&apos;t included.
        </p>
      </div>

      <p className="text-center text-sm text-gray-700">
        Estimated system: <b>{estimate.systemKw.toFixed(1)} kW</b>, about {estimate.panels} panels. First-year savings on your
        bill: about <b>{formatCurrency(estimate.firstYearSavings)}</b>.
      </p>

      {/* Ways to pay */}
      <div className="space-y-3">
        <h3 className="font-bold text-gray-900">Ways to pay for it</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
            <h4 className="font-bold text-gray-800">Cash</h4>
            <p className="text-2xl font-black text-gray-900">about {formatCurrency(estimate.cash.price)}</p>
            <p className="text-sm text-gray-600">Paid back in about {estimate.cash.paybackYears} years.</p>
          </div>
          {leaseFits && (
            <div className="rounded-xl border border-green-200 bg-green-50 p-4">
              <h4 className="font-bold text-gray-800">Prepaid lease</h4>
              <p className="text-2xl font-black text-green-700">about {formatCurrency(estimate.lease.price)}</p>
              <p className="text-sm text-gray-600">Paid back in about {estimate.lease.paybackYears} years.</p>
            </div>
          )}
          {showOffer(BILL_SWAP) && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
              <h4 className="font-bold text-gray-800">Bill swap{!BILL_SWAP.final && <ExampleTerms />}</h4>
              <p className="text-2xl font-black text-blue-700">about {formatCurrency(swapPayment)} a month</p>
              <p className="text-sm text-gray-600">
                A loan payment in place of {coverage < 98 ? 'part' : 'most'} of your {formatCurrency(estimate.monthlyBill)} bill. You&apos;d still pay{' '}
                {estimate.utilityLabel} about {formatCurrency(estimate.billAfterSolar)} a month.
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {BILL_SWAP.years * 12} payments at {BILL_SWAP.aprPercent}% APR with nothing down, about{' '}
                {formatCurrency(Math.round((swapPayment * BILL_SWAP.years * 12) / 100) * 100)} in total. You need to be approved.
              </p>
            </div>
          )}
          {showOffer(BILL_MATCH) && matchYears !== null && (
            <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
              <h4 className="font-bold text-gray-800">Bill match{!BILL_MATCH.final && <ExampleTerms />}</h4>
              <p className="text-2xl font-black text-orange-600">paid off in about {matchYears.toFixed(1)} years</p>
              <p className="text-sm text-gray-600">
                Pay toward solar {coverage < 98 ? 'the part of your bill it covers' : <>what you&apos;d have paid {estimate.utilityLabel}</>}:{' '}
                {formatCurrency(matchPayment)} a month now, going up {formatRateGrowth()} a year.
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Based on the {leaseFits ? 'prepaid lease' : 'cash'} price{' '}
                {BILL_MATCH.aprPercent === 0 ? 'with no interest' : `at ${BILL_MATCH.aprPercent}% APR`}.{' '}
                What you&apos;d still pay{' '}
                {estimate.utilityLabel}, about {formatCurrency(estimate.billAfterSolar)} a month, is on top.
              </p>
            </div>
          )}
        </div>
      </div>

      {!data.roof && (<p className="text-sm text-gray-700">
        <b>Sunny, south-facing roof?</b> You&apos;d need fewer panels. {leaseFits ? 'The prepaid lease' : 'The cash price'} would be
        about {formatCurrency(sunny.price)}, paid back in about {sunny.paybackYears} years.
      </p>)}

      {leaseFits && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-gray-700 space-y-2">
          <h3 className="font-bold text-gray-800">How the prepaid lease works</h3>
          <p>
            The federal tax credit for homeowners has ended. A leasing company can still claim a business credit and takes
            about {Math.round(LEASE_DISCOUNT * 100)}% off for you. You don&apos;t claim a credit yourself. The lease needs US-made equipment that
            costs more, so the price above is after both.
          </p>
          <p>
            The leasing company owns the system for about five years, then it becomes yours. You need to be approved, the
            equipment has to qualify, and under current rules the system has to be running by the end of 2027.
          </p>
        </div>
      )}

      {notes.length > 0 && (
        <ul className="rounded-xl border border-orange-200 bg-orange-50 p-4 space-y-2 text-sm text-gray-700">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}

      <p className="text-xs text-gray-500 leading-relaxed">
        {data.roof ? 'We used the sun on your own roof' : 'We assume a typical Maine roof'} and electric rates that rise{' '}
        {formatRateGrowth()} a year. The Maine average was
        6.4% a year from 2016 to 2025. If rates rise
        less, payback takes longer. Payback years don&apos;t include loan interest. {!data.roof && 'Shade and the direction your roof faces can change it a lot. '}See{' '}
        <a href="/accuracy" target="_blank" className="underline">how we work it out</a>. It is an estimate, not a quote.
      </p>

      {/* What happens next */}
      <div className="rounded-xl bg-gray-50 border border-gray-100 p-4">
        <h3 className="font-bold text-gray-800 mb-3">What happens next?</h3>
        <ol className="space-y-3">
          {[
            {
              n: 1,
              text: data.leadSaved
                ? `Someone from ${BRAND.company} will get in touch to go over your estimate.`
                : `We couldn't save your details just now. Please call us at ${BRAND.phone} and we'll go over your estimate.`,
            },
            { n: 2, text: 'We check your roof and shade, then give you an exact price.' },
            { n: 3, text: 'You decide. There is no obligation.' },
          ].map(({ n, text }) => (
            <li key={n} className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center mt-0.5">
                {n}
              </span>
              <p className="text-sm text-gray-600">{text}</p>
            </li>
          ))}
        </ol>
      </div>

      {/* CTA */}
      <div className="text-center">
        <a
          href={`tel:${BRAND.phone}`}
          className="btn-primary inline-flex items-center gap-2 text-base px-8 py-3"
        >
          <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
          </svg>
          Call {BRAND.phone}
        </a>
      </div>
    </div>
  );
}
