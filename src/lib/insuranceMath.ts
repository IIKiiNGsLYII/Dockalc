// Policy premium math. Dates are 'YYYY-MM-DD' strings from <input type="date">, counted in whole days (UTC, no DST drift).

const DAY_MS = 86_400_000;
const toUtc = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
};

/** Days from a to b (b − a). Negative when b is before a. */
export const daysBetween = (a: string, b: string) => Math.round((toUtc(b) - toUtc(a)) / DAY_MS);

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface CancellationResult {
  termDays: number;
  daysUsed: number;
  daysRemaining: number;
  earnedPremium: number;
  proRataRefund: number;
  penaltyAmount: number;
  refund: number;
}

/**
 * Return premium on cancellation. Pro-rata by default; penaltyPct > 0 applies a short-rate
 * penalty as a percent of the pro-rata refund (e.g. 10 = the common 90%-of-pro-rata method).
 */
export function cancellationRefund(
  premium: number,
  effective: string,
  expiration: string,
  cancel: string,
  penaltyPct = 0,
): CancellationResult {
  const termDays = Math.max(daysBetween(effective, expiration), 1);
  const daysUsed = Math.min(Math.max(daysBetween(effective, cancel), 0), termDays);
  const daysRemaining = termDays - daysUsed;
  const proRataRefund = round2((premium * daysRemaining) / termDays);
  const penaltyAmount = round2((proRataRefund * Math.min(Math.max(penaltyPct, 0), 100)) / 100);
  const refund = round2(proRataRefund - penaltyAmount);
  return { termDays, daysUsed, daysRemaining, earnedPremium: round2(premium - refund), proRataRefund, penaltyAmount, refund };
}

/** Additional (positive) or return (negative) premium for a mid-term change, pro-rated to the days left. */
export function midTermChange(oldPremium: number, newPremium: number, effective: string, expiration: string, changeDate: string) {
  const termDays = Math.max(daysBetween(effective, expiration), 1);
  const daysRemaining = Math.min(Math.max(daysBetween(changeDate, expiration), 0), termDays);
  return { termDays, daysRemaining, adjustment: round2(((newPremium - oldPremium) * daysRemaining) / termDays) };
}

/** Agency commission on a premium and how it splits between producer and agency. */
export function commissionSplit(premium: number, commissionPct: number, producerSharePct: number) {
  const commission = round2((premium * commissionPct) / 100);
  const producer = round2((commission * producerSharePct) / 100);
  return { commission, producer, agency: round2(commission - producer) };
}

/** Premium per installment for each pay plan, adding any per-installment fee. */
export function payPlans(annualPremium: number, feePerInstallment = 0) {
  const plan = (n: number) => round2(annualPremium / n + feePerInstallment);
  return {
    annual: plan(1),
    semiAnnual: plan(2),
    quarterly: plan(4),
    monthly: plan(12),
    totalMonthlyCost: round2(plan(12) * 12),
  };
}
