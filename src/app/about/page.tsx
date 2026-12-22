import type { Metadata } from 'next';
import { BRAND } from '@/lib/calculator-config';

export const metadata: Metadata = { title: `About us | ${BRAND.name}` };

export default function Page() {
  return (
    <div className="max-w-3xl mx-auto px-4 pt-24 pb-16 text-gray-700 leading-relaxed space-y-4">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">About us</h1>
      <p>
        {BRAND.name} is a solar calculator for Maine homes. It is built and run by {BRAND.company}, a solar installer in Buxton, Maine.
      </p>
      <p>
        We sell and install solar, so we are not an independent comparison site. If you fill in the form, we are the company that contacts you.
      </p>
      <p>
        The calculator uses Maine electric rates and Maine prices, and it leaves out the homeowner tax credit that ended on December 31, 2025.
      </p>
    </div>
  );
}
