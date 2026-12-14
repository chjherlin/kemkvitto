"use client";

import { useEffect, useState, useCallback } from "react";
import { signOut, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import KemkvittoLogo from "@/components/KemkvittoLogo";
import AppMenu from "@/components/AppMenu";
import WideNav from "@/components/WideNav";
import { useI18n } from "@/lib/i18n";
import { pricesEnabled } from "@/lib/prices";
import { compareReceiptNumbersDesc, formatReceiptNumber } from "@/lib/receipt-number";
import { formatLaundryMoney, garmentUnitPrice } from "@/lib/laundry-defaults";
import { amountToStore, omitsTotal, type TotalLine } from "@/lib/receipt-total";
import { DEFAULT_BRAND, INK_DARK, INK_LIGHT, PALETTE, brandTheme, onBrand } from "@/lib/brand";
import { formatReminderDate, garmentSummary, isPromisedDatePast, utcTodayISO } from "@/lib/reminder-list";
import { figtree, jost, mono } from "@/lib/fonts";
import EmailSuggestion from "@/components/EmailSuggestion";
import ServiceCounters from "@/components/ServiceCounters";
import QuantityConfirm from "@/components/QuantityConfirm";
import {
  describeServiceLines,
  readServices,
  serviceLineTotal,
  servicePriceKey,
  writeServices,
  type ServiceCount,
} from "@/lib/service-counts";
import { isValidCustomerEmail, reminderControl } from "@/lib/email-address";
import { applyQuantityChoice, quantityPrompt, type QuantityPrompt } from "@/lib/service-quantity";
import { normalizeCustomerEmail } from "@/lib/customer-email";
const SENT_GREEN = brandTheme(PALETTE.find((c) => c.id === "green")!.hex).bar;
const GREY = PALETTE.find((c) => c.id === "grey")!.hex;
const QUIET_GREY = brandTheme(GREY).bar;

interface Receipt {
  id: string;
  receipt_number: string;
  tag_number?: string | null;
  garments: Record<string, number | { qty: number; bet: boolean }>;
  delivery_date: string;
  drop_off_date?: string | null;
  customer_email: string;
  customer_name: string | null;
  customer_phone: string | null;
  comment: string | null;
  created_at: string;
  amount_total: number;
  paid?: boolean;
  services?: unknown;
  reminder_sent_at?: string | null;
}

function getQty(val: number | { qty: number; bet: boolean }): number {
  return typeof val === "number" ? val : val.qty;
}

interface EditModalProps {
  receipt: Receipt;
  brandColor: string;
  garmentList: string[];
  priceList: Record<string, number>;
  showPrices: boolean;
  countryCode?: string | null;
  onSave: (updated: Partial<Receipt>) => Promise<boolean>;
  onDelete: () => void;
  onClose: () => void;
}

function EditModal({ receipt, brandColor, garmentList, priceList, showPrices, countryCode = null, onSave, onDelete, onClose }: EditModalProps) {
  const { t, tGarment } = useI18n();
  const [garments, setGarments] = useState<Record<string, number>>(() => {
    const g: Record<string, number> = {};
    for (const [k, v] of Object.entries(receipt.garments)) {
      g[k] = getQty(v);
    }
    return g;
  });
  const [services, setServices] = useState<ServiceCount[]>(() => {
    const parsed = readServices(receipt.services);
    return parsed.ok ? parsed.lines : [];
  });
  const [deliveryDate, setDeliveryDate] = useState(receipt.delivery_date);
  const [customerName, setCustomerName] = useState(receipt.customer_name ?? "");
  const [customerEmail, setCustomerEmail] = useState(receipt.customer_email ?? "");
  const [comment, setComment] = useState(receipt.comment ?? "");
  const [addGarment, setAddGarment] = useState("");
  const shownNumber = formatReceiptNumber(receipt.receipt_number);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [savedEmail, setSavedEmail] = useState(receipt.customer_email ?? "");
  const [resending, setResending] = useState(false);
  const [resendNote, setResendNote] = useState("");
  const [qtyAsk, setQtyAsk] = useState<QuantityPrompt | null>(null);
  const [acceptedQty, setAcceptedQty] = useState<Set<string>>(() => new Set());
  const emailChanged = isValidCustomerEmail(customerEmail)
    && normalizeCustomerEmail(customerEmail) !== normalizeCustomerEmail(savedEmail);

  const totalLines: TotalLine[] = [
    ...Object.entries(garments).map(([name, qty]) => ({ qty, unitPrice: garmentUnitPrice(name, priceList) })),
    ...services.map((line) => ({ qty: line.qty, unitPrice: priceList[servicePriceKey(line.key)] ?? 0 })),
  ];
  const missingPrice = omitsTotal(totalLines);
  const grandTotal = missingPrice
    ? 0
    : totalLines.reduce((sum, line) => sum + line.qty * line.unitPrice, 0);

  function setQty(name: string, qty: number) {
    if (qty <= 0) {
      setGarments(prev => { const n = { ...prev }; delete n[name]; return n; });
    } else {
      setGarments(prev => ({ ...prev, [name]: qty }));
    }
  }

  function handleAddGarment() {
    if (!addGarment || garments[addGarment] !== undefined) return;
    setGarments(prev => ({ ...prev, [addGarment]: 1 }));
    setAddGarment("");
  }

  async function handleSave() {
    const lines = Object.entries(garments).map(([name, qty]) => ({ name, qty }));
    const prompt = quantityPrompt({ lines, services, accepted: acceptedQty });
    if (prompt) {
      setQtyAsk(prompt);
      return;
    }
    await persistSave();
  }

  async function persistSave() {
    setSaving(true);
    setSaveError("");
    const garmentsOut: Record<string, { qty: number }> = {};
    for (const [k, qty] of Object.entries(garments)) {
      garmentsOut[k] = { qty };
    }
    const ok = await onSave({ garments: garmentsOut as unknown as Record<string, number>, services: writeServices(services), delivery_date: deliveryDate, customer_name: customerName, customer_email: customerEmail, comment, amount_total: amountToStore(totalLines) });
    if (!ok) setSaveError("Kunde inte spara. Försök igen.");
    setSaving(false);
  }

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const previous = { html: html.style.overflow, body: body.style.overflow };
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = previous.html;
      body.style.overflow = previous.body;
    };
  }, []);

  return (
    <div
      className="edit-overlay"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="edit-receipt-title" className="edit-sheet">
        <div className="edit-sheet-scroll">
        <div className="edit-row" style={{ justifyContent: "space-between", marginBottom: "1.25rem", alignItems: "flex-start" }}>
          <div style={{ minWidth: 0 }}>
            <span id="edit-receipt-title" style={{ fontFamily: mono.style.fontFamily, fontSize: "1.25rem", fontWeight: 700, color: brandColor }}>
              #{shownNumber}
            </span>
            {receipt.customer_name && (
              <span style={{ marginLeft: "0.75rem", fontWeight: 600, color: "var(--text)", overflowWrap: "anywhere" }}>{receipt.customer_name}</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("nav.back")}
            style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.5rem", color: "var(--text-light)", lineHeight: 1, minWidth: 44, minHeight: 44 }}
          >×</button>
        </div>

        <div style={{ marginBottom: "1rem" }}>
          <div style={{ fontSize: "16px", fontWeight: 700, marginBottom: "0.375rem" }}>{t("receipt.garments")}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
            {Object.entries(garments).map(([name, qty]) => (
              <div key={name} className="edit-row">
                <span className="edit-row-name">{tGarment(name)}</span>
                <button type="button" onClick={() => setQty(name, qty - 1)} className="pos-qty-btn" style={{ width: 44, height: 44, fontSize: "16px" }}>−</button>
                <span style={{ fontFamily: mono.style.fontFamily, width: "2rem", textAlign: "center", fontWeight: 700, color: brandColor, fontSize: "16px" }}>{qty}</span>
                <button type="button" onClick={() => setQty(name, qty + 1)} className="pos-qty-btn" style={{ width: 44, height: 44, fontSize: "16px" }}>+</button>
                <button type="button" onClick={() => setQty(name, 0)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-light)", fontSize: "16px", minWidth: 44, minHeight: 44 }}>×</button>
              </div>
            ))}
          </div>
          <div className="edit-add">
            <select
              value={addGarment}
              onChange={(e) => setAddGarment(e.target.value)}
              className="pos-input"
            >
              <option value="">— {t("receipt.addGarment")} —</option>
              {garmentList.filter(g => garments[g] === undefined).map(g => (
                <option key={g} value={g}>{tGarment(g)}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddGarment}
              disabled={!addGarment}
              style={{
                minWidth: 56,
                minHeight: 56,
                borderRadius: "0.5rem",
                border: "none",
                backgroundColor: addGarment ? brandColor : "var(--border)",
                color: addGarment ? onBrand(brandColor) : "var(--text-light)",
                fontWeight: 700,
                fontSize: "16px",
                cursor: addGarment ? "pointer" : "default",
              }}
            >+</button>
          </div>
        </div>

        <div style={{ marginBottom: "1rem" }}>
          <div style={{ fontSize: "16px", fontWeight: 700, marginBottom: "0.375rem" }}>{t("receipt.services")}</div>
          <ServiceCounters
            lines={services}
            onChange={setServices}
            priceList={priceList}
            brandColor={brandColor}
            countryCode={countryCode}
            showPrices={showPrices}
          />
        </div>

        {/* Delivery date */}
        <div style={{ marginBottom: "1rem", minWidth: 0 }}>
          <div style={{ fontSize: "16px", fontWeight: 700, marginBottom: "0.375rem" }}>{t("receipt.ready")}</div>
          <div style={{ minWidth: 0, overflow: "hidden" }}>
            <input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="pos-input"
            />
          </div>
        </div>

        <div style={{ marginBottom: "1rem", minWidth: 0 }}>
          <div style={{ fontSize: "16px", fontWeight: 700, marginBottom: "0.375rem" }}>{t("receipt.customer")}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Kundnamn"
              className="pos-input"
              style={{ width: "100%" }}
            />
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => { setCustomerEmail(e.target.value); setResendNote(""); }}
              placeholder="E-post"
              className="pos-input"
              style={{ width: "100%" }}
            />
            <EmailSuggestion value={customerEmail} onPick={setCustomerEmail} brandColor={brandColor} />
            {emailChanged && (
              <button
                type="button"
                disabled={resending}
                onClick={async () => {
                  setResending(true);
                  setResendNote("");
                  const res = await fetch(`/api/receipts/${receipt.id}/resend`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: customerEmail.trim() }),
                  });
                  setResending(false);
                  if (!res.ok) {
                    setResendNote(t("order.emailFailed"));
                    return;
                  }
                  const body = await res.json().catch(() => ({}));
                  setSavedEmail(body.email || customerEmail.trim());
                  setResendNote(`${t("order.sentTo")} ${body.email || customerEmail.trim()}`);
                }}
                style={{
                  minHeight: "56px",
                  borderRadius: "0.75rem",
                  border: "none",
                  background: brandColor,
                  color: onBrand(brandColor),
                  fontWeight: 700,
                  fontSize: "16px",
                }}
              >
                {resending ? t("order.submitting") : t("receipts.resend")}
              </button>
            )}
            {resendNote && <p style={{ fontSize: "16px" }}>{resendNote}</p>}
          </div>
        </div>

        {/* Comment */}
        <div style={{ marginBottom: "1.25rem", minWidth: 0 }}>
          <div style={{ fontSize: "16px", fontWeight: 700, marginBottom: "0.375rem" }}>{t("receipt.comment")}</div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={2}
            className="pos-comment"
            style={{ width: "100%" }}
            placeholder={t("receipt.commentPlaceholder")}
          />
        </div>

        {/* Total */}
        {showPrices && missingPrice && (
          <div style={{ marginBottom: "1rem" }}>
            <p style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>{t("price.byLaundry")}</p>
            <p style={{ margin: "0.25rem 0 0", fontSize: "16px", color: "var(--text-muted)" }}>{t("price.omittedHint")}</p>
          </div>
        )}
        {showPrices && !missingPrice && grandTotal > 0 && (
          <div style={{ marginBottom: "1rem", fontSize: "16px", color: "var(--text-muted)" }}>
            {t("order.total")}: <span className="font-receipt" style={{ fontWeight: 700, fontSize: "1rem", color: brandColor }}>{formatLaundryMoney(grandTotal, countryCode)}</span>
          </div>
        )}

        {saveError && (
          <p style={{ color: "var(--danger)", fontSize: "16px", marginBottom: "0.5rem", textAlign: "center" }}>{saveError}</p>
        )}
        </div>
        <div className="edit-footer">
          {confirmDelete ? (
            <>
              <span style={{ flex: "1 1 8rem", fontSize: "16px", color: "var(--danger)", display: "flex", alignItems: "center", minWidth: 0 }}>
                Ta bort kvitto #{shownNumber}?
              </span>
              <button type="button" onClick={() => setConfirmDelete(false)}
                style={{ padding: "0.625rem 1rem", borderRadius: "0.5rem", border: "1px solid var(--border)", background: "none", cursor: "pointer", fontWeight: 600 }}>
                Avbryt
              </button>
              <button type="button" onClick={onDelete}
                style={{ padding: "0.625rem 1rem", borderRadius: "0.5rem", border: "none", backgroundColor: "var(--danger)", color: "white", cursor: "pointer", fontWeight: 700 }}>
                Ta bort
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setConfirmDelete(true)}
                style={{ padding: "0.625rem 0.875rem", borderRadius: "0.5rem", border: "1px solid var(--border)", background: "none", cursor: "pointer", color: "var(--text-muted)", fontWeight: 600 }}>
                Ta bort
              </button>
              <button type="button" onClick={onClose}
                style={{ flex: 1, padding: "0.625rem", borderRadius: "0.5rem", border: "1px solid var(--border)", background: "none", cursor: "pointer", fontWeight: 600 }}>
                Avbryt
              </button>
              <button type="button" onClick={handleSave} disabled={saving || !isValidCustomerEmail(customerEmail)}
                style={{ flex: 2, padding: "0.625rem", borderRadius: "0.5rem", border: "none", backgroundColor: saving || !isValidCustomerEmail(customerEmail) ? "var(--border)" : brandColor, color: saving || !isValidCustomerEmail(customerEmail) ? "var(--text-light)" : onBrand(brandColor), fontWeight: 700 }}>
                {saving ? "Sparar…" : "Spara ändringar"}
              </button>
            </>
          )}
        </div>
      </div>
      {qtyAsk && (
        <QuantityConfirm
          prompt={qtyAsk}
          brandColor={brandColor}
          onChange={() => setQtyAsk(null)}
          onConfirm={() => {
            const choice = applyQuantityChoice("confirm", qtyAsk);
            if (choice.remember) {
              setAcceptedQty((prev) => new Set(prev).add(choice.remember as string));
            }
            setQtyAsk(null);
            void persistSave();
          }}
        />
      )}
    </div>
  );
}

