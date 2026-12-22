"use client";

import { laundryCurrency } from "@/lib/laundry-defaults";
import { localPriceText } from "@/lib/local-price";
import { formatEur } from "@/lib/pricing";
import { useI18n } from "@/lib/i18n";

export default function LocalPrice({
  eur,
  countryCode,
  rates,
  period,
}: {
  eur: number;
  countryCode: string;
  rates: Record<string, number> | null;
  period: "month" | "year";
}) {
  const { t, locale } = useI18n();
  const currency = laundryCurrency(countryCode);
  const rate = rates?.[currency] ?? null;
  const local = localPriceText({ eur, currency, rate, locale });
  if (!local) return null;
  const line = t(period === "year" ? "price.localYear" : "price.localMonth").replace("{amount}", local);
  const note = t("price.chargedEur").replace("{amount}", formatEur(eur));
  return (
    <div className="mt-2">
      <p className="text-base font-bold">{line}</p>
      <p className="mt-1 text-base">{note}</p>
    </div>
  );
}
