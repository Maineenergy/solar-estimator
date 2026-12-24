'use client';

import { useCalculator } from '@/context/CalculatorContext';
import { BRAND } from '@/lib/calculator-config';
import { stepNumber } from '@/lib/lead-steps';
import { furthest, saveLead } from '@/lib/save-lead';
import { estimateMaineSolar, formatCurrency, LONG_RUN_YEARS } from '@/lib/estimate';
import EstimateDetails, { DetailsStar } from '../EstimateDetails';
import PaymentPrograms from '../PaymentPrograms';

/** A roof has to beat the average by at least this much to get the good news line */
const CLEAR_DIFFERENCE = 0.05;

export default function ResultsStep() {
  const { data, setStep, updateData } = useCalculator();

  const estimate = estimateMaineSolar(data.monthlyBill || 200, data.utility, data.zip, data.roof);
  const coverage = Math.round(estimate.coverage * 100);
  const firstName = data.firstName || 'Hi';

  // The prepaid lease is for homeowners putting a first system on their own house
  const leaseFits =
    data.buildingType !== 'Commercial' &&
    data.ownership !== 'No' &&
    data.isOwner !== false &&
    data.hasSolar !== 'Yes' &&
    data.homeType !== 'Condo' &&
    data.homeType !== 'Mobile Home';
  /** What someone paying up front would pay, the same price as the Cash card */
  const upFront = leaseFits ? estimate.lease : estimate.cash;

  const { longRun } = estimate;
  const solarCost = upFront.price + (coverage < 98 ? longRun.powerStillBought : 0);
  const better = Math.round((data.roof?.comparedToAverage ?? 0) * 100);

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

  const openPriceChanges = () => {
    if (stepNumber(data.furthestStep) < stepNumber('price_changes_opened')) {
      void saveLead('price_changes_opened', data, true).then(({ ok }) => {
        if (ok) updateData({ leadSaved: true });
      });
      updateData({ furthestStep: furthest(data.furthestStep, 'price_changes_opened') });
    }
    setStep('price-changes');
  };

  return (
    <div className="step-enter space-y-12 sm:space-y-14">
      <div className="text-center">
        <h2 className="text-lg font-semibold text-gray-500">{firstName}, here&apos;s your home with solar</h2>
        {data.roof && data.roof.comparedToAverage >= CLEAR_DIFFERENCE && (
          <>
            <p className="mx-auto mt-3 max-w-2xl text-balance text-3xl font-black leading-tight text-gray-900 sm:text-4xl">
              {better >= 10 ? 'Wow, your house is really good for solar!' : 'Good news, your house is good for solar!'}
            </p>
            <p className="mt-3 text-lg font-semibold text-green-700">About {better}% better than the average Maine solar roof</p>
          </>
        )}
      </div>

      {/* 30 years of utility power against buying solar with cash */}
      <section className="text-center">
        <h3 className="text-xl font-bold text-gray-900">Cost of power over {LONG_RUN_YEARS} years</h3>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-5">
          <div className="rounded-2xl bg-gray-100 px-2 py-6 sm:py-8">
            <p className="font-semibold text-gray-700">
              {estimate.utilityLabel === 'your utility' ? 'Your utility' : estimate.utilityLabel}
            </p>
            <p className="mt-1 text-[clamp(1.1rem,6vw,1.5rem)] font-extrabold text-gray-900 sm:text-5xl">{formatCurrency(longRun.utilityPower)}</p>
          </div>
          <div className="rounded-2xl bg-green-50 px-2 py-6 sm:py-8">
            <p className="font-semibold text-gray-700">Solar</p>
            <p className="mt-1 text-[clamp(1.1rem,6vw,1.5rem)] font-extrabold text-green-600 sm:text-5xl">{formatCurrency(solarCost)}<DetailsStar /></p>
          </div>
        </div>
      </section>

      <PaymentPrograms estimate={estimate} leaseFits={leaseFits} />

      <div className="text-center">
        {!data.leadSaved && <p className="mb-4 text-gray-700">We couldn&apos;t save your details just now, so please call us.</p>}
        <button type="button" onClick={openPriceChanges} className="btn-primary mx-auto !rounded-xl px-6 py-5 text-lg !font-bold sm:px-10 sm:text-xl">
          See what could change the price
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-6 w-6 shrink-0">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </button>
        <a href={`tel:${BRAND.phone}`} className="mt-3 inline-flex min-h-[44px] items-center text-gray-600 hover:text-gray-900">
          or call {BRAND.phone}
        </a>
      </div>

      <EstimateDetails estimate={estimate} leaseFits={leaseFits} roof={data.roof} notes={notes} />
    </div>
  );
}
