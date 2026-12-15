/** Pieces a service can reasonably apply to. Packages count their contents. */

const PACK_PIECES: Record<string, number> = {
  "5 Skjortor": 5,
  "5 Skjortor galge": 5,
  "5 Skjortor vikta": 5,
  "10 Skjortor": 10,
  "10 Skjortor galge": 10,
  "10 Skjortor vikta": 10,
  "Skjorta ×5": 5,
  "Skjorta ×10": 10,
};

const SPECIAL = "Annat/Special";

export interface PieceLine {
  name: string;
  qty: number;
}

export interface ServiceQty {
  key: string;
  qty: number;
}

export interface QuantityPrompt {
  key: string;
  pieces: number;
  excess: ServiceQty[];
}

export function piecesInLine(name: string, qty: number): number {
  if (!Number.isFinite(qty) || qty <= 0) return 0;
  if (name === SPECIAL) return qty;
  const pack = PACK_PIECES[name];
  if (pack) return pack * qty;
  return qty;
}

export function garmentPieceCount(lines: PieceLine[]): number {
  return lines.reduce((sum, line) => sum + piecesInLine(line.name, line.qty), 0);
}

export function excessServices(lines: PieceLine[], services: ServiceQty[]): ServiceQty[] {
  const pieces = garmentPieceCount(lines);
  return services
    .filter((service) => Number.isInteger(service.qty) && service.qty > pieces)
    .map((service) => ({ key: service.key, qty: service.qty }));
}

/** Same garment total and the same service quantities. */
export function quantityCombinationKey(lines: PieceLine[], services: ServiceQty[]): string {
  const pieces = garmentPieceCount(lines);
  const counts = services
    .filter((service) => service.qty > 0)
    .map((service) => `${service.key}:${service.qty}`)
    .sort()
    .join(",");
  return `${pieces}|${counts}`;
}

export function quantityPrompt(input: {
  lines: PieceLine[];
  services: ServiceQty[];
  accepted: ReadonlySet<string>;
}): QuantityPrompt | null {
  const excess = excessServices(input.lines, input.services);
  if (excess.length === 0) return null;
  const key = quantityCombinationKey(input.lines, input.services);
  if (input.accepted.has(key)) return null;
  return { key, pieces: garmentPieceCount(input.lines), excess };
}

/** "Change" sends nothing. "It's right" sends and remembers this combination. */
export function applyQuantityChoice(
  choice: "change" | "confirm",
  prompt: QuantityPrompt,
): { send: boolean; remember: string | null } {
  if (choice === "change") return { send: false, remember: null };
  return { send: true, remember: prompt.key };
}
