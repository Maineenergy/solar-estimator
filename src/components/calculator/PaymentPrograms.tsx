import { ReactNode } from 'react';
import { formatCurrency, LONG_RUN_YEARS, MaineEstimate, RATE_GROWTH, savingsInYear } from '@/lib/estimate';
import { LOANS, programFacts, SHOW_LOANS } from '@/lib/offers';
import { DetailsStar } from './EstimateDetails';

const YEARS = 25;
const WIDTH = 210;
const BASE = 130;
const TOP = 12;

const COLORS = { utility: '#f47230', solar: '#257de0', kept: '#00b894', axis: '#878787' };

interface ChartProps {
  /** What the utility would charge for power each month, by year */
  charges: number[];
  /** What solar takes off that charge each month, by year */
  savings: number[];
  /** What goes to solar each month, by year */
  payments: number[];
  paidOffYear?: number;
  onePayment?: boolean;
  label: string;
}

function ProgramChart({ charges, savings, payments, paidOffYear, onePayment, label }: ChartProps) {
  const step = WIDTH / YEARS;
  const scale = (BASE - TOP) / Math.max(...charges);
  const y = (value: number) => BASE - value * scale;
  const markerX = paidOffYear !== undefined && paidOffYear < YEARS ? paidOffYear * step : null;
  const markerLabelY = markerX === null ? 0 : Math.max(TOP, y(charges[Math.floor(paidOffYear!)]) - 34);

  return (
    <svg viewBox={`0 0 ${WIDTH} 158`} width="100%" role="img" aria-label={label} className="block" fontSize="12" fill="#6b7280">
      {charges.map((_, year) => {
        const paid = payments[year];
        const kept = (savings[year] - paid) * scale;
        const bar = { x: year * step + 1, width: step - 2 };
        return (
          <g key={year}>
            {kept > 1 && (
              <rect {...bar} y={y(savings[year])} height={kept - (paid ? 1.5 : 0)} fill={COLORS.kept} opacity="0.25" />
            )}
            {paid > 0 && <rect {...bar} y={y(paid)} height={paid * scale} rx="1.5" fill={COLORS.solar} />}
          </g>
        );
      })}
      {onePayment && (
        <>
          <rect x="1" y="40" width="9" height="90" rx="2" fill={COLORS.solar} />
          <text x="14" y="50">One payment</text>
        </>
      )}
      <polyline
        points={charges.map((charge, year) => `${year * step + step / 2},${y(charge)}`).join(' ')}
        fill="none" stroke={COLORS.utility} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
      />
      <line x1="0" x2={WIDTH} y1={BASE} y2={BASE} stroke={COLORS.axis} />
      {markerX !== null && (
        <>
          <line x1={markerX} x2={markerX} y1={markerLabelY + 8} y2={BASE} stroke={COLORS.axis} strokeWidth="1.5" strokeDasharray="6 4" />
          <text x={markerX} y={markerLabelY} textAnchor={markerX > WIDTH - 50 ? 'end' : 'middle'}>Paid off</text>
        </>
      )}
      <text x="0" y="148">Today</text>
      <text x={WIDTH} y="148" textAnchor="end">Year {YEARS}</text>
    </svg>
  );
}

interface Program {
  name: string;
  headline: string;
  payToday: number;
  /** Solar payment each month at the start */
  payment: number;
  /** The payoff, in the green box */
  result: { label: string; value: ReactNode };
  /** Saved over LONG_RUN_YEARS, or null when there's nothing to save */
  saved: number | null;
  highlight?: boolean;
  chart: Pick<ChartProps, 'payments' | 'paidOffYear' | 'onePayment' | 'label'>;
}

/** 9.56 becomes "9.5" */
const toHalf = (years: number) => `${Math.round(years * 2) / 2}`;

