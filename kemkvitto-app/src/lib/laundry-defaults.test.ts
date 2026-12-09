import assert from "node:assert/strict";
import test from "node:test";
import {
  LAUNDRY_COUNTRIES,
  currencyAffix,
  currencySymbol,
  examplePrices,
  formatLaundryMoney,
  laundryCurrency,
  laundryPriceRule,
  garmentUnitPrice,
  SPECIAL_GARMENT,
  visibleGarments,
} from "./laundry-defaults.ts";

const SWEDEN = {
  Kostym: 350, Byxor: 150, Klänning: 250, Skjorta: 80,
};

const LOCKED = {
  NO: { Kostym: 385, Byxor: 165, Klänning: 275, Skjorta: 90 },
  DK: { Kostym: 245, Byxor: 105, Klänning: 175, Skjorta: 55 },
  FI: { Kostym: 30.5, Byxor: 13, Klänning: 21.5, Skjorta: 7 },
  GB: { Kostym: 26, Byxor: 11, Klänning: 18.5, Skjorta: 6 },
  US: { Kostym: 34.5, Byxor: 14.5, Klänning: 24.5, Skjorta: 8 },
  JP: { Kostym: 5442, Byxor: 2332, Klänning: 3887, Skjorta: 1244 },
  MX: { Kostym: 654, Byxor: 280, Klänning: 467, Skjorta: 150 },
  BR: { Kostym: 203.5, Byxor: 87.5, Klänning: 145.5, Skjorta: 46.5 },
  PL: { Kostym: 139, Byxor: 59.5, Klänning: 99.5, Skjorta: 32 },
  TR: { Kostym: 1735, Byxor: 744, Klänning: 1239, Skjorta: 397 },
  IN: { Kostym: 3179, Byxor: 1363, Klänning: 2271, Skjorta: 727 },
};

test("Sweden keeps the four example prices", () => {
  assert.deepEqual(examplePrices("SE"), SWEDEN);
  assert.deepEqual(examplePrices("se"), SWEDEN);
  assert.equal(formatLaundryMoney(80, "SE"), "80 kr");
  assert.equal(formatLaundryMoney(7.5, "SE"), "7,50 kr");
});

test("Norway, Denmark and Finland stay on the previous lists", () => {
  assert.deepEqual(examplePrices("NO"), LOCKED.NO);
  assert.deepEqual(examplePrices("DK"), LOCKED.DK);
  assert.deepEqual(examplePrices("FI"), LOCKED.FI);
  assert.equal(formatLaundryMoney(7, "FI"), "7 €");
  assert.equal(formatLaundryMoney(7.5, "FI"), "7,50 €");
  assert.equal(formatLaundryMoney(90, "NO"), "90 kr");
  assert.equal(formatLaundryMoney(55, "DK"), "55 kr");
});

test("every euro country shares Finland's list and the trailing euro sign", () => {
  for (const code of ["DE", "FR", "ES", "PT", "IT", "NL"]) {
    assert.equal(laundryCurrency(code), "EUR");
    assert.deepEqual(examplePrices(code), LOCKED.FI);
    assert.equal(formatLaundryMoney(7, code), "7 €");
    assert.equal(formatLaundryMoney(7.5, code), "7,50 €");
    assert.equal(laundryPriceRule(code).step, 0.5);
  }
});

test("each other sold country has its own currency, format and example list", () => {
  const expectFormat: Record<string, { currency: string; symbol: string; position: "before" | "after"; shirt: string; fraction: string }> = {
    GB: { currency: "GBP", symbol: "£", position: "before", shirt: "£6.00", fraction: "£7.50" },
    US: { currency: "USD", symbol: "$", position: "before", shirt: "$8.00", fraction: "$7.50" },
    JP: { currency: "JPY", symbol: "¥", position: "before", shirt: "¥1244", fraction: "¥8" },
    MX: { currency: "MXN", symbol: "MX$", position: "before", shirt: "MX$150.00", fraction: "MX$7.50" },
    BR: { currency: "BRL", symbol: "R$", position: "before", shirt: "R$ 46,50", fraction: "R$ 7,50" },
    PL: { currency: "PLN", symbol: "zł", position: "after", shirt: "32,00 zł", fraction: "7,50 zł" },
    TR: { currency: "TRY", symbol: "₺", position: "before", shirt: "₺397", fraction: "₺8" },
    IN: { currency: "INR", symbol: "₹", position: "before", shirt: "₹727", fraction: "₹8" },
  };
  for (const [code, expected] of Object.entries(expectFormat)) {
    assert.equal(laundryCurrency(code), expected.currency);
    assert.equal(currencySymbol(code), expected.symbol);
    assert.equal(currencyAffix(code).position, expected.position);
    assert.deepEqual(examplePrices(code), LOCKED[code as keyof typeof LOCKED]);
    assert.equal(formatLaundryMoney(examplePrices(code).Skjorta, code), expected.shirt);
    assert.equal(formatLaundryMoney(7.5, code), expected.fraction);
  }
});

