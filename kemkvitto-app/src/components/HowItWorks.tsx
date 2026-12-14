"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { INK_DARK, INK_LIGHT, PALETTE, onBrand } from "@/lib/brand";
import { jost, mono } from "@/lib/fonts";
import { guideSampleHtml } from "@/lib/guide-sample";
import {
  GUIDE_DIALOG_HEIGHT,
  GUIDE_DIALOG_WIDTH,
  GUIDE_FIGURE_PX,
  GUIDE_MAIL_CROP_PX,
  GUIDE_STEPS,
  jumpGuide,
  moveGuide,
} from "@/lib/guide";
import { useI18n, type Locale } from "@/lib/i18n";
import { examplePrices, formatLaundryMoney } from "@/lib/laundry-defaults";
import { formatReceiptNumber } from "@/lib/receipt-number";
import { formatServiceCount } from "@/lib/service-counts";

const SUPPORT_EMAIL = "legal@kemkvitto.se";
const STEP_KEYS = [1, 2, 3, 4, 5, 6] as const;

function Figure({ children, height, pad = true }: { children: ReactNode; height: number; pad?: boolean }) {
  return (
    <div
      aria-hidden="true"
      inert
      style={{
        height,
        flexShrink: 0,
        overflow: "hidden",
        borderRadius: "0.75rem",
        border: "1px solid var(--border)",
        background: "var(--bg)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.5rem",
        padding: pad ? "0.5rem" : 0,
      }}
    >
      {children}
    </div>
  );
}

