"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { INK_DARK, INK_LIGHT, onBrand } from "@/lib/brand";
import { jost } from "@/lib/fonts";
import { guideSampleHtml } from "@/lib/guide-sample";
import { GUIDE_STEPS, jumpGuide, moveGuide } from "@/lib/guide";
import { useI18n, type Locale } from "@/lib/i18n";

const SUPPORT_EMAIL = "legal@kemkvitto.se";
const STEP_KEYS = [1, 2, 3, 4, 5, 6] as const;

function art(step: number, brand: string) {
  const common = { width: 72, height: 56, viewBox: "0 0 72 56", "aria-hidden": true as const };
  if (step === 1) {
    return (
      <svg {...common}>
        <rect x="4" y="8" width="28" height="40" rx="3" fill={INK_LIGHT} stroke={brand} strokeWidth="2" />
        <path d="M10 18h16M10 26h12M10 34h14" stroke={INK_DARK} strokeWidth="2" />
        <rect x="38" y="16" width="30" height="22" rx="3" fill={brand} />
        <path d="M38 18l15 10 15-10" fill="none" stroke={INK_LIGHT} strokeWidth="2" />
      </svg>
    );
  }
  if (step === 2) {
    return (
      <svg {...common}>
        <circle cx="16" cy="28" r="10" fill={brand} />
        <circle cx="40" cy="28" r="10" fill={INK_LIGHT} stroke={brand} strokeWidth="2" />
        <circle cx="58" cy="20" r="6" fill={brand} opacity="0.45" />
        <path d="M8 48h56" stroke={INK_DARK} strokeWidth="2" />
      </svg>
    );
  }
  if (step === 3) {
    return (
      <svg {...common}>
        <rect x="6" y="10" width="18" height="22" rx="3" fill={brand} />
        <rect x="28" y="10" width="18" height="22" rx="3" fill={INK_LIGHT} stroke={brand} strokeWidth="2" />
        <rect x="50" y="10" width="16" height="22" rx="3" fill={brand} opacity="0.45" />
        <text x="12" y="48" fill={INK_DARK} fontSize="14" fontWeight="700">+1</text>
      </svg>
    );
  }
  if (step === 5) {
    return (
      <svg {...common}>
        <path d="M36 8a10 10 0 0 0-10 10v6l-4 6h28l-4-6v-6a10 10 0 0 0-10-10z" fill={brand} />
        <circle cx="36" cy="42" r="4" fill={INK_DARK} />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="24" cy="20" r="8" fill={brand} />
      <path d="M8 46c2-10 10-14 16-14s14 4 16 14" fill="none" stroke={brand} strokeWidth="2" />
      <circle cx="50" cy="22" r="6" fill={INK_DARK} />
      <path d="M40 46c1-7 6-10 10-10s9 3 10 10" fill="none" stroke={INK_DARK} strokeWidth="2" />
    </svg>
  );
}

export default function HowItWorks({
  open,
  onClose,
  brandColor,
}: {
  open: boolean;
  onClose: () => void;
  brandColor: string;
}) {
  const { t, locale } = useI18n();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (open) setStep(1);
  }, [open]);

  const sample = useMemo(
    () => (open && step === 4 ? guideSampleHtml(locale as Locale, brandColor) : ""),
    [open, step, locale, brandColor],
  );

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    dialog?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      const nodes = [...dialog.querySelectorAll<HTMLElement>("button, a[href], iframe")];
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  const titleKey = `guide.${step}.title` as "guide.1.title";
  const bodyKey = `guide.${step}.body` as "guide.1.body";
  const ink = onBrand(brandColor);

  return createPortal(
    <div
      role="presentation"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "color-mix(in srgb, var(--text) 35%, transparent)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-guide-step={step}
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "min(32rem, 100%)",
          maxHeight: "calc(100vh - 2rem)",
          overflow: "auto",
          background: INK_LIGHT,
          color: INK_DARK,
          borderRadius: "0.75rem",
          padding: "1rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem",
          outline: "none",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
          <h2 id={titleId} style={{ margin: 0, fontFamily: jost.style.fontFamily, fontSize: "22px", fontWeight: 700 }}>
            {t(titleKey)}
          </h2>
          <button type="button" aria-label={t("guide.close")} onClick={onClose} style={iconButton}>
            ✕
          </button>
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: "0.125rem" }}>
          {STEP_KEYS.map((index) => (
            <button
              key={index}
              type="button"
              aria-label={`${t("guide.step")} ${index}`}
              aria-current={index === step ? "step" : undefined}
              onClick={() => setStep(jumpGuide(index))}
              style={{ ...iconButton, minWidth: "44px" }}
            >
              <span
                style={{
                  width: index === step ? "10px" : "8px",
                  height: index === step ? "10px" : "8px",
                  borderRadius: "999px",
                  background: index === step ? brandColor : "var(--border)",
                  display: "block",
                }}
              />
            </button>
          ))}
        </div>
        {step !== 4 && <div style={{ display: "flex", justifyContent: "center" }}>{art(step, brandColor)}</div>}
        <p style={{ margin: 0, fontSize: "16px", lineHeight: 1.45 }}>{t(bodyKey)}</p>
        {step === 4 && (
          <iframe
            title={t("guide.mailFrame")}
            sandbox=""
            srcDoc={sample}
            style={{ width: "100%", height: "720px", flexShrink: 0, border: "1px solid var(--border)", borderRadius: "0.5rem", background: INK_LIGHT }}
          />
        )}
        {step === 6 && (
          <p style={{ margin: 0, fontSize: "16px", lineHeight: 1.45 }}>
            {t("guide.6.help")}{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} style={{ color: INK_DARK }}>{SUPPORT_EMAIL}</a>
            {". "}
            <Link href="/privacy" style={{ color: INK_DARK }}>{t("guide.6.privacy")}</Link>
          </p>
        )}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          <button type="button" onClick={() => setStep(moveGuide(step, "back"))} disabled={step === 1} style={quietButton}>
            {t("guide.back")}
          </button>
          <button type="button" onClick={onClose} style={quietButton}>
            {t("guide.skip")}
          </button>
          <button
            type="button"
            onClick={() => {
              if (step === GUIDE_STEPS) onClose();
              else setStep(moveGuide(step, "next"));
            }}
            style={{ ...quietButton, background: brandColor, color: ink, border: "none", marginLeft: "auto" }}
          >
            {step === GUIDE_STEPS ? t("guide.done") : t("guide.next")}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

const iconButton: CSSProperties = {
  minWidth: "44px",
  minHeight: "44px",
  padding: 0,
  border: "none",
  background: "transparent",
  color: INK_DARK,
  fontSize: "18px",
  fontWeight: 700,
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
};

const quietButton: CSSProperties = {
  minHeight: "44px",
  padding: "0.4rem 0.9rem",
  borderRadius: "0.75rem",
  border: "2px solid var(--border)",
  background: INK_LIGHT,
  color: INK_DARK,
  fontSize: "16px",
  fontWeight: 700,
  cursor: "pointer",
};
