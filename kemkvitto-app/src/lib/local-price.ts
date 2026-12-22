/** Display-only conversion. The charged amount stays in euro. */

const LARGE_STEP_CURRENCIES = new Set(["JPY", "KRW", "VND", "IDR", "CLP"]);

const LOCALE_TAG: Record<string, string> = {
  sv: "sv-SE",
  en: "en-GB",
  da: "da-DK",
  no: "nb-NO",
};

export const FRANKFURTER_URL = "https://api.frankfurter.dev/v1/latest?base=EUR";

export function roundLocalAmount(amount: number, currency: string): number {
  if (LARGE_STEP_CURRENCIES.has(currency)) return Math.round(amount / 5) * 5;
  return Math.round(amount);
}

export function formatLocalAmount(amount: number, currency: string, locale: string): string {
  const tag = LOCALE_TAG[locale] || "sv-SE";
  return new Intl.NumberFormat(tag, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function localAmount(eur: number, rate: number, currency: string): number {
  return roundLocalAmount(eur * rate, currency);
}

export async function fetchEurRates(
  fetcher: typeof fetch = fetch,
): Promise<Record<string, number> | null> {
  try {
    const response = await fetcher(FRANKFURTER_URL, { next: { revalidate: 86400 } } as RequestInit);
    if (!response.ok) return null;
    const body = await response.json() as { rates?: Record<string, unknown> };
    if (!body || typeof body.rates !== "object" || body.rates == null) return null;
    const rates: Record<string, number> = {};
    for (const [currency, value] of Object.entries(body.rates)) {
      if (typeof value === "number" && Number.isFinite(value) && value > 0) rates[currency] = value;
    }
    return rates;
  } catch {
    return null;
  }
}

export function localPriceText(input: {
  eur: number;
  currency: string;
  rate: number | null | undefined;
  locale: string;
}): string | null {
  if (!input.currency || input.currency === "EUR") return null;
  if (typeof input.rate !== "number" || !Number.isFinite(input.rate) || input.rate <= 0) return null;
  return formatLocalAmount(localAmount(input.eur, input.rate, input.currency), input.currency, input.locale);
}
