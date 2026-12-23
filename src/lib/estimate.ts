/**
 * Maine solar estimate.
 *
 * Checked Dec 23, 2026. Update when CMP or Versant rates change.
 * - CMP delivery: July 2026 tariff. Versant delivery: State of Maine rate table, July 2026.
 * - Supply: 2027 standard offer.
 * - Price per watt: Maine Energy Experts' usual prices, December 2026.
 * - Homeowner tax credit: none. It ended for installs finished after Dec 31, 2025 (26 USC 25D(h)).
 * - Prepaid lease: the leasing company owns the system, claims the business credit (26 USC 48E) and
 *   takes about 25% off. The system has to be running by Dec 31, 2027. The homeowner never claims a credit.
 */

export interface UtilityRate {
  label: string;
  /** Monthly charge that stays after solar, in dollars */
  fixed: number;
  /** kWh of delivery already covered by the monthly charge */
  included: number;
  /** Dollars per kWh */
  delivery: number;
  supply: number;
}

const CMP: UtilityRate = { label: 'CMP', fixed: 27.37, included: 50, delivery: 0.11959, supply: 0.1363 };
const VERSANT_BANGOR: UtilityRate = { label: 'Versant', fixed: 22.41, included: 100, delivery: 0.18, supply: 0.1355 };
const VERSANT_NORTH: UtilityRate = { label: 'Versant', fixed: 22.76, included: 100, delivery: 0.14, supply: 0.1534 };
/** Assumed. Town-owned and other small utilities differ a lot. */
const OTHER: UtilityRate = { label: 'your utility', fixed: 20, included: 0, delivery: 0.12, supply: 0.1363 };

/** Assumed kWh per year from 1 kW of panels */
export const KWH_PER_KW_TYPICAL = 1100;
export const KWH_PER_KW_SUNNY = 1250;
/**
 * What the average Maine roof suitable for solar makes per kW, before extra snow losses.
 * 4.7 TWh from 4.2 GW on small buildings: NREL TP-6A20-65298 (2016), table 3.
 */
export const AVERAGE_ROOF_KWH_PER_KW = 1120;
const PANEL_KW = 0.44;
/** Assumed yearly drop in panel output */
const PANEL_AGING = 0.005;
/** Assumed yearly rate increase. Maine averaged 6.4% from 2016 to 2025. */
export const RATE_GROWTH = 0.066;

/** Roughly what the leasing company takes off the price */
export const LEASE_DISCOUNT = 0.25;
/** Usual price per watt with standard equipment, bought outright */
export const CASH_PRICE_PER_WATT = 2.95;
/** Usual price per watt with the US-made equipment the lease needs, before the discount */
export const LEASE_PRICE_PER_WATT = 3.3;

export function isMaineZip(zip: string): boolean {
  return /^(039|04\d)\d{2}$/.test(zip);
}

export function getUtilityRate(utilityId: string, zip: string): UtilityRate {
  if (utilityId === 'Central Maine Power') return CMP;
  if (utilityId === 'Versant Power') return zip.startsWith('047') ? VERSANT_NORTH : VERSANT_BANGOR;
  return OTHER;
}

/** One roof's own sun, from Google. See lib/roof.ts. */
export interface Roof {
  /** kWh per year from 1 kW of panels in the best spots, after equipment and snow losses */
  kwhPerKw: number;
  maxPanels: number;
  /** Hours of usable sun a year in the sunniest spot */
  sunHours: number;
  /** 0.12 means 12% more power than the average Maine roof suitable for solar */
  comparedToAverage: number;
}

/** What solar takes off the electric bill in a given year, counting from 0 */
const savingsInYear = (firstYearSavings: number, growth: number, year: number) =>
  firstYearSavings * (1 + growth) ** year * (1 - PANEL_AGING * year);

function yearsToPayBack(cost: number, firstYearSavings: number, growth: number): number {
  let saved = 0;
  for (let year = 0; year < 40; year++) {
    const thisYear = savingsInYear(firstYearSavings, growth, year);
    if (saved + thisYear >= cost) return year + (cost - saved) / thisYear;
    saved += thisYear;
  }
  return 40;
}

/** A price and how long it takes to pay back. Loan interest isn't included. */
export interface PriceOption {
  price: number;
  paybackYears: number;
}

export const LONG_RUN_YEARS = 30;

/** Power costs over LONG_RUN_YEARS. The monthly connection fee is left out, because it's the same with or without solar. */
export interface LongRun {
  /** All the power the home uses, bought from the utility */
  utilityPower: number;
  /** Power still bought with solar: what the panels don't cover, which grows a little as they age */
  powerStillBought: number;
}

/** Lower rate growth shown beside the main one, so people can see how much the assumption matters */
export const LOW_RATE_GROWTH = 0.03;

