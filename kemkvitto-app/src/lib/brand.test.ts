import assert from "node:assert/strict";
import test from "node:test";
import { PALETTE, STRENGTHS, applyStrength, barOf, brandTheme, canonicalBrandHex, contrast, emailSuggestionTone, fromHsl, h2r, hex, onBrand, toHsl, INK_DARK, INK_LIGHT } from "./brand.ts";

test("every palette colour and strength produces a hex, and only Gul uses a dark bar logo", () => {
  const rows: string[] = [];
  for (const color of PALETTE) {
    const [bar, barInk] = barOf(color.hex);
    if (color.id === "yellow") assert.equal(barInk, INK_DARK);
    else assert.equal(barInk, INK_LIGHT);
    assert.match(bar, /^#[0-9a-f]{6}$|^#[0-9A-F]{6}$/);
    for (const strength of STRENGTHS) {
      const shifted = applyStrength(color.hex, strength);
      assert.match(shifted, /^#[0-9a-f]{6}$/);
      const theme = brandTheme(shifted);
      assert.equal(theme.base.toLowerCase(), color.hex.toLowerCase());
      assert.equal(theme.strength, strength);
      assert.equal(theme.barInk, barInk);
      assert.ok(theme.onBrand === INK_LIGHT || theme.onBrand === INK_DARK);
      assert.ok(theme.tint.startsWith("rgb("));
      rows.push(`${color.name} ${strength} ${shifted} on ${theme.onBrand} bar ${theme.bar} ink ${theme.barInk}`);
    }
  }
  assert.equal(rows.length, 30);
});

test("the suggestion plate is rose unless the laundry colour is already rose or red", () => {
  const rose = hex(fromHsl(350, 0.8, 0.94));
  const cyan = hex(fromHsl(195, 0.7, 0.92));
  for (const hue of [0, 20, 330, 350]) {
    const brand = hex(fromHsl(hue, 0.55, 0.45));
    const seen = toHsl(h2r(brand))[0];
    assert.ok(seen >= 330 || seen <= 20.001, `${hue} landed on ${seen}`);
    const tone = emailSuggestionTone(brand);
    assert.equal(tone.background, cyan, String(hue));
    assert.equal(tone.foreground, INK_DARK);
    assert.ok(contrast(h2r(tone.foreground), h2r(tone.background)) >= 4.5);
  }
  for (const hue of [21, 130, 200, 329]) {
    const brand = hex(fromHsl(hue, 0.55, 0.45));
    const seen = toHsl(h2r(brand))[0];
    assert.ok(seen > 20 && seen < 330, `${hue} landed on ${seen}`);
    const tone = emailSuggestionTone(brand);
    assert.equal(tone.background, rose, String(hue));
    assert.ok(contrast(h2r(tone.foreground), h2r(tone.background)) >= 4.5);
  }
  const green = emailSuggestionTone("#82c58a");
  assert.equal(green.background, rose);
  const red = PALETTE.find((color) => color.id === "red");
  assert.ok(red);
  assert.equal(emailSuggestionTone(red.hex).background, cyan);
});

test("standard strength keeps the palette hex", () => {
  for (const color of PALETTE) {
    assert.equal(applyStrength(color.hex, "standard"), color.hex.toLowerCase());
  }
});

test("strong blue is the landing default", () => {
  const blue = PALETTE.find((color) => color.id === "blue");
  assert.ok(blue);
  assert.equal(applyStrength(blue.hex, "strong"), "#319ae8");
});

test("registration keeps a palette colour and falls back to strong blue", () => {
  const strongBlue = applyStrength(PALETTE.find((color) => color.id === "blue")!.hex, "strong");
  assert.equal(canonicalBrandHex(strongBlue), strongBlue);
  assert.equal(canonicalBrandHex("#82C58A"), "#82c58a");
  assert.equal(canonicalBrandHex("nope"), strongBlue);
  assert.equal(canonicalBrandHex("#000000"), strongBlue);
});

test("a strength-shifted yellow still uses the yellow bar", () => {
  const shifted = applyStrength("#ECE080", "strong");
  const theme = brandTheme(shifted);
  assert.equal(theme.base.toLowerCase(), "#ece080");
  assert.equal(theme.barInk, INK_DARK);
  assert.equal(onBrand(shifted), theme.onBrand);
});
