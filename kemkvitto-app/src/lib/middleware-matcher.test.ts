import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MIDDLEWARE_MATCHER, middlewareMatches } from "./middleware-matcher.ts";

test("mail logos skip middleware and app pages still match", () => {
  for (const path of [
    "/kemkvitto-logo-dark.png",
    "/kemkvitto-logo.png",
    "/kemkvitto-logo-white.png",
  ]) {
    assert.equal(middlewareMatches(path), false, path);
  }
  assert.equal(middlewareMatches("/receipts"), true);
  assert.equal(middlewareMatches("/settings"), true);
  for (const path of [
    "/manifest.webmanifest",
    "/opengraph-image",
    "/twitter-image",
    "/apple-icon",
    "/icon.svg",
    "/icon-192.png",
    "/icon-512.png",
  ]) {
    assert.equal(middlewareMatches(path), false, path);
  }
  const middleware = readFileSync(new URL("../middleware.ts", import.meta.url), "utf8");
  assert.equal(middleware.includes("png|jpg|jpeg|gif|svg|webp|ico"), true);
  assert.equal(MIDDLEWARE_MATCHER.includes("png|jpg|jpeg|gif|svg|webp|ico"), true);
  assert.equal(middleware.includes("manifest.webmanifest"), true);
  assert.equal(middleware.includes("opengraph-image"), true);
});
