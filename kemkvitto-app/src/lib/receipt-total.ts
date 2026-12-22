/** A stored 0 and a missing price both mean "no price". A positive amount is a price. */
export function hasUnitPrice(amount: number | null | undefined): boolean {
  return typeof amount === "number" && Number.isFinite(amount) && amount > 0;
}

export interface TotalLine {
  qty: number;
  unitPrice: number;
}

/**
 * The total is omitted when any chosen line has no price, including
 * Annat/Special. An empty order is not that case.
 */
export function omitsTotal(lines: TotalLine[]): boolean {
  if (lines.length === 0) return false;
  return lines.some((line) => line.qty > 0 && !hasUnitPrice(line.unitPrice));
}

export function pricedSum(lines: TotalLine[]): number {
  return lines.reduce((sum, line) => {
    if (!hasUnitPrice(line.unitPrice)) return sum;
    return sum + line.qty * line.unitPrice;
  }, 0);
}

/**
 * Minor units (öre) to store. 0 is the existing empty value on amount_total.
 * A partial sum is not stored, because it would look like the whole price.
 */
export function amountToStore(lines: TotalLine[]): number {
  if (omitsTotal(lines)) return 0;
  return Math.round(pricedSum(lines) * 100);
}

/** Empty, 0 and junk mean "no price" and are not stored. Older stored 0s stay 0 until edited. */
export function priceFromField(value: string): number | undefined {
  const trimmed = value.trim().replace(",", ".");
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  return num;
}
