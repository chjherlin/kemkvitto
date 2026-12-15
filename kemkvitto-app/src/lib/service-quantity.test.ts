import assert from "node:assert/strict";
import test from "node:test";
import { applyQuantityChoice, quantityPrompt } from "./service-quantity.ts";

const none = new Set<string>();

test("one garment and three starches asks before sending", () => {
  const prompt = quantityPrompt({
    lines: [{ name: "Skjorta", qty: 1 }],
    services: [{ key: "starkning", qty: 3 }],
    accepted: none,
  });
  assert.ok(prompt);
  assert.equal(prompt.pieces, 1);
  assert.deepEqual(prompt.excess, [{ key: "starkning", qty: 3 }]);
});

test("three garments and three pressings do not ask", () => {
  assert.equal(quantityPrompt({
    lines: [{ name: "Skjorta", qty: 1 }, { name: "Byxor", qty: 2 }],
    services: [{ key: "pressning", qty: 3 }],
    accepted: none,
  }), null);
});

test("a pack of five and five pressings do not ask", () => {
  assert.equal(quantityPrompt({
    lines: [{ name: "5 Skjortor galge", qty: 1 }],
    services: [{ key: "pressning", qty: 5 }],
    accepted: none,
  }), null);
  assert.equal(quantityPrompt({
    lines: [{ name: "10 Skjortor vikta", qty: 1 }],
    services: [{ key: "pressning", qty: 10 }],
    accepted: none,
  }), null);
});

test("Annat/Special counts as one piece, so two services ask", () => {
  const prompt = quantityPrompt({
    lines: [{ name: "Annat/Special", qty: 1 }],
    services: [{ key: "pressning", qty: 2 }],
    accepted: none,
  });
  assert.ok(prompt);
  assert.equal(prompt.pieces, 1);
  assert.deepEqual(prompt.excess, [{ key: "pressning", qty: 2 }]);
});

test("confirm sends and the same combination is not asked again", () => {
  const first = quantityPrompt({
    lines: [{ name: "Skjorta", qty: 1 }],
    services: [{ key: "starkning", qty: 3 }],
    accepted: none,
  });
  assert.ok(first);
  const choice = applyQuantityChoice("confirm", first);
  assert.equal(choice.send, true);
  assert.equal(choice.remember, first.key);
  const again = quantityPrompt({
    lines: [{ name: "Skjorta", qty: 1 }],
    services: [{ key: "starkning", qty: 3 }],
    accepted: new Set([choice.remember!]),
  });
  assert.equal(again, null);
});

test("change does not send and does not remember the combination", () => {
  const prompt = quantityPrompt({
    lines: [{ name: "Skjorta", qty: 1 }],
    services: [{ key: "starkning", qty: 3 }],
    accepted: none,
  });
  assert.ok(prompt);
  const choice = applyQuantityChoice("change", prompt);
  assert.equal(choice.send, false);
  assert.equal(choice.remember, null);
  assert.ok(quantityPrompt({
    lines: [{ name: "Skjorta", qty: 1 }],
    services: [{ key: "starkning", qty: 3 }],
    accepted: none,
  }));
});