function GuideArt({
  step,
  brandColor,
  sample,
}: {
  step: number;
  brandColor: string;
  sample: string;
}) {
  const { t, tGarment } = useI18n();
  const ink = onBrand(brandColor);
  const shirtPrice = formatLaundryMoney(examplePrices("SE").Skjorta, "SE");

  if (step === 4) {
    return (
      <Figure height={GUIDE_MAIL_CROP_PX} pad={false}>
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
          <iframe
            title={t("guide.mailFrame")}
            sandbox=""
            scrolling="no"
            tabIndex={-1}
            srcDoc={sample}
            style={{
              width: "100%",
              height: "640px",
              border: "none",
              pointerEvents: "none",
              background: INK_LIGHT,
              position: "relative",
              zIndex: 0,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: "88px",
              zIndex: 1,
              background: `linear-gradient(to bottom, transparent, ${INK_LIGHT} 62%)`,
              pointerEvents: "none",
            }}
          />
        </div>
      </Figure>
    );
  }

  if (step === 1) {
    return (
      <Figure height={GUIDE_FIGURE_PX}>
        <div style={{ width: "4.5rem", height: "6.5rem", borderRadius: "0.4rem", background: INK_LIGHT, border: `2px solid ${brandColor}`, padding: "0.4rem", fontSize: "16px" }}>
          <div style={{ height: "6px", background: brandColor, marginBottom: "0.35rem" }} />
          <div style={{ height: "4px", background: "var(--border)", marginBottom: "0.25rem" }} />
          <div style={{ height: "4px", background: "var(--border)", width: "70%" }} />
        </div>
        <div
          className="pos-submit-btn"
          style={{ background: brandColor, color: ink, fontSize: "16px", minHeight: "56px", display: "flex", alignItems: "center", padding: "0 0.8rem" }}
        >
          {t("order.submit")}
        </div>
      </Figure>
    );
  }

  if (step === 2) {
    return (
      <Figure height={GUIDE_FIGURE_PX}>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", width: "100%" }}>
          <div style={{ display: "flex", gap: "0.35rem", justifyContent: "center" }}>
            {PALETTE.slice(0, 6).map((color) => (
              <span
                key={color.id}
                style={{
                  width: "22px",
                  height: "22px",
                  borderRadius: "999px",
                  background: color.hex,
                  boxShadow: color.hex.toLowerCase() === brandColor.toLowerCase() ? `0 0 0 2px ${INK_LIGHT}, 0 0 0 4px ${brandColor}` : undefined,
                }}
              />
            ))}
          </div>
          <div style={{ display: "flex", gap: "0.5rem", justifyContent: "center" }}>
            <div className="pos-garment-tile" style={{ width: "7rem", minHeight: "4.5rem", borderColor: brandColor, color: brandColor, padding: "0.4rem" }}>
              <span className="pos-tile-name">{tGarment("Skjorta")}</span>
              <span className="pos-tile-price" style={{ fontFamily: mono.style.fontFamily }}>{shirtPrice}</span>
            </div>
            <div className="pos-garment-tile" style={{ width: "7rem", minHeight: "4.5rem", padding: "0.4rem" }}>
              <span className="pos-tile-name">{tGarment("Kavaj")}</span>
            </div>
          </div>
        </div>
      </Figure>
    );
  }

  if (step === 3) {
    return (
      <Figure height={GUIDE_FIGURE_PX}>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", width: "100%", alignItems: "center" }}>
          <div className="pos-service-chip" style={{ flexDirection: "row", minHeight: "44px", width: "100%", borderColor: brandColor, color: brandColor, gap: "0.5rem" }}>
            <span style={{ fontSize: "16px" }}>{formatServiceCount(t("service.pressning"), 3)}</span>
            <span className="pos-service-step" style={{ width: "36px", minWidth: "36px", height: "36px", minHeight: "36px", background: brandColor, color: ink, borderColor: brandColor }}>+</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
            <span className="pos-counter-btn">−</span>
            <span className="pos-counter-input" style={{ fontFamily: mono.style.fontFamily, fontSize: "16px", width: "4.5rem" }}>{formatReceiptNumber(60)}</span>
            <span className="pos-counter-btn">+</span>
          </div>
          <div className="pos-input" style={{ width: "100%", fontSize: "16px", minHeight: "36px" }}>{t("customer.email")}</div>
        </div>
      </Figure>
    );
  }

  if (step === 5) {
    return (
      <Figure height={GUIDE_FIGURE_PX}>
        <div className="receipt-card" style={{ width: "100%", background: INK_LIGHT, padding: "0.5rem", border: "1px solid var(--border)", borderRadius: "0.75rem" }}>
          <div style={{ fontFamily: mono.style.fontFamily, fontWeight: 700, fontSize: "16px" }}>#{formatReceiptNumber(60)}</div>
          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", marginTop: "0.35rem" }}>
            <span style={{ fontSize: "16px", fontWeight: 700, border: `2px solid ${brandColor}`, borderRadius: "0.6rem", padding: "0.2rem 0.5rem" }}>{t("receipts.sendReminder")}</span>
            <span style={{ fontSize: "16px", fontWeight: 700 }}>✓ {t("receipts.reminderSent")}</span>
          </div>
        </div>
      </Figure>
    );
  }

  return (
    <Figure height={GUIDE_FIGURE_PX}>
      <div style={{ width: "100%" }}>
        <div className="pos-input" style={{ fontSize: "16px", minHeight: "40px" }}>{t("customer.searchPlaceholder")}</div>
        <div style={{ marginTop: "0.35rem", background: INK_LIGHT, border: "1px solid var(--border)", borderRadius: "0.5rem", padding: "0.35rem 0.6rem", fontSize: "16px", fontWeight: 700 }}>
          anna@example.com
        </div>
      </div>
    </Figure>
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
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (open) setStep(1);
  }, [open]);

  useEffect(() => {
    scrollerRef.current?.scrollTo(0, 0);
  }, [step]);

  const sample = useMemo(
    () => (open ? guideSampleHtml(locale as Locale, brandColor) : ""),
    [open, locale, brandColor],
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
      const nodes = [...dialog.querySelectorAll<HTMLElement>("button, a[href]")]
        .filter((node) => !node.closest("[inert]"));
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
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-guide-step={step}
        data-guide-dialog=""
        onClick={(event) => event.stopPropagation()}
        style={{
          width: GUIDE_DIALOG_WIDTH,
          height: GUIDE_DIALOG_HEIGHT,
          boxSizing: "border-box",
          overflow: "hidden",
          background: INK_LIGHT,
          color: INK_DARK,
          borderRadius: "0.75rem",
          padding: "0.75rem 1rem",
          display: "flex",
          flexDirection: "column",
          outline: "none",
        }}
      >
        <div style={{ flexShrink: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
            <h2 id={titleId} style={{ margin: 0, fontFamily: jost.style.fontFamily, fontSize: "22px", fontWeight: 700, lineHeight: 1.2 }}>
              {t(titleKey)}
            </h2>
            <button type="button" aria-label={t("guide.close")} onClick={onClose} style={iconButton}>
              ✕
            </button>
          </div>
          <div style={{ display: "flex", justifyContent: "center" }}>
            {STEP_KEYS.map((index) => (
              <button
                key={index}
                type="button"
                aria-label={`${t("guide.step")} ${index}`}
                aria-current={index === step ? "step" : undefined}
                onClick={() => setStep(jumpGuide(index))}
                style={iconButton}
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
        </div>

        <div ref={scrollerRef} style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.75rem", padding: "0.25rem 0" }}>
          <GuideArt step={step} brandColor={brandColor} sample={sample} />
          {step === 4 && (
            <p style={{ margin: 0, fontSize: "16px", color: "var(--text-muted)" }}>{t("guide.preview")}</p>
          )}
          <p style={{ margin: 0, fontSize: "16px", lineHeight: 1.45 }}>{t(bodyKey)}</p>
          {step === 6 && (
            <p style={{ margin: 0, fontSize: "16px", lineHeight: 1.45 }}>
              {t("guide.6.help")}{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} style={{ color: INK_DARK }}>{SUPPORT_EMAIL}</a>
              {". "}
              <Link href="/privacy" style={{ color: INK_DARK }}>{t("guide.6.privacy")}</Link>
            </p>
          )}
        </div>

        <div style={{ flexShrink: 0, display: "flex", flexWrap: "nowrap", alignItems: "center", gap: "0.4rem", paddingTop: "0.5rem" }}>
          <button type="button" onClick={() => setStep(moveGuide(step, "back"))} disabled={step === 1} style={quietButton}>
            {t("guide.back")}
          </button>
          <button type="button" onClick={onClose} style={quietButton}>
            {t("guide.skip")}
          </button>
          <button
            type="button"
            data-guide-next=""
            onClick={() => {
              if (step === GUIDE_STEPS) onClose();
              else setStep(moveGuide(step, "next"));
            }}
            style={{ ...quietButton, background: brandColor, color: ink, border: "none", marginLeft: "auto", flexShrink: 0, minWidth: "6.5rem", textAlign: "center" }}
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
  flexShrink: 0,
};

const quietButton: CSSProperties = {
  minHeight: "44px",
  padding: "0.25rem 0.55rem",
  borderRadius: "0.75rem",
  border: "2px solid var(--border)",
  background: INK_LIGHT,
  color: INK_DARK,
  fontSize: "16px",
  fontWeight: 700,
  cursor: "pointer",
  whiteSpace: "nowrap",
};
