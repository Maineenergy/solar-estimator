'use client';

import { useCalculator } from '@/context/CalculatorContext';
import { BRAND } from '@/lib/calculator-config';
import { estimateMaineSolar, formatCurrency, LONG_RUN_YEARS } from '@/lib/estimate';
import EstimateDetails, { DetailsStar } from '../EstimateDetails';
import PaymentPrograms from '../PaymentPrograms';

/** A roof has to beat the average by at least this much to get the good news line */
const CLEAR_DIFFERENCE = 0.05;

export default function ResultsStep() {
  const { data } = useCalculator();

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
        <h3 className="text-2xl font-bold text-gray-900">Get your exact price</h3>
        {!data.leadSaved && <p className="mt-2 text-gray-700">We couldn&apos;t save your details just now, so please call us.</p>}
        <a href={`tel:${BRAND.phone}`} className="btn-primary mt-4 !inline-flex px-10 py-4 text-lg">
          Call {BRAND.phone}
        </a>
      </div>

      <EstimateDetails estimate={estimate} leaseFits={leaseFits} roof={data.roof} notes={notes} />
    </div>
  );
}
