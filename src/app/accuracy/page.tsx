import type { Metadata } from 'next';
import { BRAND } from '@/lib/calculator-config';
import { RATE_GROWTH } from '@/lib/estimate';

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
        <li><b>Price:</b> $2.65 to $3.55 per watt, from {BRAND.company}&apos;s own 2026 installs without large extras. Bigger systems cost less per watt.</li>
        <li><b>Sun:</b> we assume 1,100 kWh a year for each kilowatt of panels. A sunny south roof makes more, and a shaded one makes a lot less.</li>
        <li><b>Payback:</b> we assume rates rise {RATE_GROWTH * 100}% a year and panels lose 0.5% a year. Loan interest, repairs and moving aren&apos;t included.</li>
        <li><b>Tax credit:</b> none. The homeowner credit ended for installs finished after December 31, 2025.</li>
      </ul>
    </div>
  );
}
