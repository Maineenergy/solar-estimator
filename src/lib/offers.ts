/** Terms for bill match and bill swap, the two $0 today options on the results page. */
export const LOANS = {
  /** Stays false until the terms and the ad rules are checked. While false, both options are hidden on the live site. */
  final: false,
  /**
   * Bill match: estimated yearly interest rate in percent, and the loan's length. The customer can pay extra to finish
   * early. The option only works when the required payment is below what they'd pay the utility for that power.
   */
  matchAprPercent: 6.5,
  matchYears: 15,
  /** Bill swap: estimated yearly interest rate in percent, and the loan's length */
  swapAprPercent: 7.25,
  swapYears: 20,
  /** Which price is borrowed: 'lease' for the prepaid lease price, 'cash' for the regular cash price */
  price: 'lease' as 'lease' | 'cash',
};

/**
 * Solar renewable energy certificates: one per 1,000 kWh. Recent prices run about $30 to $40 each.
 * Before launch: confirm that the homeowner, not the leasing company, owns them under the prepaid lease.
 */
const SREC_PRICE = 40;

/** True when selling the SRECs roughly pays the utility's connection fee */
export const srecsCoverFee = (yearlyProduction: number, monthlyFee: number) =>
  (yearlyProduction / 1000) * SREC_PRICE >= monthlyFee * 12;

/** Vercel sets SITE_ENV to production only on the live site */
export const SHOW_LOANS = LOANS.final || process.env.SITE_ENV !== 'production';

/** Equal monthly payment that clears a loan */
export function monthlyPayment(amount: number, aprPercent: number, years: number): number {
  const months = years * 12;
  const rate = aprPercent / 1200;
  return rate === 0 ? amount / months : (amount * rate) / (1 - (1 + rate) ** -months);
}

/**
 * Clears `amount` by choosing to pay `monthlyPower` toward it, going up once a year as the electric rate would have.
 * Null when it isn't paid off within `maxYears`.
 */
export function billMatch(
  amount: number, monthlyPower: number, growth: number, aprPercent: number, maxYears: number
): { years: number; totalPaid: number } | null {
  let owed = amount;
  let totalPaid = 0;
  for (let month = 0; month < maxYears * 12; month++) {
    owed *= 1 + aprPercent / 1200;
    const payment = monthlyPower * (1 + growth) ** Math.floor(month / 12);
    if (payment >= owed) return { years: (month + owed / payment) / 12, totalPaid: totalPaid + owed };
    owed -= payment;
    totalPaid += payment;
  }
  return null;
}
