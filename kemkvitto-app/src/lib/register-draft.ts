/** Registration fields that survive the trip to the colour picker. The password is never stored. */

export const REGISTER_DRAFT_KEY = "kemkvitto-register-draft";

export type RegisterDraft = {
  email: string;
  businessName: string;
  countryCode: string;
};

type DraftStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export function saveRegisterDraft(storage: DraftStorage | null, draft: RegisterDraft): void {
  if (!storage) return;
  try {
    storage.setItem(REGISTER_DRAFT_KEY, JSON.stringify({
      email: draft.email,
      businessName: draft.businessName,
      countryCode: draft.countryCode,
    }));
  } catch {
    // A blocked store just means the form starts empty.
  }
}

export function readRegisterDraft(storage: DraftStorage | null): RegisterDraft | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(REGISTER_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RegisterDraft>;
    if (typeof parsed.email !== "string" || typeof parsed.businessName !== "string" || typeof parsed.countryCode !== "string") {
      return null;
    }
    return {
      email: parsed.email,
      businessName: parsed.businessName,
      countryCode: parsed.countryCode,
    };
  } catch {
    return null;
  }
}

export function clearRegisterDraft(storage: DraftStorage | null): void {
  if (!storage) return;
  try {
    storage.removeItem(REGISTER_DRAFT_KEY);
  } catch {
    // Nothing to clear when storage is blocked.
  }
}
