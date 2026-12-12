import { DEFAULT_BRAND, INK_DARK, INK_LIGHT, PALETTE, brandTheme, tint } from "./brand";
import { renderMailHtml, type MailLocale } from "./email-template";
import { examplePrices, formatLaundryMoney } from "./laundry-defaults";

/** A tiny local mark. The sample iframe must not request the live logo. */
const SAMPLE_LOGO =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="88" height="22"><text x="0" y="16" font-family="sans-serif" font-size="14" font-weight="700">kemkvitto</text></svg>'
  );

/**
 * Example customer mail for the guide. renderMailHtml is a pure function:
 * example data only, no secrets and no network.
 */
export function guideSampleHtml(locale: MailLocale, brandColor = DEFAULT_BRAND): string {
  const theme = brandTheme(brandColor || DEFAULT_BRAND);
  const grey = PALETTE.find((color) => color.id === "grey")!.hex;
  const prices = examplePrices("SE");
  return renderMailHtml({
    kind: "receipt",
    locale,
    businessName: "Ert tvätteri",
    receiptNumber: "0042",
    customerName: "Anna Exempel",
    customerEmail: "kund@example.com",
    dropOffDate: "2026-12-02",
    readyDate: "2026-12-07",
    lines: [
      { name: "Skjorta", qty: 2, unitPrice: prices.Skjorta },
      { name: "Kostym", qty: 1, unitPrice: prices.Kostym },
    ],
    services: [{ key: "pressning", qty: 3, unitPrice: 0 }],
    total: 0,
    showPrices: true,
    omitTotal: true,
    theme: {
      brand: theme.brand,
      onBrand: theme.onBrand,
      tint: theme.tint,
      ink: INK_DARK,
      muted: brandTheme(grey).bar,
      footer: tint(grey),
      card: INK_LIGHT,
    },
    logoSrc: SAMPLE_LOGO,
    formatMoney: (amount) => formatLaundryMoney(amount, "SE"),
  });
}
