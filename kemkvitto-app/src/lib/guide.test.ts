import assert from "node:assert/strict";
import test from "node:test";
import {
  GUIDE_DIALOG_HEIGHT,
  GUIDE_DIALOG_WIDTH,
  GUIDE_FIGURE_PX,
  GUIDE_MAIL_CROP_PX,
  GUIDE_SEEN_KEY,
  GUIDE_STEPS,
  jumpGuide,
  moveGuide,
  readGuideSeen,
  shouldAutoOpen,
  writeGuideSeen,
} from "./guide.ts";

function memory() {
  const data = new Map<string, string>();
  return {
    getItem(key: string) { return data.has(key) ? data.get(key)! : null; },
    setItem(key: string, value: string) { data.set(key, value); },
  };
}

test("the first viewing sets the flag and does not open again", () => {
  const storage = memory();
  assert.equal(shouldAutoOpen(readGuideSeen(storage), "trialing"), true);
  writeGuideSeen(storage);
  assert.equal(storage.getItem(GUIDE_SEEN_KEY), "1");
  assert.equal(shouldAutoOpen(readGuideSeen(storage), "trialing"), false);
  assert.equal(readGuideSeen({
    getItem() { throw new Error("blocked"); },
    setItem() { throw new Error("blocked"); },
  }), false);
});

test("the guide opens by itself only while the subscription is trialing or active", () => {
  assert.equal(shouldAutoOpen(false, "trialing"), true);
  assert.equal(shouldAutoOpen(false, "active"), true);
  assert.equal(shouldAutoOpen(false, null), false);
  assert.equal(shouldAutoOpen(false, "country_mismatch"), false);
  assert.equal(shouldAutoOpen(false, "canceled"), false);
  assert.equal(shouldAutoOpen(true, "active"), false);
});

test("the button can open the guide after the flag is set", () => {
  const storage = memory();
  writeGuideSeen(storage);
  assert.equal(readGuideSeen(storage), true);
  assert.equal(shouldAutoOpen(true), false);
});

test("the dialog size and the mail crop stay fixed", () => {
  assert.equal(GUIDE_DIALOG_WIDTH, "min(32rem, calc(100% - 2rem))");
  assert.equal(GUIDE_DIALOG_HEIGHT, "min(36rem, calc(100dvh - 2rem))");
  assert.equal(GUIDE_FIGURE_PX, 140);
  assert.equal(GUIDE_MAIL_CROP_PX, 260);
});

test("next and back move across six steps and stop at the ends", () => {
  assert.equal(GUIDE_STEPS, 6);
  let step = 1;
  for (let i = 0; i < 8; i++) step = moveGuide(step, "next");
  assert.equal(step, 6);
  for (let i = 0; i < 8; i++) step = moveGuide(step, "back");
  assert.equal(step, 1);
  assert.equal(moveGuide(3, "next"), 4);
  assert.equal(moveGuide(3, "back"), 2);
  assert.equal(jumpGuide(6), 6);
  assert.equal(jumpGuide(0), 1);
});
