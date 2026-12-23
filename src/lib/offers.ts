/**
 * Terms for the two monthly options on the results page.
 *
 * `final: false` means the numbers are examples. They show on test versions with an "Example terms" label,
 * and the whole option stays hidden on the live site until `final` is true.
 */
export const BILL_SWAP = {
  final: false,
  /** Yearly loan rate, in percent */
  aprPercent: 4.5,
  years: 20,
};

export const BILL_MATCH = {
  final: false,
  /** Yearly rate charged on what is still owed, in percent. 0 means no interest. */
  aprPercent: 0,
};

const IS_LIVE_SITE = process.env.SITE_ENV === 'production';

export const showOffer = (offer: { final: boolean }) => offer.final || !IS_LIVE_SITE;

/** Equal monthly payment that clears a loan */
export function monthlyPayment(amount: number, aprPercent: number, years: number): number {
  const months = years * 12;
  const rate = aprPercent / 1200;
  return rate === 0 ? amount / months : (amount * rate) / (1 - (1 + rate) ** -months);
}

/**
 * Years to clear `amount` by paying the old electric bill toward solar each month, with the payment going up
 * once a year as the electric bill would have. Null when it takes more than 30 years.
 */
export function billMatchYears(amount: number, monthlyBill: number, growth: number, aprPercent: number): number | null {
  let owed = amount;
  for (let month = 0; month < 360; month++) {
    owed *= 1 + aprPercent / 1200;
    const payment = monthlyBill * (1 + growth) ** Math.floor(month / 12);
    if (payment >= owed) return (month + owed / payment) / 12;
    owed -= payment;
  }
  return null;
}
