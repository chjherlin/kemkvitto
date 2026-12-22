import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  CUSTOMER_PURGE_BATCH,
  CUSTOMER_PURGE_PATCH,
  CUSTOMER_RETENTION_MS,
  deleteOwnedCustomer,
  isOlderThanRetention,
  planCustomerPurge,
  purgeOwnedCustomer,
  type CustomerPurgeWriter,
  type PurgeCustomer,
  type PurgeReceipt,
} from "./customer-purge.ts";

const now = new Date("2026-06-01T00:00:00.000Z");
const exact = new Date(now.getTime() - CUSTOMER_RETENTION_MS).toISOString();
const older = new Date(now.getTime() - CUSTOMER_RETENTION_MS - 1).toISOString();
const newer = new Date(now.getTime() - CUSTOMER_RETENTION_MS + 1).toISOString();

function customer(overrides: Partial<PurgeCustomer> = {}): PurgeCustomer {
  return {
    id: "customer-1",
    washerId: "washer-a",
    email: "anna@example.com",
    updatedAt: older,
    ...overrides,
  };
}

function receipt(overrides: Partial<PurgeReceipt> = {}): PurgeReceipt {
  return {
    id: "receipt-1",
    washerId: "washer-a",
    email: "anna@example.com",
    customerId: "customer-1",
    createdAt: older,
    ...overrides,
  };
}

test("activity exactly at 90 days stays, and one millisecond past it is cleared", () => {
  assert.equal(isOlderThanRetention(exact, now), false);
  assert.equal(isOlderThanRetention(older, now), true);
  assert.equal(isOlderThanRetention(newer, now), false);

  const kept = planCustomerPurge({ customers: [customer({ updatedAt: exact })], receipts: [], now });
  assert.deepEqual(kept.customerIds, []);

  const cleared = planCustomerPurge({ customers: [customer({ updatedAt: older })], receipts: [], now });
  assert.deepEqual(cleared.customerIds, ["customer-1"]);
});

test("a new receipt renews the customer, and a new visit renews an old receipt", () => {
  const renewedByReceipt = planCustomerPurge({
    customers: [customer({ updatedAt: older })],
    receipts: [receipt({ createdAt: newer })],
    now,
  });
  assert.deepEqual(renewedByReceipt, { customerIds: [], receiptIds: [] });

  const renewedByVisit = planCustomerPurge({
    customers: [customer({ updatedAt: newer })],
    receipts: [receipt({ createdAt: older })],
    now,
  });
  assert.deepEqual(renewedByVisit, { customerIds: [], receiptIds: [] });
});

test("a customer with no receipt is cleared from their own updated_at", () => {
  const plan = planCustomerPurge({
    customers: [customer()],
    receipts: [],
    now,
  });
  assert.deepEqual(plan.customerIds, ["customer-1"]);
  assert.deepEqual(plan.receiptIds, []);
});

test("the same email at two laundries is cleared separately", () => {
  const plan = planCustomerPurge({
    customers: [
      customer({ id: "old", washerId: "washer-a", updatedAt: older }),
      customer({ id: "current", washerId: "washer-b", updatedAt: newer }),
    ],
    receipts: [
      receipt({ id: "a-receipt", washerId: "washer-a", customerId: "old", createdAt: older }),
      receipt({ id: "b-receipt", washerId: "washer-b", customerId: "current", createdAt: newer }),
    ],
    now,
  });
  assert.deepEqual(plan.customerIds, ["old"]);
  assert.deepEqual(plan.receiptIds, ["a-receipt"]);
});

test("a typed email with no customer row follows the same 90-day rule", () => {
  const stale = planCustomerPurge({
    customers: [],
    receipts: [receipt({ customerId: null, createdAt: older, email: "walkin@example.com" })],
    now,
  });
  assert.deepEqual(stale.customerIds, []);
  assert.deepEqual(stale.receiptIds, ["receipt-1"]);

  const renewed = planCustomerPurge({
    customers: [],
    receipts: [
      receipt({ id: "old-slip", customerId: null, createdAt: older }),
      receipt({ id: "new-slip", customerId: null, createdAt: newer }),
    ],
    now,
  });
  assert.deepEqual(renewed.receiptIds, []);
});

test("clearing nulls personal fields and then deletes the customer", async () => {
  const calls: string[] = [];
  const writer: CustomerPurgeWriter = {
    async clearReceipts(washerId, email, customerId) {
      calls.push(`clear:${washerId}:${email}:${customerId}`);
      assert.deepEqual(CUSTOMER_PURGE_PATCH, {
        customer_name: null,
        customer_email: null,
        customer_phone: null,
        customer_id: null,
        comment: null,
      });
      return 2;
    },
    async deleteCustomer(washerId, customerId) {
      calls.push(`delete:${washerId}:${customerId}`);
    },
  };
  const result = await purgeOwnedCustomer(writer, {
    id: "customer-1",
    washerId: "washer-a",
    email: " Anna@Example.com ",
  });
  assert.deepEqual(result, { customers: 1, receipts: 2 });
  assert.deepEqual(calls, [
    "clear:washer-a:anna@example.com:customer-1",
    "delete:washer-a:customer-1",
  ]);
});

test("a customer from another laundry is a 404 and is not cleared", async () => {
  let writes = 0;
  const writer: CustomerPurgeWriter = {
    async clearReceipts() {
      writes += 1;
      return 0;
    },
    async deleteCustomer() {
      writes += 1;
    },
  };
  const result = await deleteOwnedCustomer(
    async () => ({ id: "customer-1", washerId: "washer-b", email: "anna@example.com" }),
    writer,
    "washer-a",
    "customer-1",
  );
  assert.deepEqual(result, { status: 404 });
  assert.equal(writes, 0);

  const missing = await deleteOwnedCustomer(async () => null, writer, "washer-a", "customer-1");
  assert.deepEqual(missing, { status: 404 });
});

test("the nightly route is authorized like reminders and capped per call", () => {
  const route = readFileSync(new URL("../app/api/cron/purge-customers/route.ts", import.meta.url), "utf8");
  const vercel = readFileSync(new URL("../../vercel.json", import.meta.url), "utf8");
  assert.match(route, /cronRequestAuthorized/);
  assert.match(route, /CUSTOMER_PURGE_BATCH/);
  assert.equal(CUSTOMER_PURGE_BATCH, 500);
  assert.match(vercel, /"path": "\/api\/cron\/purge-customers"/);
  assert.match(vercel, /"schedule": "30 3 \* \* \*"/);
  assert.match(vercel, /"path": "\/api\/cron\/reminders"/);
  assert.equal(vercel.includes("price-updates"), false);
});

test("privacy and terms describe the 90-day clear and a direct delete", () => {
  const privacy = readFileSync(new URL("../app/privacy/page.tsx", import.meta.url), "utf8");
  const terms = readFileSync(new URL("../app/terms/page.tsx", import.meta.url), "utf8");
  for (const page of [privacy, terms]) {
    assert.match(page, /cleared \{CUSTOMER_RETENTION_DAYS\} days after the latest receipt/);
    assert.match(page, /The business can delete a customer immediately/);
    assert.match(page, /legal@kemkvitto\.se/);
  }
  assert.equal(terms.includes("Email addresses are stored for 90 days"), false);
  assert.match(privacy, /Last updated: December 2026/);
  assert.equal(privacy.includes("No name, phone number, or other personal data is stored."), false);
  assert.match(privacy, /Your email address is collected, along with receipt details \(products, date, pickup date\) and any comment the laundry writes on the receipt\. Name and phone number are not collected\./);
});
