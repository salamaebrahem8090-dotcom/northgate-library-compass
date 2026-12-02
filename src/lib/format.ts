export const CURRENCY = "EGP";

export function formatMoney(amount: number): string {
  return `${CURRENCY} ${amount.toFixed(2)}`;
}
