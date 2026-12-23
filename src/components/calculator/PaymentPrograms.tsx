import { formatCurrency, formatRateGrowth, MaineEstimate, RATE_GROWTH, savingsInYear, toHundred } from '@/lib/estimate';
import { billMatch, LOANS, monthlyPayment, SHOW_LOANS } from '@/lib/offers';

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
  payTodayLabel?: string;
  payToday: number;
  /** Solar payment each month at the start */
  payment: number;
  totalLabel: string;
  closing: string;
  highlight?: boolean;
  chart: Pick<ChartProps, 'payments' | 'paidOffYear' | 'onePayment' | 'label'>;
}

/** 10.56 becomes "10.5" */
const toHalf = (years: number) => `${Math.round(years * 2) / 2}`;

export default function PaymentPrograms({ estimate, leaseFits }: { estimate: MaineEstimate; leaseFits: boolean }) {
  const { utilityLabel: utility, connectionFee: fee, powerCharge, coverage } = estimate;
  const possessive = `${utility}'s`;
  const upFrontPrice = leaseFits ? estimate.lease.price : estimate.cash.price;
  const loanPrice = leaseFits && LOANS.price === 'lease' ? estimate.lease.price : estimate.cash.price;

  // Monthly amounts by year
  const years = Array.from({ length: YEARS }, (_, year) => year);
  const charges = years.map((year) => powerCharge * (1 + RATE_GROWTH) ** year);
  const savings = years.map((year) => savingsInYear(powerCharge * coverage, RATE_GROWTH, year));

  // Whole dollars that still add up to the bill
  const billNow = Math.round(powerCharge) + fee;
  const powerNow = Math.round(powerCharge);
  const coversAll = coverage >= 0.98;
  const powerLeft = coversAll ? 0 : Math.round(powerCharge * (1 - coverage));
  const stillLeft = coversAll ? `only the ${formatCurrency(fee)} is left` : `${formatCurrency(fee + powerLeft)} a month is left`;

  const programs: Program[] = [
    {
      name: 'Cash',
      headline: 'Pay once. Save the most long term.',
      payTodayLabel: leaseFits ? 'Pay today (prepaid lease)' : 'Pay today',
      payToday: upFrontPrice,
      payment: 0,
      totalLabel: 'You pay',
      closing: 'Paid off from day one.',
      chart: {
        payments: years.map(() => 0),
        onePayment: true,
        label: 'One payment at the start, then no solar payments',
      },
    },
  ];

  // Bill match: the power part of the old bill goes to solar until it's paid off
  const matchPayment = powerCharge * coverage;
  const payment = powerNow - powerLeft;
  const matchRequired = monthlyPayment(loanPrice, LOANS.matchAprPercent, LOANS.matchYears);
  const match =
    SHOW_LOANS && Math.ceil(matchRequired) <= payment
      ? billMatch(loanPrice, matchPayment, RATE_GROWTH, LOANS.matchAprPercent, LOANS.matchYears)
      : null;
  if (match) {
    programs.push({
      name: 'Bill match',
      headline: `Change nothing. Paid off in about ${toHalf(match.years)} years.`,
      payToday: 0,
      payment,
      totalLabel: 'You still pay',
      closing: `Once it's paid off, ${stillLeft}.`,
      highlight: true,
      chart: {
        payments: years.map((year) => matchPayment * (1 + RATE_GROWTH) ** year * Math.min(1, Math.max(0, match.years - year))),
        paidOffYear: match.years,
        label: `Solar payments start at ${formatCurrency(payment)} a month and end after about ${toHalf(match.years)} years`,
      },
    });
  }

  // Bill swap: a fixed loan payment
  const exactSwapPayment = monthlyPayment(loanPrice, LOANS.swapAprPercent, LOANS.swapYears);
  const swapPayment = Math.round(exactSwapPayment);
  if (SHOW_LOANS) {
    const lowerNow = swapPayment + powerLeft + fee < billNow;
    programs.push({
      name: 'Bill swap',
      headline: `${lowerNow ? 'Pay less now. ' : ''}Your solar payment never goes up.`,
      payToday: 0,
      payment: swapPayment,
      totalLabel: 'You pay',
      closing: `The ${formatCurrency(swapPayment)} is locked. After year ${LOANS.swapYears}, ${stillLeft}.`,
      chart: {
        payments: years.map((year) => (year < LOANS.swapYears ? swapPayment : 0)),
        paidOffYear: LOANS.swapYears,
        label: `A fixed solar payment of ${formatCurrency(swapPayment)} a month for ${LOANS.swapYears} years, then none`,
      },
    });
  }

  const climb = `${possessive} power charge climbs from ${formatCurrency(powerNow)} to about ${formatCurrency(charges[YEARS - 1])} a month by year ${YEARS}`;

  return (
    <section>
      <h3 className="text-xl font-bold leading-snug text-gray-900">
        {coversAll
          ? <>Solar replaces your {utility === 'your utility' ? '' : utility} power bill. It doesn&apos;t get added on top.</>
          : <>Solar replaces about {Math.round(coverage * 100)}% of your {utility === 'your utility' ? '' : utility} power bill. It doesn&apos;t get added on top.</>}
      </h3>
      <p className="mt-1.5 text-sm text-gray-600">
        You pay {utility} {formatCurrency(billNow)} a month now: {formatCurrency(powerNow)} for power and a {formatCurrency(fee)}{' '}
        connection fee. Here&apos;s what happens to it.
      </p>

      <div className={`mt-4 grid gap-3 ${programs.length === 3 ? 'md:grid-cols-3' : programs.length === 2 ? 'md:grid-cols-2' : ''}`}>
        {programs.map((program) => (
          <div
            key={program.name}
            className={`rounded-xl bg-white p-3.5 ${program.highlight ? 'border-2 border-blue-500' : 'border border-gray-200'}`}
          >
            <p className="text-sm text-gray-600">{program.name}</p>
            <h4 className="mt-0.5 mb-2.5 text-lg font-semibold leading-snug text-gray-900 md:min-h-[4.7rem] lg:min-h-[3.1rem]">{program.headline}</h4>
            <div className="mb-3 rounded-lg bg-gray-100 px-3 py-2.5">
              <p className="text-sm text-gray-600">{program.payTodayLabel ?? 'Pay today'}</p>
              <p className="text-3xl font-bold leading-tight text-gray-900">{formatCurrency(program.payToday)}</p>
            </div>
            <div className="mx-auto max-w-xs">
              <ProgramChart charges={charges} savings={savings} {...program.chart} label={`${program.chart.label}, while ${climb}`} />
            </div>
            <h5 className="mt-3 text-sm font-semibold text-gray-900">Your monthly bill</h5>
            <dl className="text-sm">
              <BillRow label={`Power from ${utility}`}>
                <s className="font-normal opacity-65">{formatCurrency(powerNow)}</s> {formatCurrency(powerLeft)}
              </BillRow>
              <BillRow label="Solar payment" solar>{formatCurrency(program.payment)}</BillRow>
              <BillRow label="Connection fee">{formatCurrency(fee)}</BillRow>
              <div className="mt-2.5 flex items-baseline justify-between border-t border-gray-300 pt-2 text-gray-600">
                <dt>{program.totalLabel}</dt>
                <dd className="text-2xl font-bold text-gray-900">{formatCurrency(powerLeft + program.payment + fee)}</dd>
              </div>
            </dl>
            <p className="mt-1.5 text-sm text-gray-600">{program.closing}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
        <span className="flex items-center gap-1.5">
          <i className="h-0.5 w-4" style={{ background: COLORS.utility }} />{utility === 'your utility' ? "Your utility's" : possessive} power charge if you do nothing
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS.solar }} />What you pay for solar
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-2.5 w-2.5 rounded-sm opacity-30" style={{ background: COLORS.kept }} />What you keep
        </span>
      </div>

      {SHOW_LOANS && (
        <p className="mt-3 text-sm leading-relaxed text-gray-900">
          {match
            ? `Bill match uses an estimated ${LOANS.matchAprPercent}% interest rate and bill swap an estimated ${LOANS.swapAprPercent}%.`
            : `Bill swap uses an estimated ${LOANS.swapAprPercent}% interest rate.`}{' '}
          We recommend getting your own loan for better rates.
          {!match && ` Bill match isn't shown because on this house it would cost more a month than you pay now.`}
        </p>
      )}

      <p className="mt-2.5 text-xs leading-relaxed text-gray-500">
        These are estimates, not a quote. They assume electric rates rise {formatRateGrowth()} a year. The connection fee is shown at
        today&apos;s price. The gap under the orange line is power you&apos;d still buy from {utility}
        {coversAll ? ' as panels make a little less each year' : ', because your roof can\'t cover all of it and panels make a little less each year'}.
        {SHOW_LOANS && (
          <>
            {' '}{match ? 'Both loans are' : 'The loan is'} on the {leaseFits && LOANS.price === 'lease' ? 'prepaid lease' : 'cash'} price of{' '}
            {formatCurrency(loanPrice)}, and you need to be approved.
            {match && (
              <>
                {' '}The bill match payoff time assumes you pay each year what {utility} would have charged. That loan runs{' '}
                {LOANS.matchYears} years.
              </>
            )}
            {' '}Bill swap is {LOANS.swapYears * 12} payments, about {formatCurrency(toHundred(exactSwapPayment * LOANS.swapYears * 12))} in total.
          </>
        )}
      </p>
    </section>
  );
}

function BillRow({ label, solar, children }: { label: string; solar?: boolean; children: React.ReactNode }) {
  return (
    <div
      className={`mt-1.5 flex items-center justify-between gap-1.5 rounded-lg p-2 leading-tight ${
        solar ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-600'
      }`}
    >
      <dt>{label}</dt>
      <dd className={`whitespace-nowrap font-semibold ${solar ? '' : 'text-gray-900'}`}>{children}</dd>
    </div>
  );
}
