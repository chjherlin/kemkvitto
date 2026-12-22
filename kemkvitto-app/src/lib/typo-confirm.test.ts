import assert from "node:assert/strict";
import test from "node:test";
import { applyTypoChoice, typoPrompt } from "./typo-confirm.ts";

const empty = new Set<string>();

test("no suggestion means the receipt is sent without a question", () => {
  assert.equal(
    typoPrompt({ email: "kim@foretaget.se", suggestion: null, dismissed: empty, sentAnyway: empty }),
    null,
  );
});

test("a suggestion asks before anything is sent", () => {
  const prompt = typoPrompt({
    email: "kim@gamil.com",
    suggestion: "kim@gmail.com",
    dismissed: empty,
    sentAnyway: empty,
  });
  assert.deepEqual(prompt, { typed: "kim@gamil.com", suggestion: "kim@gmail.com" });
});

test("send anyway keeps the typed address and does not ask again", () => {
  const prompt = typoPrompt({
    email: "kim@gamil.com",
    suggestion: "kim@gmail.com",
    dismissed: empty,
    sentAnyway: empty,
  });
  assert.ok(prompt);
  const choice = applyTypoChoice("anyway", prompt);
  assert.equal(choice.email, "kim@gamil.com");
  assert.equal(choice.rememberAnyway, "kim@gamil.com");
  const again = typoPrompt({
    email: "kim@gamil.com",
    suggestion: "kim@gmail.com",
    dismissed: empty,
    sentAnyway: new Set([choice.rememberAnyway!]),
  });
  assert.equal(again, null);
});

test("use replaces the address with the suggestion", () => {
  const prompt = typoPrompt({
    email: " Kim@gamil.com ",
    suggestion: "kim@gmail.com",
    dismissed: empty,
    sentAnyway: empty,
  });
  assert.ok(prompt);
  const choice = applyTypoChoice("use", prompt);
  assert.equal(choice.email, "kim@gmail.com");
  assert.equal(choice.rememberAnyway, null);
});

test("a dismissed suggestion is not asked again for the same address", () => {
  assert.equal(
    typoPrompt({
      email: "kim@gamil.com",
      suggestion: "kim@gmail.com",
      dismissed: new Set(["kim@gamil.com"]),
      sentAnyway: empty,
    }),
    null,
  );
});
