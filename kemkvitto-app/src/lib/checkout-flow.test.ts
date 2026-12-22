import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  applySubscriptionEvent,
  checkoutAcceptState,
  checkoutRejectState,
  checkoutSuccessPatch,
  rejectedAttemptReset,
  type WasherCheckoutState,
} from "./checkout-flow.ts";
import { assessBusinessTaxId, billingCountryMatches, type TaxIdInput } from "./subscription-rules.ts";

const fresh: WasherCheckoutState = {
  country_code: "SE",
  subscription_status: null,
  billing_country_code: null,
  vat_number: null,
  vat_verification: null,
  stripe_subscription_id: null,
};

type Event =
  | { kind: "checkout"; subscriptionId: string; billingCountry: string; taxIds: TaxIdInput[] }
  | { kind: "subscription"; subscriptionId: string };

function apply(state: WasherCheckoutState, event: Event): WasherCheckoutState {
  if (event.kind === "subscription") {
    return applySubscriptionEvent(state, { subscriptionId: event.subscriptionId, subscriptionStatus: "trialing" });
  }
  if (!billingCountryMatches("SE", event.billingCountry)) {
    return checkoutRejectState(state, event.subscriptionId, "country_mismatch", event.billingCountry);
  }
  const decision = assessBusinessTaxId({
    taxIds: event.taxIds,
    registeredCountry: "SE",
    billingCountry: event.billingCountry,
  });
  if (!decision.ok) return checkoutRejectState(state, event.subscriptionId, decision.status, event.billingCountry);
  return checkoutAcceptState(state, {
    subscriptionId: event.subscriptionId,
    subscriptionStatus: "trialing",
    billingCountry: event.billingCountry,
    vatNumber: decision.vatNumber,
    verificationStatus: decision.verificationStatus,
  });
}

function replay(start: WasherCheckoutState, events: Event[]): WasherCheckoutState {
  return events.reduce(apply, start);
}

const spanish: Event = {
  kind: "checkout",
  subscriptionId: "sub_es",
  billingCountry: "ES",
  taxIds: [{ type: "eu_vat", value: "ESA12345678", verificationStatus: "verified" }],
};

const swedishCheckout: Event = {
  kind: "checkout",
  subscriptionId: "sub_se",
  billingCountry: "SE",
  taxIds: [{ type: "eu_vat", value: "SE556677889901", verificationStatus: "verified" }],
};

const created: Event = { kind: "subscription", subscriptionId: "sub_se" };
const updated: Event = { kind: "subscription", subscriptionId: "sub_se" };

test("a rejected Spanish attempt can be followed by a Swedish trial", () => {
  const rejected = replay(fresh, [spanish]);
  assert.equal(rejected.subscription_status, "country_mismatch");
  assert.equal(rejected.billing_country_code, "ES");
  const reset = rejectedAttemptReset(rejected.subscription_status);
  assert.ok(reset);
  const ready = { ...rejected, ...reset };

  const orders: Event[][] = [
    [created, swedishCheckout, updated],
    [swedishCheckout, created, updated],
    [created, updated, swedishCheckout],
    [updated, swedishCheckout, created],
  ];
  for (const order of orders) {
    const result = replay(ready, order);
    assert.equal(result.subscription_status, "trialing", order.map((event) => event.kind).join(","));
    assert.equal(result.billing_country_code, "SE");
    assert.equal(result.vat_number, "SE556677889901");
    assert.equal(result.stripe_subscription_id, "sub_se");
  }
});

test("the success path writes status, country and VAT together", () => {
  const patch = checkoutSuccessPatch({
    subscriptionId: "sub_se",
    customerId: "cus_1",
    subscriptionStatus: "trialing",
    billingCountry: "SE",
    vatNumber: "SE556677889901",
    verificationStatus: "verified",
  });
  assert.equal(patch.subscription_status, "trialing");
  assert.equal(patch.billing_country_code, "SE");
  assert.equal(patch.vat_number, "SE556677889901");
  const route = readFileSync(new URL("../app/api/webhooks/stripe/route.ts", import.meta.url), "utf8");
  const checkout = route.slice(route.indexOf('case "checkout.session.completed"'), route.indexOf('case "customer.subscription.created"'));
  assert.equal(checkout.includes("checkoutSuccessPatch"), true);
  assert.equal(checkout.split("updateWasherBilling").length - 1, 1);
  const subscription = route.slice(route.indexOf('case "customer.subscription.created"'), route.indexOf('case "customer.subscription.deleted"'));
  assert.equal(subscription.includes("current.washer.billing_country_code"), false);
  assert.equal(subscription.includes("assessBusinessTaxId"), false);
  assert.equal(subscription.includes("subscriptionAccepted"), true);
});

test("a paid subscription can return from past_due to active", () => {
  let state: WasherCheckoutState = {
    country_code: "SE",
    subscription_status: "trialing",
    billing_country_code: "SE",
    vat_number: "SE556677889901",
    vat_verification: "verified",
    stripe_subscription_id: "sub_se",
  };
  for (const status of ["active", "past_due", "active"]) {
    state = applySubscriptionEvent(state, { subscriptionId: "sub_se", subscriptionStatus: status });
    assert.equal(state.subscription_status, status);
  }
});

test("a new subscription id before checkout leaves the status unchanged", () => {
  const state: WasherCheckoutState = {
    country_code: "SE",
    subscription_status: null,
    billing_country_code: null,
    vat_number: null,
    vat_verification: null,
    stripe_subscription_id: null,
  };
  const next = applySubscriptionEvent(state, { subscriptionId: "sub_new", subscriptionStatus: "trialing" });
  assert.equal(next.subscription_status, null);
  assert.equal(next.stripe_subscription_id, null);
});
