import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { renderMailHtml, type RenderMailInput } from "./email-template.ts";
import { brandTheme } from "./brand.ts";

const i18n = readFileSync(new URL("./i18n.tsx", import.meta.url), "utf8");

function label(count: number) {
  const word = count === 1 ? "produkt" : "produkter";
  return `${count} ${word}`;
}

test("the bottom count uses one product and many products", () => {
  assert.equal(label(1), "1 produkt");
  assert.equal(label(10), "10 produkter");
  assert.match(i18n, /"order\.item": \{ sv: "produkt", en: "item", da: "produkt", no: "produkt" \}/);
  assert.match(i18n, /"order\.items": \{ sv: "produkter", en: "items", da: "produkter", no: "produkter" \}/);
});

test("the quantity warning talks about products", () => {
  assert.match(i18n, /"qty\.piece": \{ sv: "produkt", en: "item", da: "produkt", no: "produkt" \}/);
  assert.match(i18n, /"qty\.pieces": \{ sv: "produkter", en: "items", da: "produkter", no: "produkter" \}/);
});

test("the customer mail heads the table with Produkt", () => {
  const theme = brandTheme("#82c58a");
  const input: RenderMailInput = {
    kind: "receipt",
    locale: "sv",
    businessName: "Ert tvätteri",
    receiptNumber: "0001",
    customerEmail: "kim@example.com",
    readyDate: "2026-12-17",
    lines: [{ name: "Skjorta", qty: 1, unitPrice: 80 }],
    total: 80,
    showPrices: true,
    theme: {
      brand: theme.brand,
      onBrand: theme.onBrand,
      tint: theme.tint,
      ink: "#1c1917",
      muted: "#797470",
      footer: "rgb(200,200,200)",
      card: "#ffffff",
    },
    logoSrc: "kemkvitto-logo-dark.png",
    formatMoney: (amount: number) => `${amount} kr`,
  };
  const html = renderMailHtml(input);
  assert.match(html, />Produkt</);
  assert.equal(html.includes(">Plagg<"), false);
});

test("the twelve guide texts exist in all four languages", () => {
  for (const step of [1, 2, 3, 4, 5, 6]) {
    for (const part of ["title", "body"]) {
      const block = i18n.slice(i18n.indexOf(`"guide.${step}.${part}"`));
      for (const locale of ["sv:", "en:", "da:", "no:"]) {
        assert.ok(block.includes(locale), `guide.${step}.${part} ${locale}`);
      }
    }
  }
  for (const sentence of [
    "Kemkvitto skickar bara ett mejlkvitto till kunden, som komplement till ert papperskvitto (mejlet kan kunden inte tappa bort).",
    "Välj er egen färg. Lägg in era egna produkter och namn. Bestäm själva om priser ska visas (de som syns nu är bara exempel). Saknas pris på någon rad visas ingen totalsumma, bara 'Totalpris anges av tvätteriet'.",
    "Välj produkter och tjänster så skapas ett mejlkvitto. Pressning, stärkning och vikning kan läggas till flera gånger, och skjortor finns som paket på galge eller vikta. Kvittonumren följer er egen nummerordning, så de stämmer med ert block (detta kan när som helst ändras eller justeras för att matcha sekvensen). Skriv kundens e-post, vi kollar att den ser rätt ut.",
    "Så här ser kundens mejl ut: produkter, tjänster, färdigdatum och, om ni visar priser, belopp, samt eventuella kommentarer. Totalen är en vanlig textrad, och mejlet säger att ingen betalning krävs där. Ändrar ni färdigdatumet så får kunden ett nytt mejl. Ni kan också skicka påminnelser.",
    "Stamkunders e-post sparas när kvittot har skickats, och hittas nästa gång när ni fyllt i fyra tecken eller mer.",
  ]) {
    assert.ok(i18n.includes(sentence), sentence.slice(0, 40));
  }
});
