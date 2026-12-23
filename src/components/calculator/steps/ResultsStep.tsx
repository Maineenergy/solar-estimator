'use client';

import { useCalculator } from '@/context/CalculatorContext';
import { BRAND } from '@/lib/calculator-config';
import { estimateMaineSolar, formatCurrency, formatRateGrowth, LEASE_DISCOUNT } from '@/lib/estimate';

export default function ResultsStep() {
  const { data } = useCalculator();

  const estimate = estimateMaineSolar(data.monthlyBill || 200, data.utility, data.zip);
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

  // Things about this home that the estimate leaves out
  const notes: string[] = [];
  if (data.monthlyBill >= 600) notes.push('This uses a $600 monthly bill. If yours is higher, your system would be bigger.');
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

      {/* Savings cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-gray-100 bg-orange-50 p-4 text-center">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">First Year Savings</p>
          <p className="text-2xl font-black text-orange-500">{formatCurrency(estimate.firstYearSavings)}</p>
          <p className="text-xs text-gray-500 mt-0.5">on your electric bill</p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-blue-50 p-4 text-center">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Estimated System Size</p>
          <p className="text-2xl font-black text-blue-600">{estimate.systemKw.toFixed(1)} kW</p>
          <p className="text-xs text-gray-500 mt-0.5">about {estimate.panels} panels</p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-green-50 p-4 text-center">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Pays For Itself In</p>
          <p className="text-2xl font-black text-green-600">about {main.paybackYears} yrs</p>
          <p className="text-xs text-gray-500 mt-0.5">{leaseFits ? 'with a prepaid lease' : 'paying cash'}</p>
        </div>
      </div>

      <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 text-center">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
          {leaseFits ? 'Estimated Price With a Prepaid Lease' : 'Estimated Cash Price'}
        </p>
        <p className="text-2xl font-black text-gray-900">about {formatCurrency(main.price)}</p>
        {leaseFits && (
          <p className="text-sm text-gray-600 mt-1">
            Buying it with cash instead: about {formatCurrency(estimate.cash.price)}, paid back in about {estimate.cash.paybackYears} years.
          </p>
        )}
        <p className="text-xs text-gray-500 mt-1">
          You would still pay the {estimate.utilityLabel} monthly charge, about {formatCurrency(estimate.billAfterSolar)}.
        </p>
      </div>

      <p className="text-sm text-gray-700">
        <b>Sunny, south-facing roof?</b> You&apos;d need fewer panels. That&apos;s about {formatCurrency(sunny.price)}, paid
        back in about {sunny.paybackYears} years.
      </p>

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
        We assume a typical Maine roof and electric rates that rise {formatRateGrowth()} a year. The Maine average was
        6.4% a year from 2016 to 2025. If rates rise
        less, payback takes longer. Loan interest isn&apos;t included. Shade and the direction your roof faces can change
        it a lot. See{' '}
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
