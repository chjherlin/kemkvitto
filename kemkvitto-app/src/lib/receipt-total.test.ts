import assert from "node:assert/strict";
import test from "node:test";
import { renderMailHtml, type RenderMailInput } from "./email-template.ts";
import { brandTheme } from "./brand.ts";
import { examplePrices } from "./laundry-defaults.ts";
import {
  amountToStore,
  hasUnitPrice,
  omitsTotal,
  priceFromField,
} from "./receipt-total.ts";

const priced = [
  { qty: 1, unitPrice: 80 },
  { qty: 2, unitPrice: 150 },
];

test("a new laundry prices exactly four garments and no services", () => {
  const prices = examplePrices("SE");
  assert.deepEqual(Object.keys(prices).sort(), ["Byxor", "Klänning", "Kostym", "Skjorta"]);
  assert.equal(prices.Skjorta, 80);
  assert.equal(prices.Byxor, 150);
  assert.equal(prices.Kostym, 350);
  assert.equal(prices.Klänning, 250);
  for (const name of ["Pressning", "Stärkning", "Vikning", "Express", "5 Skjortor galge", "10 Skjortor vikta", "Kavaj"]) {
    assert.equal(prices[name], undefined, name);
  }
  assert.equal(examplePrices("NO").Skjorta, 90);
  assert.equal(examplePrices("GB").Kostym, 26);
});

test("a button without a price shows no amount", () => {
  assert.equal(hasUnitPrice(0), false);
  assert.equal(hasUnitPrice(undefined), false);
  assert.equal(hasUnitPrice(null), false);
  assert.equal(hasUnitPrice(80), true);
});

test("the total shows only when every line has a price", () => {
  assert.equal(omitsTotal(priced), false);
  assert.equal(amountToStore(priced), 38000);
  assert.equal(omitsTotal([...priced, { qty: 1, unitPrice: 0 }]), true);
  assert.equal(amountToStore([...priced, { qty: 3, unitPrice: 0 }]), 0);
  assert.equal(omitsTotal([{ qty: 1, unitPrice: 0 }]), true);
  assert.equal(omitsTotal([]), false);
});

test("the email says the laundry sets the total when a line has no price", () => {
  const theme = brandTheme("#82c58a");
  const base: RenderMailInput = {
    kind: "receipt",
    locale: "sv",
    businessName: "Ert tvätteri",
    receiptNumber: "0008",
    customerEmail: "kund@example.com",
    readyDate: "2026-12-07",
    lines: [
      { name: "Skjorta", qty: 1, unitPrice: 80 },
      { name: "Annat/Special", qty: 1, unitPrice: 0, hidePrice: true },
    ],
    total: 0,
    showPrices: true,
    omitTotal: true,
    services: [{ key: "pressning", qty: 3, unitPrice: 0 }],
    theme: {
      brand: theme.brand,
      onBrand: theme.onBrand,
      tint: theme.tint,
      ink: "#1c1917",
      muted: "#797470",
      footer: "rgb(200,200,200)",
      card: "#ffffff",
    },
    logoSrc: "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
    formatMoney: (amount: number) => `${amount} kr`,
  };
  const html = renderMailHtml(base);
  assert.match(html, /Totalpris anges av tvätteriet/);
  assert.match(html, /Pressning × 3/);
  assert.match(html, /80 kr/);
  assert.doesNotMatch(html, /(^|[^0-9])0 kr/);
  assert.doesNotMatch(html, />Totalt</);

  const full = renderMailHtml({
    ...base,
    omitTotal: false,
    total: 80,
    lines: [{ name: "Skjorta", qty: 1, unitPrice: 80 }],
    services: [],
  });
  assert.match(full, />Totalt</);
  assert.match(full, /80 kr/);
  assert.doesNotMatch(full, /Totalpris anges av tvätteriet/);
});

test("an empty price field is stored as no price, and an older 0 still means no price", () => {
  assert.equal(priceFromField(""), undefined);
  assert.equal(priceFromField("  "), undefined);
  assert.equal(priceFromField("0"), undefined);
  assert.equal(priceFromField("0,0"), undefined);
  assert.equal(priceFromField("-5"), undefined);
  assert.equal(priceFromField("80"), 80);
  assert.equal(priceFromField("12,5"), 12.5);
  assert.equal(hasUnitPrice(0), false);
  assert.equal(hasUnitPrice(priceFromField("0") ?? 0), false);
});
