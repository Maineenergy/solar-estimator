import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { BRAND } from '@/lib/calculator-config';
import { CalculatorProvider } from '@/context/CalculatorContext';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: `Maine Solar Calculator: Price, Savings and Payback | ${BRAND.name}`,
  description: `Find your roof on the map and see a price range, savings and payback for solar on your Maine home. From ${BRAND.company} in Buxton.`,
  keywords: 'maine solar calculator, solar cost maine, solar panels maine, solar savings maine',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'LocalBusiness',
              name: BRAND.company,
              telephone: BRAND.phone,
              email: BRAND.email,
              address: {
                '@type': 'PostalAddress',
                addressLocality: 'Buxton',
                addressRegion: 'ME',
                postalCode: '04093',
                addressCountry: 'US',
              },
            }),
          }}
        />
      </head>
      <body className={inter.className}>
        <CalculatorProvider>
          <Header />
          <main>{children}</main>
          <Footer />
        </CalculatorProvider>
      </body>
    </html>
  );
}
