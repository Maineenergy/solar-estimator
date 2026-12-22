import type { Metadata } from 'next';
import { BRAND } from '@/lib/calculator-config';

export const metadata: Metadata = { title: `Contact us | ${BRAND.name}` };

export default function Page() {
  return (
    <div className="max-w-3xl mx-auto px-4 pt-24 pb-16 text-gray-700 leading-relaxed space-y-4">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">Contact us</h1>
      <p>
        {BRAND.company}, Buxton, Maine
      </p>
      <p>
        Phone: <a className="underline" href={`tel:${BRAND.phone}`}>{BRAND.phone}</a>
      </p>
      <p>
        Email: <a className="underline" href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
      </p>
    </div>
  );
}
