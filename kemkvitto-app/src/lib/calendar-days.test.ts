import assert from "node:assert/strict";
import test from "node:test";
import { countCalendarDays } from "./calendar-days.ts";

test("a Wednesday ready date counts calendar days across the weekend", () => {
  const wednesday = "2026-12-02";
  assert.equal(countCalendarDays(wednesday, "2026-12-03"), 1);
  assert.equal(countCalendarDays(wednesday, "2026-12-04"), 2);
  assert.equal(countCalendarDays(wednesday, "2026-12-05"), 3);
  assert.equal(countCalendarDays(wednesday, "2026-12-06"), 4);
  assert.equal(countCalendarDays(wednesday, "2026-12-07"), 5);
  assert.equal(countCalendarDays(wednesday, "2026-12-08"), 6);
});
