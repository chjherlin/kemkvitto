import assert from "node:assert/strict";
import test from "node:test";
import { renderMailHtml, type RenderMailInput } from "./email-template.ts";
import { brandTheme } from "./brand.ts";
import {
  describeServiceLines,
  formatServiceCount,
  readServices,
  serviceLineTotal,
  serviceQuantityRejection,
  servicesForStorage,
  writeServices,
} from "./service-counts.ts";

test("an old service list is one of each named service", () => {
  const parsed = readServices(["pressning", "express"]);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(parsed.lines, [
    { key: "pressning", qty: 1 },
    { key: "express", qty: 1 },
  ]);
  assert.equal(formatServiceCount("Pressning", 1), "Pressning");
});

test("several quantities add up and reject a bad count", () => {
  const parsed = readServices([
    { key: "pressning", qty: 3 },
    { key: "express", qty: 2 },
  ]);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(serviceLineTotal(3, 50) + serviceLineTotal(2, 100), 350);
  assert.equal(formatServiceCount("Pressning", 3), "Pressning × 3");
  assert.deepEqual(writeServices(parsed.lines), parsed.lines);
  assert.equal(readServices([{ key: "pressning", qty: 100 }]).ok, false);
  assert.equal(readServices([{ key: "pressning", qty: 1.5 }]).ok, false);
  assert.equal(readServices([{ key: "pressning", qty: -1 }]).ok, false);
  assert.equal(serviceQuantityRejection([{ key: "pressning", qty: 100 }])?.status, 400);
  assert.equal(serviceQuantityRejection([{ key: "pressning", qty: 0 }]), null);
  assert.deepEqual(servicesForStorage([{ key: "pressning", qty: 0 }, { key: "express", qty: 2 }]), [
    { key: "express", qty: 2 },
  ]);
});

test("the email and the list text show the quantity", () => {
  const theme = brandTheme("#82c58a");
  const input: RenderMailInput = {
    kind: "receipt",
    locale: "sv",
    businessName: "Ert tvätteri",
    receiptNumber: "0001",
    customerEmail: "kim@example.com",
    readyDate: "2026-12-04",
    lines: [{ name: "Kavaj", qty: 1, unitPrice: 200 }],
    total: 350,
    showPrices: true,
    services: [{ key: "pressning", qty: 3, unitPrice: 50 }, "express"],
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
  assert.match(html, /Pressning × 3 · 150 kr/);
  assert.match(html, /150 kr/);
  assert.match(html, /Express/);
  assert.doesNotMatch(html, /Express ×/);
  assert.doesNotMatch(html, /font-size:30px/);
  assert.match(html, /font-size:16px/);
  assert.match(html, /Ingen betalning krävs här/);
  assert.deepEqual(
    describeServiceLines(
      ["pressning", { key: "express", qty: 2 }],
      (key) => (key === "pressning" ? "Pressning" : "Express"),
      (key, qty) => (key === "express" ? `${qty * 100} kr` : null),
    ),
    ["Pressning", "Express × 2 · 200 kr"],
  );
});
