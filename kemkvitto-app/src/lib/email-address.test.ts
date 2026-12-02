import assert from "node:assert/strict";
import test from "node:test";
import {
  isValidCustomerEmail,
  receiptEmailRejection,
  reminderControl,
  shouldSaveCustomer,
  showCreatedReceipt,
  suggestEmail,
} from "./email-address.ts";

test("the client and the server reject an empty or malformed address with 400", () => {
  for (const value of ["", "   ", "kim", "kim@", "kim@gmail", "kim @gmail.com"]) {
    assert.equal(isValidCustomerEmail(value), false);
    assert.deepEqual(receiptEmailRejection(value), { status: 400, error: "Ogiltig e-postadress" });
  }
  assert.equal(isValidCustomerEmail("kim@gmail.com"), true);
  assert.equal(receiptEmailRejection("  Kim@Gmail.com  "), null);
});

test("nearby provider domains are suggested and real domains are left alone", () => {
  const suggest = [
    ["kimherlin@gamil.com", "kimherlin@gmail.com"],
    ["kim@gmial.com", "kim@gmail.com"],
    ["kim@gmai.com", "kim@gmail.com"],
    ["kim@gmail.con", "kim@gmail.com"],
    ["kim@gmaill.com", "kim@gmail.com"],
    ["kim@gnail.com", "kim@gmail.com"],
    ["kim@hotmial.com", "kim@hotmail.com"],
    ["kim@hotmail.con", "kim@hotmail.com"],
    ["kim@outlok.com", "kim@outlook.com"],
    ["kim@yaho.com", "kim@yahoo.com"],
    ["kim@icoud.com", "kim@icloud.com"],
    ["kim@telia.cm", "kim@telia.com"],
  ] as const;
  for (const [input, expected] of suggest) {
    assert.equal(suggestEmail(input), expected, input);
  }
  for (const keep of ["kim@gmail.com", "kim@hotmail.com", "anna@foretaget.se", "anna@tvatteriet.se", "kim@example.com", "kim@kemkvitto.se"]) {
    assert.equal(suggestEmail(keep), null, keep);
  }
  assert.equal(isValidCustomerEmail("kim@gmial.com"), true);
});

test("the customer row is saved only after the mail send succeeds", () => {
  assert.equal(shouldSaveCustomer(false), false);
  assert.equal(shouldSaveCustomer(true), true);
  assert.equal(showCreatedReceipt(false), false);
  assert.equal(showCreatedReceipt(true), true);
});

test("a receipt without an email has no reminder button", () => {
  assert.equal(reminderControl("", true), "note");
  assert.equal(reminderControl("   ", true), "note");
  assert.equal(reminderControl("inte-en-adress", true), "note");
  assert.equal(reminderControl("kim@example.com", true), "button");
  assert.equal(reminderControl("kim@example.com", false), "hidden");
  assert.equal(reminderControl("", false), "hidden");
});
