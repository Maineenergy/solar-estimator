import type { Metadata } from 'next';
import { BRAND } from '@/lib/calculator-config';

/** The ad tag only loads when its ID is set. See lib/track.ts. */
const ADS_ON = Boolean(process.env.NEXT_PUBLIC_GOOGLE_ADS_ID);

export const metadata: Metadata = { title: `Privacy policy | ${BRAND.name}` };

export default function Page() {
  return (
    <div className="max-w-3xl mx-auto px-4 pt-24 pb-16 text-gray-700 leading-relaxed space-y-4">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">Privacy policy</h1>
      <p>
        {BRAND.company} runs {BRAND.name}. This page says what we collect and what we do with it.
      </p>
      <h2 className="text-xl font-bold text-gray-900 pt-4">What we collect</h2>
      <ul className="list-disc pl-5 space-y-2">
        <li>Your zip code, utility, bill, address, roof location on the map and answers about your home.</li>
        <li>Your name, email and phone number.</li>
        <li>Whether you agreed to texts and calls, and when.</li>
        <li>Which ad you clicked, if you came from one.</li>
        <li>Which steps of the calculator you reached. If you give us your email, we save your answers from then on, even if you don&apos;t finish.</li>
      </ul>
      <h2 className="text-xl font-bold text-gray-900 pt-4">What we use it for</h2>
      <p>
        We use it to work out your estimate, contact you about solar and see which ads work. We only send marketing texts if you tick the box for them.
      </p>
      <h2 className="text-xl font-bold text-gray-900 pt-4">Who else handles it</h2>
      <ul className="list-disc pl-5 space-y-2">
        <li>GoHighLevel stores our customer records.</li>
        <li>Google shows the map, finds your address and tells us how much sun your roof gets. If you came from a Google ad, we may tell Google that you filled in the form.</li>
        <li>Vercel hosts this website.</li>
      </ul>
      <p>
        We don&apos;t sell your details.
      </p>
      {ADS_ON && (
        <>
          <h2 className="text-xl font-bold text-gray-900 pt-4">Ads and cookies</h2>
          <p>
            We use Google&apos;s ad tag to see which steps of the calculator people reach, and to show our ads to people who visited. Google
            and other companies show our ads on sites across the internet. They use cookies and similar device IDs to do that, based on past
            visits to this site.
          </p>
          <p>We tell Google which step you reached. We don&apos;t send Google&apos;s ad tag your name, email, phone number, address or bill.</p>
          <p>
            To opt out of personalized ads from Google, visit <a href="https://adssettings.google.com" className="underline">Google&apos;s Ads
            Settings</a>. If your browser sends the Global Privacy Control signal, we don&apos;t load the ad tag at all.
          </p>
        </>
      )}
      <h2 className="text-xl font-bold text-gray-900 pt-4">Your choices</h2>
      <p>
        Reply STOP to any text to end them. To see, correct or delete your details, email {BRAND.email} or call {BRAND.phone}.
      </p>
    </div>
  );
}
