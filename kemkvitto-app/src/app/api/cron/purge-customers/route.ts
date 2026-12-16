import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase";
import { normalizeCustomerEmail } from "@/lib/customer-email";
import { cronRequestAuthorized } from "@/lib/country-timezone";
import {
  CUSTOMER_PURGE_BATCH,
  CUSTOMER_RETENTION_MS,
  planCustomerPurge,
  purgeOwnedCustomer,
} from "@/lib/customer-purge";
import { clearCustomerReceipts, deleteCustomerRow } from "@/lib/customer-purge-db";

/**
 * Daily customer purge. Vercel calls this at 03:30 UTC with
 * `Authorization: Bearer <CRON_SECRET>`. The older `x-cron-secret` header
 * is still accepted. Nothing is deleted when CRON_SECRET is unset.
 *
 * One call inspects at most CUSTOMER_PURGE_BATCH subjects. A subject is one
 * laundry plus one email. The decision uses the later of the customer row's
 * updated_at and the newest matching receipt's created_at. Counts only are
 * logged.
 *
 * Receipts.customer_email is NOT NULL until the proposed migration runs.
 * Clearing it to null fails closed until then.
 */
export async function GET(request: Request) {
  const authorized = cronRequestAuthorized({
    configuredSecret: process.env.CRON_SECRET,
    authorization: request.headers.get("authorization"),
    legacyHeader: request.headers.get("x-cron-secret"),
  });
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const cutoff = new Date(now.getTime() - CUSTOMER_RETENTION_MS).toISOString();
  const supabase = createServiceClient();
  const seen = new Set<string>();
  let scanned = 0;
  let customers = 0;
  let receipts = 0;
  let purged = 0;

  async function consider(washerId: string, email: string | null) {
    const normalized = normalizeCustomerEmail(email);
    if (!washerId || !normalized || purged >= CUSTOMER_PURGE_BATCH) return;
    const key = `${washerId}\n${normalized}`;
    if (seen.has(key)) return;
    seen.add(key);

    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .select("id, updated_at")
      .eq("washer_id", washerId)
      .ilike("email", normalized)
      .limit(1)
      .maybeSingle();
    if (customerError) throw new Error(customerError.code || "purge-load");

    const { data: latest, error: receiptError } = await supabase
      .from("receipts")
      .select("id, created_at, customer_id, customer_email")
      .eq("washer_id", washerId)
      .ilike("customer_email", normalized)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (receiptError) throw new Error(receiptError.code || "purge-load");

    const plan = planCustomerPurge({
      now,
      customers: customer
        ? [{ id: String(customer.id), washerId, email: normalized, updatedAt: String(customer.updated_at) }]
        : [],
      receipts: latest
        ? [{
          id: String(latest.id),
          washerId,
          email: latest.customer_email,
          customerId: latest.customer_id,
          createdAt: String(latest.created_at),
        }]
        : [],
    });
    if (plan.customerIds.length === 0 && plan.receiptIds.length === 0) return;
    purged += 1;

    if (customer && plan.customerIds.includes(String(customer.id))) {
      const cleared = await purgeOwnedCustomer({
        clearReceipts: (id, address, customerId) => clearCustomerReceipts(supabase, id, address, customerId),
        deleteCustomer: (id, customerId) => deleteCustomerRow(supabase, id, customerId),
      }, { id: String(customer.id), washerId, email: normalized });
      customers += cleared.customers;
      receipts += cleared.receipts;
      return;
    }

    receipts += await clearCustomerReceipts(supabase, washerId, normalized, null);
  }

  try {
    const { data: oldCustomers, error: customerError } = await supabase
      .from("customers")
      .select("washer_id, email")
      .lt("updated_at", cutoff)
      .order("updated_at", { ascending: true })
      .limit(CUSTOMER_PURGE_BATCH);
    if (customerError) throw new Error(customerError.code || "purge-load");
    scanned += oldCustomers?.length ?? 0;
    for (const row of oldCustomers ?? []) {
      await consider(String(row.washer_id), row.email);
    }

    if (purged < CUSTOMER_PURGE_BATCH) {
      const { data: oldReceipts, error: receiptError } = await supabase
        .from("receipts")
        .select("washer_id, customer_email")
        .lt("created_at", cutoff)
        .not("customer_email", "is", null)
        .neq("customer_email", "")
        .order("created_at", { ascending: true })
        .limit(CUSTOMER_PURGE_BATCH);
      if (receiptError) throw new Error(receiptError.code || "purge-load");
      scanned += oldReceipts?.length ?? 0;
      for (const row of oldReceipts ?? []) {
        await consider(String(row.washer_id), row.customer_email);
      }
    }
  } catch (err) {
    console.error("purge-customers failed", err instanceof Error ? err.message : "error");
    return NextResponse.json({ error: "Purge failed" }, { status: 500 });
  }

  console.log(`purge-customers customers=${customers} receipts=${receipts} scanned=${scanned}`);
  return NextResponse.json({ customers, receipts, scanned });
}
