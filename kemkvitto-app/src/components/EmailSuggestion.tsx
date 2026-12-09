"use client";

import { emailSuggestionTone } from "@/lib/brand";
import { suggestEmail } from "@/lib/email-address";
import { useI18n } from "@/lib/i18n";

export default function EmailSuggestion({
  value,
  onPick,
  brandColor,
  dismissed = false,
  onDismiss,
}: {
  value: string;
  onPick: (email: string) => void;
  brandColor?: string;
  dismissed?: boolean;
  onDismiss?: () => void;
}) {
  const { t } = useI18n();
  const suggestion = suggestEmail(value);
  if (!suggestion || dismissed) return null;
  const tone = emailSuggestionTone(brandColor);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "stretch",
        minHeight: "44px",
        marginTop: "0.25rem",
        background: tone.background,
        color: tone.foreground,
        borderRadius: "0.5rem",
        overflow: "hidden",
      }}
    >
      <button
        type="button"
        onClick={() => onPick(suggestion)}
        style={{
          flex: 1,
          minHeight: "44px",
          padding: "0.25rem 0.75rem",
          background: "transparent",
          border: "none",
          color: "inherit",
          fontSize: "16px",
          fontWeight: 600,
          textAlign: "left",
          cursor: "pointer",
        }}
      >
        <span aria-hidden="true" style={{ fontWeight: 800, marginRight: "0.4rem" }}>!</span>
        {t("email.didYouMean")} {suggestion}?
      </button>
      {onDismiss && (
        <button
          type="button"
          aria-label={t("email.dismissSuggestion")}
          onClick={onDismiss}
          style={{
            minWidth: "44px",
            minHeight: "44px",
            background: "transparent",
            border: "none",
            color: "inherit",
            fontSize: "20px",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}
