import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_BRAND, INK_DARK, INK_LIGHT, PALETTE, brandTheme, tint } from "./brand.ts";
import { renderMailHtml, type MailLocale } from "./email-template.ts";
import { examplePrices, formatLaundryMoney } from "./laundry-defaults.ts";

const phrase: Record<string, string> = {
  sv: "Totalpris anges av tvätteriet",
  en: "The total is set by the laundry",
  da: "Totalprisen angives af vaskeriet",
  no: "Totalprisen angis av vaskeriet",
};

function sample(locale: MailLocale): string {
  const theme = brandTheme(DEFAULT_BRAND);
  const grey = PALETTE.find((color) => color.id === "grey")!.hex;
  const prices = examplePrices("SE");
  return renderMailHtml({
    kind: "receipt",
    locale,
    businessName: "Ert tvätteri",
    receiptNumber: "0042",
    customerEmail: "kund@example.com",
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
    logoSrc: "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
    formatMoney: (amount) => formatLaundryMoney(amount, "SE"),
  });
}

test("the sample email renders in all four languages without a network address", () => {
  for (const locale of ["sv", "en", "da", "no"] as const) {
    const html = sample(locale);
    assert.ok(html.length > 200, locale);
    assert.match(html, new RegExp(phrase[locale]), locale);
    assert.match(html, /Pressning|Pressing|Presning/, locale);
    assert.match(html, /2026-12-07/);
    assert.doesNotMatch(html, /https?:\/\//, locale);
    assert.doesNotMatch(html, /(^|[^0-9])0 kr/, locale);
  }
});
