export const GUIDE_STEPS = 6;
export const GUIDE_SEEN_KEY = "kemkvitto.howItWorksSeen";

interface GuideStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function readGuideSeen(storage: GuideStorage | null): boolean {
  try {
    return storage?.getItem(GUIDE_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeGuideSeen(storage: GuideStorage | null): void {
  try {
    storage?.setItem(GUIDE_SEEN_KEY, "1");
  } catch {
    // Private mode. The button can still open the guide.
  }
}

/** First sign-in on this device. A later visit does not open it again. */
export function shouldAutoOpen(seen: boolean): boolean {
  return !seen;
}

export function moveGuide(step: number, direction: "next" | "back"): number {
  if (direction === "back") return Math.max(1, step - 1);
  return Math.min(GUIDE_STEPS, step + 1);
}

export function jumpGuide(step: number): number {
  if (!Number.isInteger(step)) return 1;
  return Math.min(GUIDE_STEPS, Math.max(1, step));
}
