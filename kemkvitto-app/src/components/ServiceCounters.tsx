"use client";

import { onBrand } from "@/lib/brand";
import { useI18n } from "@/lib/i18n";
import { formatLaundryMoney } from "@/lib/laundry-defaults";
import {
  SERVICE_KEYS,
  formatServiceCount,
  serviceLineTotal,
  servicePriceKey,
  serviceQuantity,
  setServiceQuantity,
  type ServiceCount,
} from "@/lib/service-counts";

export default function ServiceCounters({
  lines,
  onChange,
  priceList,
  brandColor,
  countryCode,
  showPrices,
}: {
  lines: ServiceCount[];
  onChange: (lines: ServiceCount[]) => void;
  priceList: Record<string, number>;
  brandColor: string;
  countryCode?: string | null;
  showPrices: boolean;
}) {
  const { t } = useI18n();
  const ink = onBrand(brandColor);

  return (
    <div className="pos-services-strip">
      {SERVICE_KEYS.map((key) => {
        const qty = serviceQuantity(lines, key);
        const unit = priceList[servicePriceKey(key)] ?? 0;
        const lineTotal = serviceLineTotal(qty, unit);
        const label = t(`service.${key}`);
        const shown = formatServiceCount(label, qty > 0 ? qty : 1);
        const money = qty > 0 ? lineTotal : unit;
        return (
          <div
            key={key}
            className="pos-service-chip"
            style={{
              borderColor: qty > 0 ? brandColor : "var(--border)",
              backgroundColor: qty > 0 ? `color-mix(in srgb, ${brandColor} 12%, white)` : "var(--bg-card)",
              color: qty > 0 ? brandColor : "var(--text)",
            }}
          >
            <span>{shown}</span>
            {showPrices && money > 0 && (
              <span className="pos-service-price">{formatLaundryMoney(money, countryCode)}</span>
            )}
            <div className="pos-service-stepper">
              {qty > 0 && (
                <button
                  type="button"
                  className="pos-service-step"
                  aria-label={`− ${label}`}
                  onClick={() => onChange(setServiceQuantity(lines, key, qty - 1))}
                >
                  −
                </button>
              )}
              <button
                type="button"
                className="pos-service-step"
                aria-label={`+ ${label}`}
                disabled={qty >= 99}
                onClick={() => onChange(setServiceQuantity(lines, key, qty + 1))}
                style={{ background: brandColor, color: ink, borderColor: brandColor }}
              >
                +
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
