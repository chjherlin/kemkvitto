import { createServiceClient } from "@/lib/supabase";
import { normalizeCustomerEmail } from "@/lib/customer-email";
import { CUSTOMER_PURGE_PATCH } from "@/lib/customer-purge";

type ServiceClient = ReturnType<typeof createServiceClient>;

/** Clears every receipt for this laundry and email, and any receipt linked by customer id. */
export async function clearCustomerReceipts(
  supabase: ServiceClient,
  washerId: string,
  email: string,
  customerId: string | null,
): Promise<number> {
  const ids = new Set<string>();
  const normalized = normalizeCustomerEmail(email);
  if (normalized) {
    const { data, error } = await supabase
      .from("receipts")
      .update(CUSTOMER_PURGE_PATCH)
      .eq("washer_id", washerId)
      .ilike("customer_email", normalized)
      .select("id");
    if (error) throw new Error(error.code || "purge-receipts");
    for (const row of data ?? []) ids.add(String(row.id));
  }
  if (customerId) {
    const { data, error } = await supabase
      .from("receipts")
      .update(CUSTOMER_PURGE_PATCH)
      .eq("washer_id", washerId)
      .eq("customer_id", customerId)
      .select("id");
    if (error) throw new Error(error.code || "purge-receipts");
    for (const row of data ?? []) ids.add(String(row.id));
  }
  return ids.size;
}

export async function deleteCustomerRow(
  supabase: ServiceClient,
  washerId: string,
  customerId: string,
): Promise<void> {
  const { error } = await supabase
    .from("customers")
    .delete()
    .eq("id", customerId)
    .eq("washer_id", washerId);
  if (error) throw new Error(error.code || "purge-customer");
}
