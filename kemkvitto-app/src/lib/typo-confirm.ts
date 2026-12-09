export interface TypoPrompt {
  typed: string;
  suggestion: string;
}

/**
 * Ask only when a suggestion is showing and the laundry has neither dismissed
 * it nor already chosen "send anyway" for this exact address.
 */
export function typoPrompt(input: {
  email: string;
  suggestion: string | null;
  dismissed: ReadonlySet<string>;
  sentAnyway: ReadonlySet<string>;
}): TypoPrompt | null {
  const typed = input.email.trim();
  if (!typed || !input.suggestion) return null;
  const key = typed.toLowerCase();
  if (input.dismissed.has(key) || input.sentAnyway.has(key)) return null;
  return { typed, suggestion: input.suggestion };
}

export function applyTypoChoice(
  choice: "use" | "anyway",
  prompt: TypoPrompt,
): { email: string; rememberAnyway: string | null } {
  if (choice === "use") return { email: prompt.suggestion, rememberAnyway: null };
  return { email: prompt.typed, rememberAnyway: prompt.typed.toLowerCase() };
}
