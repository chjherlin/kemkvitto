/** Shared address rules for the form and POST /api/receipts. */

/** One list. Add a provider here and suggestions pick it up. */
export const COMMON_EMAIL_DOMAINS = [
  "gmail.com",
  "googlemail.com",
  "hotmail.com",
  "hotmail.se",
  "outlook.com",
  "outlook.se",
  "live.com",
  "live.se",
  "msn.com",
  "icloud.com",
  "me.com",
  "yahoo.com",
  "yahoo.se",
  "telia.com",
  "bredband.net",
  "comhem.se",
  "tele2.se",
  "spray.se",
  "protonmail.com",
  "proton.me",
  "hey.com",
  "aol.com",
] as const;

const KNOWN_DOMAINS = new Set<string>(COMMON_EMAIL_DOMAINS);

/** Longer suffixes first so `.comm` is not treated as `.co`. */
const ENDING_FIXES: [string, string][] = [
  [".comm", ".com"],
  [".con", ".com"],
  [".cmo", ".com"],
  [".vom", ".com"],
  [".xom", ".com"],
  [".co", ".com"],
  [".om", ".com"],
  [".sa", ".se"],
  [".ae", ".se"],
];

/**
 * Optimal string alignment (Damerau–Levenshtein): a swap of two adjacent
 * characters is one edit, not two.
 */
export function damerauLevenshtein(a: string, b: string): number {
  const n = a.length;
  const m = b.length;
  const d: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) d[i][0] = i;
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[n][m];
}

function endingCorrection(domain: string): string | null {
  for (const [bad, good] of ENDING_FIXES) {
    if (!domain.endsWith(bad)) continue;
    const candidate = domain.slice(0, -bad.length) + good;
    if (KNOWN_DOMAINS.has(candidate)) return candidate;
  }
  return null;
}

export function isValidCustomerEmail(value: string | null | undefined): boolean {
  const email = (value ?? "").trim();
  if (!email || email.length > 254 || /\s/.test(email)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** What POST /api/receipts returns before it writes anything. */
export function receiptEmailRejection(value: string | null | undefined): { status: 400; error: string } | null {
  if (isValidCustomerEmail(value)) return null;
  return { status: 400, error: "Ogiltig e-postadress" };
}

/** A tappable suggestion. Null means we do not guess. Never blocks sending. */
export function suggestEmail(value: string | null | undefined): string | null {
  const email = (value ?? "").trim().toLowerCase();
  const at = email.lastIndexOf("@");
  if (at < 1) return null;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (!domain || KNOWN_DOMAINS.has(domain)) return null;

  const fromEnding = endingCorrection(domain);
  const limit = domain.length <= 8 ? 1 : 2;
  let best: { domain: string; distance: number } | null = null;
  for (const known of COMMON_EMAIL_DOMAINS) {
    const distance = damerauLevenshtein(domain, known);
    if (distance === 0 || distance > limit) continue;
    if (!best || distance < best.distance) best = { domain: known, distance };
  }
  if (fromEnding && (!best || damerauLevenshtein(domain, fromEnding) <= best.distance)) {
    best = { domain: fromEnding, distance: damerauLevenshtein(domain, fromEnding) };
  }
  if (!best) return null;
  return `${local}@${best.domain}`;
}

/** The customer row is written only after the receipt mail went out. */
export function shouldSaveCustomer(emailSent: boolean): boolean {
  return emailSent === true;
}

/** "Kvitto skapat" is only for a receipt whose mail was sent. */
export function showCreatedReceipt(emailSent: boolean): boolean {
  return emailSent === true;
}

/** Reminder control on a past receipt. No address means a note, not a button. */
export function reminderControl(email: string | null | undefined, past: boolean): "hidden" | "note" | "button" {
  if (!past) return "hidden";
  if (!isValidCustomerEmail(email)) return "note";
  return "button";
}
