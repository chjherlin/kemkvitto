export const GUIDE_STEPS = 6;
export const GUIDE_SEEN_KEY = "kemkvitto.howItWorksSeen";

/** Fixed dialog. The footer stays put; only the middle zone scrolls. */
export const GUIDE_DIALOG_WIDTH = "min(32rem, calc(100% - 2rem))";
export const GUIDE_DIALOG_HEIGHT = "min(36rem, calc(100dvh - 2rem))";
/** Same figure height on every step except the cropped mail. */
export const GUIDE_FIGURE_PX = 140;
/** Top of the example mail. The rest is only hinted at by a fade. */
export const GUIDE_MAIL_CROP_PX = 260;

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

/** First sign-in on this device, and only after the laundry has paid or is trialing. */
export function shouldAutoOpen(seen: boolean, status?: string | null): boolean {
  if (seen) return false;
  return status === "trialing" || status === "active";
}

export function moveGuide(step: number, direction: "next" | "back"): number {
  if (direction === "back") return Math.max(1, step - 1);
  return Math.min(GUIDE_STEPS, step + 1);
}

export function jumpGuide(step: number): number {
  if (!Number.isInteger(step)) return 1;
  return Math.min(GUIDE_STEPS, Math.max(1, step));
}
