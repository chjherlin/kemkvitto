"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { INK_DARK, INK_LIGHT, onBrand } from "@/lib/brand";
import { jost } from "@/lib/fonts";
import { useI18n } from "@/lib/i18n";

type DirectoryCustomer = {
  id: string;
  name: string | null;
  email: string;
};

export default function CustomerDirectory({ brandColor }: { brandColor: string }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [customers, setCustomers] = useState<DirectoryCustomer[]>([]);
  const [pending, setPending] = useState<DirectoryCustomer | null>(null);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const handle = setTimeout(() => {
      const q = query.trim();
      fetch(`/api/customers/directory?q=${encodeURIComponent(q)}`)
        .then((response) => response.json())
        .then((data) => setCustomers(Array.isArray(data.customers) ? data.customers : []))
        .catch(() => setCustomers([]));
    }, 200);
    return () => clearTimeout(handle);
  }, [query, reload]);

  useEffect(() => {
    if (!pending) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setPending(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [pending]);

  async function confirmRemove() {
    if (!pending) return;
    setRemoving(true);
    setError("");
    const response = await fetch(`/api/customers/${pending.id}`, { method: "DELETE" });
    setRemoving(false);
    if (!response.ok) {
      setError(t("customers.removeError"));
      return;
    }
    setPending(null);
    setReload((value) => value + 1);
  }

  return (
    <section className="rounded-2xl bg-white p-4" style={{ border: "1px solid var(--border)" }}>
      <h2 className="text-base font-bold" style={{ fontFamily: jost.style.fontFamily }}>{t("customers.section")}</h2>
      <label className="mt-3 block text-base font-medium">
        {t("customers.search")}
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="mt-1 w-full rounded-xl border-2 bg-white px-4 text-base"
          style={{ borderColor: "var(--border)", minHeight: "56px", color: INK_DARK }}
        />
      </label>
      {error && <p role="alert" className="mt-3 text-base" style={{ color: "var(--text)" }}>{error}</p>}
      {customers.length === 0 ? (
        <p className="mt-4 text-base" style={{ color: "var(--text)" }}>{t("customers.empty")}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {customers.map((customer) => (
            <li key={customer.id} className="flex items-center gap-3" style={{ borderTop: "1px solid var(--border)", paddingTop: "0.75rem" }}>
              <span className="min-w-0 flex-1">
                {customer.name && <span className="block text-base font-bold" style={{ overflowWrap: "anywhere" }}>{customer.name}</span>}
                <span className="block text-base" style={{ overflowWrap: "anywhere" }}>{customer.email}</span>
              </span>
              <button
                type="button"
                onClick={() => { setError(""); setPending(customer); }}
                className="rounded-xl border-2 bg-white px-3 text-base font-semibold"
                style={{ borderColor: INK_DARK, color: INK_DARK, minHeight: "56px" }}
              >
                {t("customers.remove")}
              </button>
            </li>
          ))}
        </ul>
      )}
      {pending && createPortal(
        <div
          role="presentation"
          onClick={() => { if (!removing) setPending(null); }}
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
            aria-labelledby="customer-remove-title"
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
            <h2 id="customer-remove-title" style={{ margin: 0, fontFamily: jost.style.fontFamily, fontSize: "22px", fontWeight: 700 }}>
              {t("typo.title")}
            </h2>
            <p style={{ margin: 0, fontSize: "16px", lineHeight: 1.45 }}>{t("customers.confirmBody")}</p>
            <button
              type="button"
              disabled={removing}
              onClick={() => { void confirmRemove(); }}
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
              {t("customers.remove")}
            </button>
            <button
              type="button"
              disabled={removing}
              onClick={() => setPending(null)}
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
              {t("customers.cancel")}
            </button>
          </div>
        </div>,
        document.body,
      )}
    </section>
  );
}
