function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

export function clampDiscountPercent(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

/** Reduce a GST-inclusive unit price by a percentage, rounded to paise. */
export function discountedUnitPrice(listPrice: number, percent: number) {
  const pct = clampDiscountPercent(percent);
  return roundMoney(Math.max(0, listPrice) * (1 - pct / 100));
}

/** Recover the pre-discount unit price from a displayed discounted price. */
export function listUnitPriceFromDiscounted(
  discountedPrice: number,
  percent: number,
) {
  const pct = clampDiscountPercent(percent);
  if (pct >= 100) return roundMoney(Math.max(0, discountedPrice));
  return roundMoney(Math.max(0, discountedPrice) / (1 - pct / 100));
}
