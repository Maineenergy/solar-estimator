import type { Metadata } from 'next';
import { BRAND } from '@/lib/calculator-config';
import { AVERAGE_ROOF_KWH_PER_KW, formatRateGrowth, CASH_PRICE_PER_WATT, KWH_PER_KW_SUNNY, KWH_PER_KW_TYPICAL, LEASE_DISCOUNT, LEASE_PRICE_PER_WATT } from '@/lib/estimate';

export const metadata: Metadata = { title: `How we work it out | ${BRAND.name}` };

export default function Page() {
  return (
    <div className="max-w-3xl mx-auto px-4 pt-24 pb-16 text-gray-700 leading-relaxed space-y-4">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">How we work it out</h1>
      <p>
        This is an estimate from your bill and your utility. It is not a quote. Checked December 2026.
      </p>
      <ul className="list-disc pl-5 space-y-2">
        <li><b>Electric rates:</b> CMP and Versant delivery rates from July 2026, plus the 2027 state supply rates. For other utilities we use an average, so it can be further off.</li>
        <li><b>Monthly charge:</b> solar doesn&apos;t remove your utility&apos;s fixed monthly charge, so we leave it in.</li>
        <li><b>Cash price:</b> ${CASH_PRICE_PER_WATT.toFixed(2)} per watt, {BRAND.company}&apos;s usual price. Your roof, the size of the system and extras like a new electrical panel can move it up or down.</li>
        <li><b>Prepaid lease price:</b> ${LEASE_PRICE_PER_WATT.toFixed(2)} per watt, less about {Math.round(LEASE_DISCOUNT * 100)}%. It starts higher than cash because the lease needs US-made equipment.</li>
        <li><b>Sun on your roof:</b> when Google has your roof, we use its yearly sun for the best spots, with shade from trees and buildings counted. We take off 15% for equipment losses and about 6% for snow, or 14% in Aroostook County.</li>
        <li><b>Average roof:</b> we compare yours with about {AVERAGE_ROOF_KWH_PER_KW.toLocaleString('en-US')} kWh a year per kilowatt, worked out from the National Renewable Energy Laboratory&apos;s 2016 study of Maine roofs that suit solar. Snow is left out of both sides.</li>
        <li><b>If we can&apos;t see your roof:</b> we assume {KWH_PER_KW_TYPICAL.toLocaleString('en-US')} kWh a year for each kilowatt of panels on a typical roof, and {KWH_PER_KW_SUNNY.toLocaleString('en-US')} on a sunny south-facing one. A shaded roof makes a lot less.</li>
        <li><b>Payback:</b> we assume electric rates rise {formatRateGrowth()} a year and panels lose 0.5% a year. Maine&apos;s average rose 6.4% a year from 2016 to 2025, but nobody knows what comes next. If rates rise less, payback takes longer. Loan interest, repairs and moving aren&apos;t included.</li>
        <li><b>30 years:</b> we add up the power on your electric bill for 30 years at that same increase and show it next to the price of solar paid up front. For homes that fit the prepaid lease, that&apos;s the lease price. The monthly connection fee is left out of both, because you pay it either way. We also say how much power you&apos;d still buy with solar. Nobody can know rates that far out, so we also show the total at 3% a year. Repairs aren&apos;t included.</li>
        <li><b>Homeowner tax credit:</b> none. It ended for installs finished after December 31, 2025.</li>
        <li><b>Prepaid lease:</b> the leasing company owns the system for about five years and claims a federal business credit. You get a lower price instead of a credit, and then the system becomes yours. You need to be approved, the equipment has to qualify, and under current rules the system has to be running by December 31, 2027. This isn&apos;t tax advice.</li>
      </ul>
    </div>
  );
}
