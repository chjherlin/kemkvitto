import assert from "node:assert/strict";
import test from "node:test";
import {
  REGISTER_DRAFT_KEY,
  clearRegisterDraft,
  readRegisterDraft,
  saveRegisterDraft,
} from "./register-draft.ts";

function memory() {
  const data = new Map<string, string>();
  return {
    getItem(key: string) { return data.has(key) ? data.get(key)! : null; },
    setItem(key: string, value: string) { data.set(key, value); },
    removeItem(key: string) { data.delete(key); },
    raw() { return data.get(REGISTER_DRAFT_KEY) ?? ""; },
  };
}

test("the draft restores email, business name and country, and never a password", () => {
  const storage = memory();
  saveRegisterDraft(storage, {
    email: "anna@example.com",
    businessName: "Exempeltvätten",
    countryCode: "SE",
  });
  assert.equal(storage.raw().includes("password"), false);
  assert.deepEqual(readRegisterDraft(storage), {
    email: "anna@example.com",
    businessName: "Exempeltvätten",
    countryCode: "SE",
  });
  clearRegisterDraft(storage);
  assert.equal(readRegisterDraft(storage), null);
});

test("a broken draft is ignored", () => {
  const storage = memory();
  storage.setItem(REGISTER_DRAFT_KEY, "{");
  assert.equal(readRegisterDraft(storage), null);
});
