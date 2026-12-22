export type WasherCheckoutState = {
  country_code: string | null;
  subscription_status: string | null;
  billing_country_code: string | null;
  vat_number: string | null;
  vat_verification: string | null;
  stripe_subscription_id: string | null;
};

/** A new checkout after a rejected attempt must not keep the old country or VAT. */
export function rejectedAttemptReset(status: string | null | undefined): Record<string, null> | null {
  if (status !== "country_mismatch" && status !== "vat_missing") return null;
  return {
    subscription_status: null,
    billing_country_code: null,
    vat_number: null,
    vat_verification: null,
  };
}

export function checkoutSuccessPatch(input: {
  subscriptionId: string;
  customerId: string | null;
  subscriptionStatus: string;
  billingCountry: string | null;
  vatNumber: string;
  verificationStatus: string;
}): Record<string, unknown> {
  return {
    stripe_customer_id: input.customerId,
    stripe_subscription_id: input.subscriptionId,
    subscription_status: input.subscriptionStatus,
    billing_country_code: input.billingCountry,
    vat_number: input.vatNumber,
    vat_verification: input.verificationStatus,
  };
}

export function checkoutRejectState(
  state: WasherCheckoutState,
  subscriptionId: string,
  status: "country_mismatch" | "vat_missing",
  billingCountry: string | null,
): WasherCheckoutState {
  return {
    ...state,
    subscription_status: status,
    billing_country_code: billingCountry,
    stripe_subscription_id: subscriptionId,
  };
}

export function checkoutAcceptState(
  state: WasherCheckoutState,
  input: {
    subscriptionId: string;
    subscriptionStatus: string;
    billingCountry: string | null;
    vatNumber: string;
    verificationStatus: string;
  },
): WasherCheckoutState {
  return {
    ...state,
    subscription_status: input.subscriptionStatus,
    billing_country_code: input.billingCountry,
    vat_number: input.vatNumber,
    vat_verification: input.verificationStatus,
    stripe_subscription_id: input.subscriptionId,
  };
}

/**
 * Subscription events never read billing_country_code.
 * Access is granted only after checkout has already accepted the subscription.
 */
export function applySubscriptionEvent(
  state: WasherCheckoutState,
  event: {
    subscriptionId: string;
    subscriptionStatus: string;
    countryMismatch?: boolean;
    vatMissing?: boolean;
  },
): WasherCheckoutState {
  if (event.countryMismatch || event.vatMissing) {
    return {
      ...state,
      subscription_status: event.countryMismatch ? "country_mismatch" : "vat_missing",
      stripe_subscription_id: event.subscriptionId,
    };
  }

  const sameRejected =
    state.stripe_subscription_id === event.subscriptionId &&
    (state.subscription_status === "country_mismatch" || state.subscription_status === "vat_missing");
  if (sameRejected) return state;

  if (state.subscription_status !== "trialing" && state.subscription_status !== "active") {
    return { ...state, stripe_subscription_id: event.subscriptionId };
  }

  return {
    ...state,
    subscription_status: event.subscriptionStatus,
    stripe_subscription_id: event.subscriptionId,
  };
}
