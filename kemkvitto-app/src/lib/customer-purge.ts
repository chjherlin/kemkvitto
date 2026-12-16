/** Same comparison the customer table uses: trim, then lower case. */
function normalizeEmail(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

/** Personal data is cleared only when the latest activity is strictly older than this. */
export const CUSTOMER_RETENTION_DAYS = 90;
export const CUSTOMER_RETENTION_MS = CUSTOMER_RETENTION_DAYS * 24 * 60 * 60 * 1000;
export const CUSTOMER_PURGE_BATCH = 500;

/** Fields cleared on a receipt. Receipt number, products, services, dates, amount and washer stay. */
export const CUSTOMER_PURGE_PATCH = {
  customer_name: null,
  customer_email: null,
  customer_phone: null,
  customer_id: null,
  comment: null,
} as const;

export type PurgeCustomer = {
  id: string;
  washerId: string;
  email: string;
  updatedAt: string;
};

export type PurgeReceipt = {
  id: string;
  washerId: string;
  email: string | null;
  customerId: string | null;
  createdAt: string;
};

export type PurgePlan = {
  customerIds: string[];
  receiptIds: string[];
};

export function isOlderThanRetention(
  activityAt: string,
  now: Date,
  retentionMs = CUSTOMER_RETENTION_MS,
): boolean {
  const activity = new Date(activityAt).getTime();
  if (Number.isNaN(activity)) return false;
  return activity < now.getTime() - retentionMs;
}

/**
 * One subject is a laundry plus an email address.
 * Activity is the later of that customer's updated_at and any matching receipt's created_at.
 * A receipt with no customer row is its own subject. Two laundries never share a subject.
 */
export function planCustomerPurge(input: {
  customers: PurgeCustomer[];
  receipts: PurgeReceipt[];
  now: Date;
  retentionMs?: number;
}): PurgePlan {
  const retentionMs = input.retentionMs ?? CUSTOMER_RETENTION_MS;
  type Group = {
    washerId: string;
    customerIds: string[];
    receiptIds: string[];
    activity: number;
  };
  const groups = new Map<string, Group>();
  const linked = new Map<string, PurgeReceipt[]>();

  function groupFor(washerId: string, email: string): Group | null {
    const normalized = normalizeEmail(email);
    if (!washerId || !normalized) return null;
    const id = `${washerId}\n${normalized}`;
    let group = groups.get(id);
    if (!group) {
      group = { washerId, customerIds: [], receiptIds: [], activity: Number.NEGATIVE_INFINITY };
      groups.set(id, group);
    }
    return group;
  }

  function bump(group: Group, iso: string) {
    const time = new Date(iso).getTime();
    if (!Number.isNaN(time) && time > group.activity) group.activity = time;
  }

  for (const customer of input.customers) {
    const group = groupFor(customer.washerId, customer.email);
    if (!group) continue;
    group.customerIds.push(customer.id);
    bump(group, customer.updatedAt);
  }

  for (const receipt of input.receipts) {
    if (receipt.customerId) {
      const list = linked.get(receipt.customerId) ?? [];
      list.push(receipt);
      linked.set(receipt.customerId, list);
    }
    if (!receipt.email) continue;
    const group = groupFor(receipt.washerId, receipt.email);
    if (!group) continue;
    group.receiptIds.push(receipt.id);
    bump(group, receipt.createdAt);
  }

  const customerIds: string[] = [];
  const receiptIds = new Set<string>();
  for (const group of groups.values()) {
    if (group.activity === Number.NEGATIVE_INFINITY) continue;
    if (!isOlderThanRetention(new Date(group.activity).toISOString(), input.now, retentionMs)) continue;
    customerIds.push(...group.customerIds);
    for (const id of group.receiptIds) receiptIds.add(id);
    for (const customerId of group.customerIds) {
      for (const receipt of linked.get(customerId) ?? []) {
        if (receipt.washerId === group.washerId) receiptIds.add(receipt.id);
      }
    }
  }

  return { customerIds, receiptIds: [...receiptIds] };
}

export type OwnedCustomer = {
  id: string;
  washerId: string;
  email: string;
};

export type CustomerPurgeWriter = {
  clearReceipts(washerId: string, email: string, customerId: string): Promise<number>;
  deleteCustomer(washerId: string, customerId: string): Promise<void>;
};

/** Same clearing the nightly job and the settings button both use. */
export async function purgeOwnedCustomer(
  writer: CustomerPurgeWriter,
  customer: OwnedCustomer,
): Promise<{ customers: number; receipts: number }> {
  const receipts = await writer.clearReceipts(
    customer.washerId,
    normalizeEmail(customer.email),
    customer.id,
  );
  await writer.deleteCustomer(customer.washerId, customer.id);
  return { customers: 1, receipts };
}

/**
 * A customer that belongs to another laundry is missing, same as a receipt
 * that belongs to another laundry. The writer is not called.
 */
export async function deleteOwnedCustomer(
  load: (customerId: string) => Promise<OwnedCustomer | null>,
  writer: CustomerPurgeWriter,
  sessionWasherId: string,
  customerId: string,
): Promise<{ status: 404 } | { status: 200; customers: number; receipts: number }> {
  const customer = await load(customerId);
  if (!customer || customer.washerId !== sessionWasherId) return { status: 404 };
  const cleared = await purgeOwnedCustomer(writer, customer);
  return { status: 200, ...cleared };
}
