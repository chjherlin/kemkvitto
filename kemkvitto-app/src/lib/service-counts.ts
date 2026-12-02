/** Receipt services live in the existing jsonb column. No migration. */

export const SERVICE_KEYS = ["pressning", "starkning", "vikning", "express"] as const;
export type ServiceKey = (typeof SERVICE_KEYS)[number];

export interface ServiceCount {
  key: ServiceKey;
  qty: number;
}

const KEYS = new Set<string>(SERVICE_KEYS);

export function isServiceKey(value: string): value is ServiceKey {
  return KEYS.has(value);
}

/**
 * Old receipts store `["pressning"]` (one of each named service).
 * New receipts store `[{ "key": "pressning", "qty": 3 }]`.
 * A quantity must be an integer from 0 to 99. Zero is dropped.
 */
export function readServices(raw: unknown): { ok: true; lines: ServiceCount[] } | { ok: false } {
  if (raw == null) return { ok: true, lines: [] };
  if (!Array.isArray(raw)) return { ok: false };
  const lines: ServiceCount[] = [];
  for (const item of raw) {
    if (typeof item === "string") {
      if (!isServiceKey(item)) return { ok: false };
      lines.push({ key: item, qty: 1 });
      continue;
    }
    if (!item || typeof item !== "object") return { ok: false };
    const key = (item as { key?: unknown }).key;
    const qty = (item as { qty?: unknown }).qty;
    if (typeof key !== "string" || !isServiceKey(key)) return { ok: false };
    if (!Number.isInteger(qty) || (qty as number) < 0 || (qty as number) > 99) return { ok: false };
    if ((qty as number) > 0) lines.push({ key, qty: qty as number });
  }
  return { ok: true, lines };
}

export function writeServices(lines: ServiceCount[]): ServiceCount[] {
  return lines.filter((line) => line.qty > 0).map((line) => ({ key: line.key, qty: line.qty }));
}

export function serviceQuantity(lines: ServiceCount[], key: ServiceKey): number {
  return lines.find((line) => line.key === key)?.qty ?? 0;
}

export function setServiceQuantity(lines: ServiceCount[], key: ServiceKey, qty: number): ServiceCount[] {
  const next = Math.max(0, Math.min(99, Math.trunc(qty)));
  const rest = lines.filter((line) => line.key !== key);
  if (next <= 0) return rest;
  return [...rest, { key, qty: next }];
}

export function serviceLineTotal(qty: number, unitPrice: number): number {
  return qty * unitPrice;
}

/** Qty 1 keeps the bare name. Larger counts use "Pressning × 3". */
export function formatServiceCount(label: string, qty: number): string {
  if (qty <= 1) return label;
  return `${label} × ${qty}`;
}

const PRICE_KEY: Record<ServiceKey, string> = {
  pressning: "Pressning",
  starkning: "Stärkning",
  vikning: "Vikning",
  express: "Express",
};

export function servicePriceKey(key: ServiceKey): string {
  return PRICE_KEY[key];
}

/** What the receipt list and the order show. Qty 1 is the bare name. */
export function describeServiceLines(
  raw: unknown,
  labelFor: (key: ServiceKey) => string,
  moneyFor: (key: ServiceKey, qty: number) => string | null,
): string[] {
  const parsed = readServices(raw);
  if (!parsed.ok) return [];
  return parsed.lines.map((line) => {
    const label = formatServiceCount(labelFor(line.key), line.qty);
    const money = moneyFor(line.key, line.qty);
    return money ? `${label} · ${money}` : label;
  });
}

export function serviceQuantityRejection(raw: unknown): { error: string; status: 400 } | null {
  if (raw == null) return null;
  if (!readServices(raw).ok) return { error: "Ogiltigt antal", status: 400 };
  return null;
}

export function servicesForStorage(raw: unknown): ServiceCount[] {
  const parsed = readServices(raw);
  if (!parsed.ok) return [];
  return writeServices(parsed.lines);
}
