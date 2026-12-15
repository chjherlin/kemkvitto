"use client";

import { useI18n } from "@/lib/i18n";
import { onBrand } from "@/lib/brand";
import { formatLaundryMoney } from "@/lib/laundry-defaults";

interface BottomBarProps {
  garmentCount: number;
  total: number;
  brandColor: string;
  submitting: boolean;
  disabled: boolean;
  customerName?: string;
  customerEmail?: string;
  onSubmit: () => void;
  showPrices?: boolean;
  omitTotal?: boolean;
  countryCode?: string | null;
}

export default function BottomBar({
  garmentCount,
  total,
  brandColor,
  submitting,
  disabled,
  customerName,
  customerEmail,
  onSubmit,
  showPrices = true,
  omitTotal = false,
  countryCode = null,
}: BottomBarProps) {
  const { t } = useI18n();

  return (
    <div className="pos-bottom-bar">
      <div className="pos-bottom-info">
          <span className="font-semibold" style={{ color: "var(--text-muted)", fontSize: "16px" }}>
            {garmentCount} {garmentCount === 1 ? t("order.item") : t("order.items")}
          </span>
        {customerName && (
          <span className="text-xs font-medium" style={{ color: "var(--text-light)" }}>
            · {customerName}
            {customerEmail && (
              <span style={{ color: brandColor, marginLeft: "0.25rem" }}>
                ✉
              </span>
            )}
          </span>
        )}
      </div>
      <div className="pos-bottom-right">
        {showPrices && omitTotal && (
          <p style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: "var(--text)", maxWidth: "14rem" }}>
            {t("price.byLaundry")}
          </p>
        )}
        {showPrices && !omitTotal && (
          <div className="pos-bottom-total">
            <span className="uppercase tracking-wider" style={{ color: "var(--text-light)", fontSize: "16px" }}>
              {t("order.total")}
            </span>
            <span className="font-receipt text-2xl font-bold" style={{ color: brandColor }}>
              {total > 0 ? formatLaundryMoney(total, countryCode) : "—"}
            </span>
          </div>
        )}
        <button
          type="button"
          disabled={disabled}
          onClick={onSubmit}
          className="pos-submit-btn"
          style={{
            backgroundColor: disabled ? "var(--border)" : brandColor,
            color: disabled ? "var(--text-light)" : onBrand(brandColor),
            boxShadow: disabled ? "none" : `0 4px 20px ${brandColor}40`,
          }}
        >
          {submitting ? t("order.submitting") : t("order.submit")}
        </button>
      </div>
    </div>
  );
}