export interface MaineEstimate {
  /** The bill the estimate is based on, in dollars a month */
  monthlyBill: number;
  longRun: LongRun;
  longRunLowGrowth: LongRun;
  utilityLabel: string;
  systemKw: number;
  panels: number;
  firstYearSavings: number;
  /** Monthly charge that stays with or without solar */
  connectionFee: number;
  /** Average monthly bill in the first year with solar */
  billAfterSolar: number;
  /** Share of the home's power that solar covers. Below 1 when the roof is too small. */
  coverage: number;
  /** Typical roof, bought outright */
  cash: PriceOption;
  /** Typical roof, prepaid lease price after the discount */
  lease: PriceOption;
  /** Sunny south roof, which needs fewer panels */
  sunnyCash: PriceOption;
  sunnyLease: PriceOption;
}

const toHundred = (n: number) => Math.round(n / 100) * 100;

const panelsFor = (kwhPerYear: number, kwhPerKw: number) =>
  Math.max(1, Math.ceil(kwhPerYear / kwhPerKw / PANEL_KW));

function longRun(firstYearPower: number, firstYearSavings: number, growth: number): LongRun {
  let utilityPower = 0;
  let saved = 0;
  for (let year = 0; year < LONG_RUN_YEARS; year++) {
    utilityPower += firstYearPower * (1 + growth) ** year;
    saved += savingsInYear(firstYearSavings, growth, year);
  }
  return { utilityPower: toHundred(utilityPower), powerStillBought: toHundred(utilityPower - saved) };
}

function priceOption(systemKw: number, perWatt: number, firstYearSavings: number): PriceOption {
  const price = systemKw * 1000 * perWatt;
  return {
    price: toHundred(price),
    paybackYears: Math.round(yearsToPayBack(price, firstYearSavings, RATE_GROWTH)),
  };
}

const cashOption = (kw: number, savings: number) => priceOption(kw, CASH_PRICE_PER_WATT, savings);

const leaseOption = (kw: number, savings: number) =>
  priceOption(kw, LEASE_PRICE_PER_WATT * (1 - LEASE_DISCOUNT), savings);

const usableBill = (monthlyBill: number, rate: UtilityRate) => Math.max(monthlyBill, rate.fixed + 10);

/** Power the home uses in a year, worked back from the bill */
export function yearlyUse(monthlyBill: number, utilityId: string, zip: string): number {
  const rate = getUtilityRate(utilityId, zip);
  const bill = usableBill(monthlyBill, rate);

  let kwhPerMonth =
    (bill - rate.fixed + rate.included * rate.delivery) / (rate.delivery + rate.supply);
  if (kwhPerMonth < rate.included) kwhPerMonth = (bill - rate.fixed) / rate.supply;
  return kwhPerMonth * 12;
}

/** Uses the roof's own sun when Google has it, and a typical Maine roof when it doesn't */
export function estimateMaineSolar(
  monthlyBill: number, utilityId: string, zip: string, roof: Roof | null = null
): MaineEstimate {
  const rate = getUtilityRate(utilityId, zip);
  const bill = usableBill(monthlyBill, rate);
  const kwhPerYear = yearlyUse(monthlyBill, utilityId, zip);

  const kwhPerKw = roof?.kwhPerKw ?? KWH_PER_KW_TYPICAL;
  const panels = Math.min(panelsFor(kwhPerYear, kwhPerKw), roof?.maxPanels ?? Infinity);
  const systemKw = panels * PANEL_KW;
  const coverage = Math.min(1, (systemKw * kwhPerKw) / kwhPerYear);
  const sunnyKw = panelsFor(kwhPerYear, KWH_PER_KW_SUNNY) * PANEL_KW;
  const firstYearPower = (bill - rate.fixed) * 12;
  const firstYearSavings = firstYearPower * coverage;

  return {
    monthlyBill: bill,
    longRun: longRun(firstYearPower, firstYearSavings, RATE_GROWTH),
    longRunLowGrowth: longRun(firstYearPower, firstYearSavings, LOW_RATE_GROWTH),
    utilityLabel: rate.label,
    systemKw: Math.round(systemKw * 10) / 10,
    panels,
    firstYearSavings: toHundred(firstYearSavings),
    connectionFee: Math.round(rate.fixed),
    billAfterSolar: Math.round(bill - firstYearSavings / 12),
    coverage,
    cash: cashOption(systemKw, firstYearSavings),
    lease: leaseOption(systemKw, firstYearSavings),
    sunnyCash: cashOption(sunnyKw, firstYearSavings),
    sunnyLease: leaseOption(sunnyKw, firstYearSavings),
  };
}

export function formatRateGrowth(): string {
  return `${(RATE_GROWTH * 100).toFixed(1)}%`;
}

export function formatCurrency(value: number): string {
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}