test("an unknown or missing country stays on the Swedish list", () => {
  assert.equal(laundryCurrency("ZZ"), "SEK");
  assert.equal(laundryCurrency(null), "SEK");
  assert.equal(laundryCurrency(undefined), "SEK");
  assert.equal(currencySymbol("ZZ"), "kr");
  assert.deepEqual(examplePrices("ZZ"), SWEDEN);
  assert.deepEqual(examplePrices(null), SWEDEN);
  assert.equal(formatLaundryMoney(80, null), "80 kr");
});

test("the four example prices stay on the country's rounding step", () => {
  for (const code of LAUNDRY_COUNTRIES) {
    const prices = examplePrices(code);
    const step = laundryPriceRule(code).step;
    assert.deepEqual(Object.keys(prices).sort(), ["Byxor", "Klänning", "Kostym", "Skjorta"]);
    for (const amount of Object.values(prices)) {
      const units = amount / step;
      assert.ok(Math.abs(units - Math.round(units)) < 1e-6, `${code} ${amount}`);
    }
  }
  assert.equal(LAUNDRY_COUNTRIES.length, 18);
});

test("example prices are a copy, so a caller cannot change the seed", () => {
  const first = examplePrices("GB");
  first.Skjorta = 1;
  assert.equal(examplePrices("GB").Skjorta, 6);
});

test("legacy package labels stay hidden and Annat/Special is always last", () => {
  assert.deepEqual(
    visibleGarments(["Kavaj", "Skjorta ×5", "5 Skjortor"]),
    ["Kavaj", "5 Skjortor", SPECIAL_GARMENT]
  );
});

test("older receipts still show 5 Skjortor and new laundries get hanger and folded packs", () => {
  assert.ok(visibleGarments(["Kavaj", "5 Skjortor"]).includes("5 Skjortor"));
  assert.ok(visibleGarments(["Kavaj", "10 Skjortor"]).includes("10 Skjortor"));
  const fresh = visibleGarments(null);
  for (const name of ["5 Skjortor galge", "10 Skjortor galge", "5 Skjortor vikta", "10 Skjortor vikta"]) {
    assert.ok(fresh.includes(name), name);
  }
  assert.equal(fresh.includes("5 Skjortor"), false);
  assert.equal(fresh.includes("10 Skjortor"), false);
  assert.equal(fresh.at(-1), SPECIAL_GARMENT);
  assert.equal(examplePrices("SE")["5 Skjortor"], undefined);
});

test("Annat/Special is last for an older saved list and never affects the total", () => {
  const shown = visibleGarments(["Byxor", "Kavaj"]);
  assert.equal(shown.at(-1), SPECIAL_GARMENT);
  assert.equal(shown.filter((name) => name === SPECIAL_GARMENT).length, 1);
  assert.equal(garmentUnitPrice(SPECIAL_GARMENT, { [SPECIAL_GARMENT]: 80, Kavaj: 200 }), 0);
  assert.equal(garmentUnitPrice("Kavaj", { Kavaj: 200 }), 200);
  const quantities: Record<string, number> = { Kavaj: 2, [SPECIAL_GARMENT]: 4 };
  const total = Object.entries(quantities).reduce(
    (sum, [name, qty]) => sum + qty * garmentUnitPrice(name, { Kavaj: 200, [SPECIAL_GARMENT]: 80 }),
    0
  );
  assert.equal(total, 400);
  const prices = examplePrices("SE");
  assert.equal("Poplin" in prices, false);
  assert.equal("Jumper" in prices, false);
});
