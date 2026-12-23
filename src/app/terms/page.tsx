import type { Metadata } from 'next';
import { BRAND } from '@/lib/calculator-config';

export const metadata: Metadata = { title: `Terms | ${BRAND.name}` };

export default function Page() {
  return (
    <div className="max-w-3xl mx-auto px-4 pt-24 pb-16 text-gray-700 leading-relaxed space-y-4">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">Terms</h1>
      <p>
        {BRAND.name} is run by {BRAND.company}. By using it, you agree to these terms.
      </p>
      <ul className="list-disc pl-5 space-y-2">
        <li>The numbers are estimates. They are not a quote, an offer or a promise of savings.</li>
        <li>Your real price depends on your roof, shade, wiring, utility and the equipment you choose.</li>
        <li>This site doesn&apos;t give tax, legal or financial advice.</li>
        <li>Please only enter details for a property you own or have permission to ask about.</li>
        <li>Filling in the form doesn&apos;t commit you to buying anything.</li>
        <li>
          The map, address search and roof sun data come from Google. Using them is covered by the{' '}
          <a href="https://maps.google.com/help/terms_maps/" className="underline">Google Maps terms</a> and{' '}
          <a href="https://policies.google.com/privacy" className="underline">Google&apos;s privacy policy</a>.
        </li>
      </ul>
      <p>
        Questions? Email {BRAND.email} or call {BRAND.phone}.
      </p>
    </div>
  );
}
