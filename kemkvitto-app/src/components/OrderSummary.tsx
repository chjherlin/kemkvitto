"use client";

import { memo } from "react";
import { useI18n } from "@/lib/i18n";
import { formatLaundryMoney, isUnpricedGarment } from "@/lib/laundry-defaults";

export interface OrderItem {
  garment: string;
  qty: number;
  unitPrice: number;
}

export interface ServiceLine {
  key: string;
  label: string;
  price: number;
}

interface OrderSummaryProps {
  items: OrderItem[];
  total: number;
  brandColor: string;
  onRemove: (garment: string) => void;
  onQtyChange: (garment: string, qty: number) => void;
  serviceLines?: ServiceLine[];
  showPrices?: boolean;
  omitTotal?: boolean;
  countryCode?: string | null;
}

function OrderSummary({
  items,
  total,
  brandColor,
  onRemove,
  onQtyChange,
  serviceLines,
  showPrices = true,
  omitTotal = false,
  countryCode = null,
}: OrderSummaryProps) {
  const { t, tGarment } = useI18n();

  const pricedServices = serviceLines?.filter((line) => line.label) ?? [];
  if (items.length === 0 && pricedServices.length === 0) {
    return (
      <div className="pos-order-empty">
        <span style={{ color: "var(--text-light)", fontSize: "16px" }}>
          {t("order.empty")}
        </span>
      </div>
    );
  }

  return (
    <div className="pos-order-list">
      {items.map((item) => {
        const lineTotal = item.unitPrice * item.qty;
        const showLinePrice = showPrices && !isUnpricedGarment(item.garment) && lineTotal > 0;
        return (
          <div key={item.garment} className="pos-order-line">
            <div className="pos-order-line-left">
              <div className="pos-order-qty-controls">
                <button
                  type="button"
                  className="pos-qty-btn"
                  onClick={() => {
                    if (item.qty <= 1) onRemove(item.garment);
                    else onQtyChange(item.garment, item.qty - 1);
                  }}
                  style={{ color: "var(--text-muted)" }}
                >
                  -
                </button>
                <span className="font-receipt text-sm font-bold" style={{ color: "var(--text)", minWidth: "1.5rem", textAlign: "center", display: "inline-block" }}>
                  {item.qty}
                </span>
                <button
                  type="button"
                  className="pos-qty-btn"
                  onClick={() => onQtyChange(item.garment, item.qty + 1)}
                  style={{ color: "var(--text-muted)" }}
                >
                  +
                </button>
              </div>
              <span className="font-semibold" style={{ color: "var(--text)", fontSize: "16px" }}>
                {tGarment(item.garment)}
              </span>
            </div>
            <div className="pos-order-line-right">
              {showLinePrice && (
                <span className="font-receipt text-sm font-medium" style={{ color: "var(--text-muted)", minWidth: "3.5rem", textAlign: "right" }}>
                  {formatLaundryMoney(lineTotal, countryCode)}
                </span>
              )}
              <button
                type="button"
                onClick={() => onRemove(item.garment)}
                className="pos-remove-btn"
                style={{ color: "var(--text-light)" }}
              >
                ×
              </button>
            </div>
          </div>
        );
      })}

      {/* Service lines */}
      {pricedServices.length > 0 && (
        <div style={{ borderTop: "1px dashed var(--border)", paddingTop: "0.375rem" }}>
          {pricedServices.map((svc) => (
            <div key={svc.key} className="pos-order-line">
              <span className="font-medium" style={{ color: "var(--text-muted)", fontSize: "16px" }}>
                {svc.label}
              </span>
              {showPrices && svc.price > 0 && (
                <span className="font-receipt font-medium" style={{ color: "var(--text-muted)", fontSize: "16px" }}>
                  {formatLaundryMoney(svc.price, countryCode)}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Totals */}
      {showPrices && omitTotal && (
        <div style={{ borderTop: "2px solid var(--border)", marginTop: "0.5rem", paddingTop: "0.625rem" }}>
          <p style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: "var(--text)" }}>{t("price.byLaundry")}</p>
          <p style={{ margin: "0.25rem 0 0", fontSize: "16px", color: "var(--text-muted)" }}>{t("price.omittedHint")}</p>
        </div>
      )}
      {showPrices && !omitTotal && total > 0 && (
        <div style={{ borderTop: "2px solid var(--border)", marginTop: "0.5rem", paddingTop: "0.625rem" }}>
          <div className="pos-order-line">
            <span className="uppercase tracking-wider" style={{ color: "var(--text-light)", fontSize: "16px" }}>{t("order.total")}</span>
            <span className="font-receipt text-lg font-bold" style={{ color: brandColor }}>
              {formatLaundryMoney(total, countryCode)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default memo(OrderSummary);
