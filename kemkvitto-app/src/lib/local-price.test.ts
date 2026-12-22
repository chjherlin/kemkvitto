import assert from "node:assert/strict";
import test from "node:test";
import {
  fetchEurRates,
  localAmount,
  localPriceText,
  roundLocalAmount,
} from "./local-price.ts";

test("a euro amount converts and rounds to a whole local amount", () => {
  assert.equal(localAmount(6.5, 11.2, "SEK"), 73);
  assert.equal(roundLocalAmount(72.4, "SEK"), 72);
  const text = localPriceText({ eur: 6.5, currency: "SEK", rate: 11.2, locale: "sv" });
  assert.ok(text);
  assert.match(text, /73/);
  assert.match(text, /kr/);
});

test("yen rounds to the nearest five", () => {
  assert.equal(roundLocalAmount(1123, "JPY"), 1125);
  assert.equal(roundLocalAmount(1122, "JPY"), 1120);
  assert.equal(localAmount(6.5, 173, "JPY"), 1125);
});

test("a euro country shows no local amount", () => {
  assert.equal(localPriceText({ eur: 5.5, currency: "EUR", rate: 1, locale: "sv" }), null);
});

test("a missing currency or rate shows no local amount", () => {
  assert.equal(localPriceText({ eur: 6.5, currency: "", rate: 11, locale: "sv" }), null);
  assert.equal(localPriceText({ eur: 6.5, currency: "SEK", rate: null, locale: "sv" }), null);
  assert.equal(localPriceText({ eur: 6.5, currency: "SEK", rate: undefined, locale: "en" }), null);
});

test("a failed rate fetch returns null", async () => {
  const failed = await fetchEurRates(async () => {
    throw new Error("offline");
  });
  assert.equal(failed, null);

  const badStatus = await fetchEurRates(async () => new Response("no", { status: 503 }));
  assert.equal(badStatus, null);

  const missing = await fetchEurRates(async () => new Response(JSON.stringify({ rates: { SEK: 11.2 } }), { status: 200 }));
  assert.equal(missing?.SEK, 11.2);
  assert.equal(missing?.NOK, undefined);
});
