import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pricingConfig } from "./pricing.ts";

const i18n = readFileSync(new URL("./i18n.tsx", import.meta.url), "utf8");
const terms = readFileSync(new URL("../app/terms/page.tsx", import.meta.url), "utf8");
const subscribe = readFileSync(new URL("../app/subscribe/page.tsx", import.meta.url), "utf8");

function block(key: string) {
  const start = i18n.indexOf(`"${key}"`);
  assert.notEqual(start, -1, key);
  return i18n.slice(start, i18n.indexOf("},", start));
}

function fill(template: string) {
  return template.replaceAll("{days}", String(pricingConfig.trialDays));
}

function phrase(key: string, lang: string) {
  const match = block(key).match(new RegExp(`${lang}: "([^"]+)"`));
  assert.ok(match, `${key} ${lang}`);
  return fill(match[1]);
}

test("the trial offer is the short phrase in four languages", () => {
  assert.equal(phrase("trial.offer", "sv"), `${pricingConfig.trialDays} dagar kostnadsfritt`);
  assert.equal(phrase("trial.offer", "en"), `${pricingConfig.trialDays} days free`);
  assert.equal(phrase("trial.offer", "da"), `${pricingConfig.trialDays} dages gratis prøveperiode`);
  assert.equal(phrase("trial.offer", "no"), `${pricingConfig.trialDays} dagers gratis prøveperiode`);
  const offer = block("trial.offer");
  assert.equal(offer.includes("kort"), false);
  assert.equal(offer.includes("card"), false);
});

test("the subscribe page keeps one card line with the configured days and euros", () => {
  const days = pricingConfig.trialDays;
  assert.equal(
    phrase("subscribe.cardLine", "sv"),
    `Kort krävs. Ni debiteras först efter ${days} dagar, och kan avsluta när som helst före dess. Priset är i euro.`,
  );
  assert.equal(
    phrase("subscribe.cardLine", "en"),
    `A card is required. You are charged only after ${days} days, and you can cancel at any time before then. The price is in euros.`,
  );
  assert.match(phrase("subscribe.cardLine", "da"), new RegExp(`${days} dage`));
  assert.match(phrase("subscribe.cardLine", "da"), /Prisen er i euro/);
  assert.match(phrase("subscribe.cardLine", "no"), new RegExp(`${days} dager`));
  assert.match(phrase("subscribe.cardLine", "no"), /Prisen er i euro/);
  assert.match(subscribe, /subscribe\.cardLine/);
  assert.match(subscribe, /pricingConfig\.trialDays/);
});

test("the terms no longer say that no payment is required", () => {
  assert.equal(terms.includes("No payment is required"), false);
  assert.match(terms, /Nothing is charged during the \{pricingConfig\.trialDays\}-day trial\. A card is required\./);
  assert.match(terms, /The monthly fee starts automatically unless you cancel before the trial ends\./);
});
