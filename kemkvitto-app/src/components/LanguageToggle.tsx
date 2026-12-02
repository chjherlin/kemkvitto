"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useI18n, type Locale } from "@/lib/i18n";

/** Add a language here and in the translation tables. */
export const LANGUAGES: { code: Locale; native: string; short: string }[] = [
  { code: "sv", native: "Svenska", short: "SV" },
  { code: "en", native: "English", short: "EN" },
  { code: "da", native: "Dansk", short: "DA" },
  { code: "no", native: "Norsk", short: "NO" },
];

export default function LanguageToggle({ color, large }: { color?: string; large?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = LANGUAGES.find((language) => language.code === locale) ?? LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  function move(event: KeyboardEvent) {
    const index = Math.max(0, LANGUAGES.findIndex((language) => language.code === locale));
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setOpen(true);
      const next = event.key === "ArrowDown"
        ? (index + 1) % LANGUAGES.length
        : event.key === "ArrowUp"
          ? (index - 1 + LANGUAGES.length) % LANGUAGES.length
          : event.key === "Home"
            ? 0
            : LANGUAGES.length - 1;
      setLocale(LANGUAGES[next].code);
      return;
    }
    if (event.key === "Escape") setOpen(false);
    if ((event.key === "Enter" || event.key === " ") && open) {
      event.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div ref={root} className="lang-switch" style={{ color: color ?? "currentColor" }}>
      <button
        type="button"
        className="lang-switch-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={move}
        style={{ minHeight: large ? 56 : 44, fontSize: large ? 18 : 16, paddingInline: large ? "0.75rem" : "0.35rem" }}
      >
        <svg width={large ? 22 : 16} height={large ? 22 : 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
        {current.short}
      </button>
      {open && (
        <ul id={listId} role="listbox" aria-label={t("nav.language")} className="lang-switch-list">
          {LANGUAGES.map((language) => (
            <li key={language.code} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={language.code === locale}
                onClick={() => {
                  setLocale(language.code);
                  setOpen(false);
                }}
              >
                {language.native}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