export default function ReceiptsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { t, tGarment, locale } = useI18n();
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [brandColor, setBrandColor] = useState(DEFAULT_BRAND);
  const [priceList, setPriceList] = useState<Record<string, number>>({});
  const showPrices = pricesEnabled(priceList);
  const theme = brandTheme(brandColor);
  const [garmentList, setGarmentList] = useState<string[]>([]);
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingReceipt, setEditingReceipt] = useState<Receipt | null>(null);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [reminderError, setReminderError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  const loadReceipts = useCallback(() => {
    return fetch("/api/receipts/list")
      .then((r) => r.json())
      .then((data) => setReceipts(data.receipts || []));
  }, []);

  useEffect(() => {
    if (status !== "authenticated") return;

    fetch("/api/receipts/next-number")
      .then((r) => r.json())
      .then((d) => {
        if (d.brandColor) setBrandColor(d.brandColor);
        if (d.priceList) setPriceList(d.priceList);
        if (d.garmentList) setGarmentList(d.garmentList);
        setCountryCode(d.countryCode ?? null);
      });

    loadReceipts().then(() => setLoading(false));
  }, [status, loadReceipts]);

  useEffect(() => {
    if (status !== "authenticated") return;
    function refresh() {
      if (document.visibilityState === "hidden") return;
      loadReceipts();
    }
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [status, loadReceipts]);

  const handleSave = useCallback(async (updated: Partial<Receipt>): Promise<boolean> => {
    if (!editingReceipt) return false;
    const res = await fetch(`/api/receipts/${editingReceipt.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        garments: updated.garments,
        services: updated.services,
        deliveryDate: updated.delivery_date,
        customerName: updated.customer_name,
        customerEmail: updated.customer_email,
        comment: updated.comment,
        amountTotal: updated.amount_total,
      }),
    });
    if (res.ok) {
      await loadReceipts();
      setEditingReceipt(null);
      setSaveMsg("Sparat!");
      setTimeout(() => setSaveMsg(null), 2000);
      return true;
    }
    const body = await res.json().catch(() => ({}));
    console.error("PATCH failed:", res.status, body);
    return false;
  }, [editingReceipt, loadReceipts]);

  const handleDelete = useCallback(async () => {
    if (!editingReceipt) return;
    const res = await fetch(`/api/receipts/${editingReceipt.id}`, { method: "DELETE" });
    if (res.ok) {
      await loadReceipts();
      setEditingReceipt(null);
    }
  }, [editingReceipt, loadReceipts]);

  const filtered = searchQuery.trim()
    ? receipts.filter((r) => {
        const q = searchQuery.toLowerCase();
        return (
          (r.customer_email || "").toLowerCase().includes(q) ||
          (r.customer_name || "").toLowerCase().includes(q) ||
          (r.customer_phone || "").toLowerCase().includes(q) ||
          String(r.receipt_number).includes(q) ||
          formatReceiptNumber(r.receipt_number).includes(q)
        );
      })
    : receipts;

  const sorted = [...filtered].sort((a, b) => compareReceiptNumbersDesc(a.receipt_number, b.receipt_number));
  const today = utcTodayISO();

  async function sendReminder(receipt: Receipt) {
    setSendingId(receipt.id);
    setReminderError("");
    const res = await fetch(`/api/receipts/${receipt.id}/reminder`, { method: "POST" });
    const body = await res.json().catch(() => ({}));
    setSendingId(null);
    if (!res.ok) {
      setReminderError(t("receipts.reminderFailed"));
      return;
    }
    const at = body.reminderSentAt || new Date().toISOString();
    setReceipts((prev) => prev.map((row) => row.id === receipt.id ? { ...row, reminder_sent_at: at } : row));
  }

  if (status === "loading" || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div
          className="h-8 w-8 animate-spin rounded-full border-4 border-t-transparent"
          style={{ borderColor: `${brandColor} transparent ${brandColor} ${brandColor}` }}
        />
      </div>
    );
  }

  return (
    <div className={figtree.className} style={{ background: theme.tint, color: INK_DARK, minHeight: "100vh", fontSize: "16px" }}>
      <header style={{ background: theme.bar, color: theme.barInk }}>
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-4">
          <Link href="/" aria-label={t("nav.productPage")} style={{ color: theme.barInk }}>
            <KemkvittoLogo color={theme.barInk} size="sm" />
          </Link>
          <AppMenu
            brand={theme.brand}
            onLogout={() => signOut()}
            wide={<WideNav color={theme.barInk} current="receipts" onLogout={() => signOut()} />}
          />
        </div>
      </header>

      {saveMsg && (
        <div style={{ position: "fixed", top: "4rem", left: "50%", transform: "translateX(-50%)", background: theme.brand, color: theme.onBrand, padding: "0.5rem 1.25rem", borderRadius: "999px", fontWeight: 700, zIndex: 60 }}>
          {saveMsg}
        </div>
      )}

      <main className="mx-auto flex w-full flex-col gap-4 px-4 py-8" style={{ maxWidth: "720px" }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold" style={{ fontFamily: jost.style.fontFamily }}>{t("receipts.title")}</h1>
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "56px",
              padding: "0 1.25rem",
              borderRadius: "0.75rem",
              background: theme.brand,
              color: theme.onBrand,
              fontWeight: 700,
              fontSize: "16px",
            }}
          >
            {t("receipts.newReceipt")}
          </Link>
        </div>
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t("receipts.search")}
          className="w-full rounded-xl border-2 bg-white px-4"
          style={{ borderColor: GREY, minHeight: "56px", fontSize: "16px", color: INK_DARK }}
        />
        <p className="text-base" style={{ color: QUIET_GREY }}>{t("receipts.pickedUpNote")}</p>
        {reminderError && <p role="alert" className="text-base" style={{ color: INK_DARK }}>{reminderError}</p>}

        {receipts.length === 0 ? (
          <p className="py-10 text-center text-base" style={{ color: QUIET_GREY }}>{t("receipts.empty")}</p>
        ) : filtered.length === 0 ? (
          <p className="py-10 text-center text-base" style={{ color: QUIET_GREY }}>{t("receipts.noResults")}</p>
        ) : (
          <div className="flex flex-col gap-3">
            {sorted.map((r) => {
              const who = (r.customer_email || "").trim() || "—";
              const garments = garmentSummary(r.garments, tGarment);
              const parsedServices = readServices(r.services);
              const cardLines: TotalLine[] = [
                ...Object.entries(r.garments || {}).map(([name, val]) => ({ qty: getQty(val), unitPrice: garmentUnitPrice(name, priceList) })),
                ...(parsedServices.ok ? parsedServices.lines : []).map((line) => ({
                  qty: line.qty,
                  unitPrice: priceList[servicePriceKey(line.key)] ?? 0,
                })),
              ];
              const cardOmits = showPrices && omitsTotal(cardLines);
              const serviceText = describeServiceLines(
                r.services,
                (key) => t(`service.${key}`),
                (key, qty) => {
                  if (!showPrices) return null;
                  const total = serviceLineTotal(qty, priceList[servicePriceKey(key)] ?? 0);
                  return total > 0 ? formatLaundryMoney(total, countryCode) : null;
                },
              ).join(", ");
              const past = isPromisedDatePast(r.delivery_date, today);
              const sentAt = r.reminder_sent_at;
              return (
                <div
                  key={r.id}
                  className="receipt-card rounded-2xl"
                  style={{ background: INK_LIGHT, border: `1px solid ${GREY}` }}
                >
                  <button
                    type="button"
                    onClick={() => setEditingReceipt(r)}
                    className="receipt-card-main text-left"
                    style={{ background: "none", border: "none", cursor: "pointer", color: INK_DARK, font: "inherit" }}
                  >
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span style={{ fontFamily: mono.style.fontFamily, fontWeight: 700, fontSize: "18px" }}>
                        #{formatReceiptNumber(r.receipt_number)}
                      </span>
                      <span className="receipt-card-who text-base font-bold">{who}</span>
                    </div>
                    <p className="mt-1 text-base" style={{ color: QUIET_GREY }}>
                      {garments ? `${garments} · ` : ""}
                      {t("receipts.shouldBeReady")}{" "}
                      <span style={{ fontFamily: mono.style.fontFamily, fontWeight: 700 }}>{r.delivery_date}</span>
                    </p>
                    {serviceText && (
                      <p className="mt-1 text-base" style={{ color: INK_DARK }}>{serviceText}</p>
                    )}
                    {cardOmits && (
                      <p className="mt-1 text-base" style={{ color: INK_DARK }}>{t("price.byLaundry")}</p>
                    )}
                    {sentAt && (
                      <p className="mt-1 text-base font-semibold" style={{ color: SENT_GREEN }}>
                        ✓ {t("receipts.reminderSent")} {formatReminderDate(sentAt, locale)}
                      </p>
                    )}
                  </button>
                  <div className="receipt-card-actions">
                    <button
                      type="button"
                      onClick={() => setEditingReceipt(r)}
                      className="receipt-card-action rounded-xl px-4"
                      style={{
                        fontSize: "16px",
                        background: INK_LIGHT,
                        border: `2px solid ${theme.brand}`,
                        color: INK_DARK,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {t("receipts.edit")}
                    </button>
                    {reminderControl(r.customer_email, past) === "button" && (
                      <button
                        type="button"
                        onClick={() => sendReminder(r)}
                        disabled={sendingId === r.id}
                        className="receipt-card-action rounded-xl px-4"
                        style={{
                          fontSize: "16px",
                          background: INK_LIGHT,
                          border: `2px solid ${sentAt ? QUIET_GREY : INK_DARK}`,
                          color: sentAt ? QUIET_GREY : INK_DARK,
                          fontWeight: sentAt ? 400 : 700,
                        }}
                      >
                        {sentAt ? t("receipts.sendAgain") : t("receipts.sendReminder")}
                      </button>
                    )}
                    {reminderControl(r.customer_email, past) === "note" && (
                      <p className="text-base" style={{ color: QUIET_GREY, margin: 0 }}>{t("receipts.noEmailReminder")}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {editingReceipt && (
        <EditModal
          receipt={editingReceipt}
          brandColor={brandColor}
          garmentList={garmentList}
          priceList={priceList}
          showPrices={showPrices}
          countryCode={countryCode}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => setEditingReceipt(null)}
        />
      )}
    </div>
  );
}
