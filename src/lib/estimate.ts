/**
 * Maine solar estimate.
 *
 * Checked Dec 22, 2026. Update when CMP or Versant rates change.
 * - CMP delivery: July 2026 tariff. Versant delivery: State of Maine rate table, July 2026.
 * - Supply: 2027 standard offer.
 * - Price per watt: Maine Energy Experts' own 2026 installs without large extras.
 * - Tax credit: none. The homeowner credit ended for installs finished after Dec 31, 2025.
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
const OTHER: UtilityRate = { label: 'electric', fixed: 20, included: 0, delivery: 0.12, supply: 0.1363 };

/** Assumed kWh per year from 1 kW on a typical Maine roof. A sunny south roof makes about 1,250. */
const KWH_PER_KW = 1100;
const PANEL_KW = 0.44;
/** Assumed yearly drop in panel output */
const PANEL_AGING = 0.005;
/** Assumed yearly rate increase. Maine averaged 6.4% from 2016 to 2025. */
export const RATE_GROWTH = 0.03;

/** [system kW, dollars per watt] */
const PRICE_LOW: [number, number][] = [[4, 2.95], [6.5, 2.8], [9, 2.8], [12, 2.65]];
const PRICE_HIGH: [number, number][] = [[4, 3.55], [6.5, 3.25], [9, 3.25], [12, 3.1]];

export function isMaineZip(zip: string): boolean {
  return /^(039|04\d)\d{2}$/.test(zip);
}

export function getUtilityRate(utilityId: string, zip: string): UtilityRate {
  if (utilityId === 'Central Maine Power') return CMP;
  if (utilityId === 'Versant Power') return zip.startsWith('047') ? VERSANT_NORTH : VERSANT_BANGOR;
  return OTHER;
}

function interpolate(points: [number, number][], x: number): number {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    if (x < x1) {
      const [x0, y0] = points[i - 1];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return points[points.length - 1][1];
}

function yearsToPayBack(cost: number, firstYearSavings: number, growth: number): number {
  let saved = 0;
  for (let year = 0; year < 40; year++) {
    const thisYear = firstYearSavings * (1 + growth) ** year * (1 - PANEL_AGING * year);
    if (saved + thisYear >= cost) return year + (cost - saved) / thisYear;
    saved += thisYear;
  }
  return 40;
}

export interface MaineEstimate {
  utilityLabel: string;
  systemKw: number;
  panels: number;
  priceLow: number;
  priceHigh: number;
  firstYearSavings: number;
  billAfterSolar: number;
  paybackLow: number;
  paybackHigh: number;
}

const toHundred = (n: number) => Math.round(n / 100) * 100;

export function estimateMaineSolar(monthlyBill: number, utilityId: string, zip: string): MaineEstimate {
  const rate = getUtilityRate(utilityId, zip);
  const bill = Math.max(monthlyBill, rate.fixed + 10);

  let kwhPerMonth =
    (bill - rate.fixed + rate.included * rate.delivery) / (rate.delivery + rate.supply);
  if (kwhPerMonth < rate.included) kwhPerMonth = (bill - rate.fixed) / rate.supply;

  const panels = Math.max(1, Math.ceil((kwhPerMonth * 12) / KWH_PER_KW / PANEL_KW));
  const systemKw = panels * PANEL_KW;
  const priceLow = interpolate(PRICE_LOW, systemKw) * systemKw * 1000;
  const priceHigh = interpolate(PRICE_HIGH, systemKw) * systemKw * 1000;
  const firstYearSavings = (bill - rate.fixed) * 12;

  return {
    utilityLabel: rate.label,
    systemKw: Math.round(systemKw * 10) / 10,
    panels,
    priceLow: toHundred(priceLow),
    priceHigh: toHundred(priceHigh),
    firstYearSavings: toHundred(firstYearSavings),
    billAfterSolar: Math.round(rate.fixed),
    paybackLow: Math.round(yearsToPayBack(priceLow, firstYearSavings, RATE_GROWTH)),
    paybackHigh: Math.round(yearsToPayBack(priceHigh, firstYearSavings, RATE_GROWTH)),
  };
}

export function formatCurrency(value: number): string {
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}
