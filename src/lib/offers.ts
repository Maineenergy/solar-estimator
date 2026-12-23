/** Terms for bill match and bill swap, the two $0 today options on the results page. */
export const LOANS = {
  /** Stays false until the terms and the ad rules are checked. While false, both options are hidden on the live site. */
  final: false,
  /** Estimated yearly interest rate, in percent */
  aprPercent: 7.25,
  /** Bill swap length. Bill match runs until it's paid off. */
  swapYears: 20,
  /** Which price is borrowed: 'lease' for the prepaid lease price, 'cash' for the regular cash price */
  price: 'lease' as 'lease' | 'cash',
};

/** Vercel sets SITE_ENV to production only on the live site */
export const SHOW_LOANS = LOANS.final || process.env.SITE_ENV !== 'production';

/** Equal monthly payment that clears a loan */
export function monthlyPayment(amount: number, aprPercent: number, years: number): number {
  const months = years * 12;
  const rate = aprPercent / 1200;
  return rate === 0 ? amount / months : (amount * rate) / (1 - (1 + rate) ** -months);
}

/**
 * Clears `amount` by paying `monthlyPower` toward it, with the payment going up once a year as the electric
 * rate would have. Null when it takes more than 30 years.
 */
export function billMatch(
  amount: number, monthlyPower: number, growth: number, aprPercent: number
): { years: number; totalPaid: number } | null {
  let owed = amount;
  let totalPaid = 0;
  for (let month = 0; month < 360; month++) {
    owed *= 1 + aprPercent / 1200;
    const payment = monthlyPower * (1 + growth) ** Math.floor(month / 12);
    if (payment >= owed) return { years: (month + owed / payment) / 12, totalPaid: totalPaid + owed };
    owed -= payment;
    totalPaid += payment;
  }
  return null;
}