export default function PaymentPrograms({ estimate, leaseFits }: { estimate: MaineEstimate; leaseFits: boolean }) {
  const { utilityLabel: utility, connectionFee: fee, powerCharge, coverage } = estimate;
  const upFront = leaseFits ? estimate.lease : estimate.cash;
  const { coversAll, powerNow, powerLeft, billNow, match, zeroAfter, saved, ...facts } = programFacts(estimate, leaseFits);

  // Monthly amounts by year
  const years = Array.from({ length: YEARS }, (_, year) => year);
  const charges = years.map((year) => powerCharge * (1 + RATE_GROWTH) ** year);
  const savings = years.map((year) => savingsInYear(powerCharge * coverage, RATE_GROWTH, year));

  const programs: Program[] = [
    {
      name: leaseFits ? 'Cash (prepaid lease)' : 'Cash',
      headline: 'Pay once. Save the most long term.',
      payToday: upFront.price,
      payment: 0,
      result: { label: 'Pays for itself in about', value: `${upFront.paybackYears} years` },
      saved: saved.upFront,
      chart: {
        payments: years.map(() => 0),
        onePayment: true,
        label: 'One payment at the start, then no solar payments',
      },
    },
  ];

  // Bill match: the power part of the old bill goes to solar until it's paid off
  if (match) {
    const matchPayment = powerCharge * coverage;
    const payment = powerNow - powerLeft;
    programs.push({
      name: 'Bill match',
      headline: `Pay the same as you pay ${utility} now.`,
      payToday: 0,
      payment,
      result: {
        label: `After about ${toHalf(match.years)} years`,
        value: zeroAfter ? <>$0 a month<DetailsStar /></> : `${formatCurrency(fee + powerLeft)} a month`,
      },
      saved: saved.match,
      highlight: true,
      chart: {
        payments: years.map((year) => matchPayment * (1 + RATE_GROWTH) ** year * Math.min(1, Math.max(0, match.years - year))),
        paidOffYear: match.years,
        label: `Solar payments start at ${formatCurrency(payment)} a month and end after about ${toHalf(match.years)} years`,
      },
    });
  }

  // Bill swap: a fixed loan payment
  if (SHOW_LOANS) {
    const swapPayment = Math.round(facts.swapPayment);
    const lowerNow = swapPayment + powerLeft + fee < billNow;
    programs.push({
      name: 'Bill swap',
      headline: `${lowerNow ? 'Pay less now. ' : ''}Your solar payment never goes up.`,
      payToday: 0,
      payment: swapPayment,
      result: { label: 'Paid off in', value: `${LOANS.swapYears} years` },
      saved: saved.swap,
      chart: {
        payments: years.map((year) => (year < LOANS.swapYears ? swapPayment : 0)),
        paidOffYear: LOANS.swapYears,
        label: `A fixed solar payment of ${formatCurrency(swapPayment)} a month for ${LOANS.swapYears} years, then none`,
      },
    });
  }

  const known = utility === 'your utility' ? '' : utility;
  const climb = `${utility}'s power charge climbs from ${formatCurrency(powerNow)} to about ${formatCurrency(charges[YEARS - 1])} a month by year ${YEARS}`;

  return (
    <section>
      <h3 className="mx-auto max-w-2xl text-balance text-center text-2xl font-bold leading-snug text-gray-900 sm:text-3xl">
        Solar replaces {coversAll ? '' : `about ${Math.round(coverage * 100)}% of `}your {known} power bill. It doesn&apos;t get added
        on top.
      </h3>

      <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm text-gray-700">
        <span className="flex items-center gap-2">
          <i className="h-0.5 w-5" style={{ background: COLORS.utility }} />{known || 'Utility'} power without solar
        </span>
        <span className="flex items-center gap-2">
          <i className="h-3 w-3 rounded-sm" style={{ background: COLORS.solar }} />You pay for solar
        </span>
        <span className="flex items-center gap-2">
          <i className="h-3 w-3 rounded-sm opacity-30" style={{ background: COLORS.kept }} />You keep
        </span>
      </div>

      <div className={`mt-6 grid gap-6 ${programs.length === 3 ? 'md:grid-cols-3 md:gap-5' : programs.length === 2 ? 'md:grid-cols-2' : 'mx-auto max-w-md'}`}>
        {programs.map((program) => (
          <div
            key={program.name}
            className={`flex flex-col rounded-2xl bg-white p-5 ${program.highlight ? 'border-2 border-blue-500' : 'border border-gray-200'}`}
          >
            <p className="text-sm font-medium text-gray-500">{program.name}</p>
            <h4 className="mb-5 mt-1 text-xl font-bold leading-snug text-gray-900 md:min-h-[3.5rem]">{program.headline}</h4>
            <div className="grid grid-cols-[6fr_5fr] gap-2">
              <div>
                <p className="text-sm text-gray-600">Pay today</p>
                <p className="text-3xl font-bold text-gray-900">{formatCurrency(program.payToday)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Monthly bill</p>
                <p className="text-3xl font-bold text-gray-900">{formatCurrency(powerLeft + program.payment + fee)}</p>
              </div>
            </div>
            <div className="mb-6 mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-emerald-800">
              <p className="text-sm">{program.result.label}</p>
              <p className="text-3xl font-bold">{program.result.value}</p>
            </div>
            <div className="mt-auto">
              <ProgramChart charges={charges} savings={savings} {...program.chart} label={`${program.chart.label}, while ${climb}`} />
              {program.saved !== null && (
                <div className="mt-5 border-t border-gray-200 pt-4 text-center">
                  <p className="text-sm text-gray-600">Estimated savings over {LONG_RUN_YEARS} years</p>
                  <p className="text-4xl font-extrabold text-green-600 md:text-3xl lg:text-4xl">{formatCurrency(program.saved)}</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
