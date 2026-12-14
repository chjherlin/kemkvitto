"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { INK_DARK, INK_LIGHT, onBrand } from "@/lib/brand";
import { jost } from "@/lib/fonts";
import { useI18n } from "@/lib/i18n";
import type { QuantityPrompt } from "@/lib/service-quantity";
import { formatServiceCount } from "@/lib/service-counts";

export default function QuantityConfirm({
  prompt,
  brandColor,
  onChange,
  onConfirm,
}: {
  prompt: QuantityPrompt;
  brandColor: string;
  onChange: () => void;
  onConfirm: () => void;
}) {
  const { t } = useI18n();

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onChange();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onChange]);

  const names = prompt.excess
    .map((line) => formatServiceCount(t(`service.${line.key}` as "service.pressning"), line.qty))
    .join(", ");
  const pieceWord = prompt.pieces === 1 ? t("qty.piece") : t("qty.pieces");

  return createPortal(
    <div
      role="presentation"
      onClick={onChange}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 90,
        background: "color-mix(in srgb, var(--text) 35%, transparent)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="qty-title"
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "min(24rem, 100%)",
          background: INK_LIGHT,
          color: INK_DARK,
          borderRadius: "0.75rem",
          padding: "1.25rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem",
        }}
      >
        <h2 id="qty-title" style={{ margin: 0, fontFamily: jost.style.fontFamily, fontSize: "22px", fontWeight: 700 }}>
          {t("qty.title")}
        </h2>
        <p style={{ margin: 0, fontSize: "16px", lineHeight: 1.45 }}>
          {t("qty.chosen")} {names} {t("qty.but")} {prompt.pieces} {pieceWord}.
        </p>
        <button
          type="button"
          onClick={onChange}
          style={{
            minHeight: "56px",
            padding: "0.5rem 1rem",
            borderRadius: "0.75rem",
            border: "none",
            background: brandColor,
            color: onBrand(brandColor),
            fontSize: "16px",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {t("qty.change")}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          style={{
            minHeight: "56px",
            padding: "0.5rem 1rem",
            borderRadius: "0.75rem",
            border: "2px solid var(--border)",
            background: INK_LIGHT,
            color: INK_DARK,
            fontSize: "16px",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {t("qty.ok")}
        </button>
      </div>
    </div>,
    document.body,
  );
}
