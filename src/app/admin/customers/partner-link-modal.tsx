"use client";

import { useEffect, useState } from "react";
import { DeskNumber } from "@/components/desk/ui/primitives";

export type PartnerLinkCustomer = {
  customerId: string;
  name: string;
  email: string;
  affiliate: {
    _id: string;
    code: string;
    status: string;
    discountPercent: number;
    commissionPercent: number;
  } | null;
};

function normaliseCode(raw: string) {
  return raw.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24);
}

function suggestCode(name: string, email: string) {
  const source = name.trim() || email.split("@")[0] || "PARTNER";
  const base = normaliseCode(source.replace(/\s+/g, ""));
  return base.length >= 3 ? base : normaliseCode(base + "OBT");
}

export function PartnerLinkButton({
  customer,
  onLink,
  onUnlink,
  triggerLabel,
}: {
  customer: PartnerLinkCustomer;
  onLink: (formData: FormData) => Promise<void>;
  onUnlink: (affiliateId: string) => Promise<void>;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [discount, setDiscount] = useState(10);
  const [commission, setCommission] = useState(10);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const linked = Boolean(customer.affiliate);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function openModal() {
    setCode(customer.affiliate?.code ?? suggestCode(customer.name, customer.email));
    setDiscount(customer.affiliate?.discountPercent ?? 10);
    setCommission(customer.affiliate?.commissionPercent ?? 10);
    setError("");
    setOpen(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const formData = new FormData();
      formData.set("customerId", customer.customerId);
      formData.set("code", code);
      formData.set("discountPercent", String(discount));
      formData.set("commissionPercent", String(commission));
      await onLink(formData);
      setOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save that partner link");
    } finally {
      setBusy(false);
    }
  }

  async function unlink() {
    if (!customer.affiliate) return;
    setBusy(true);
    setError("");
    try {
      await onUnlink(customer.affiliate._id);
      setOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not pause that partner");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className={
          "inline-flex h-9 items-center rounded-[8px] border px-3 text-[12.5px] font-medium transition " +
          (linked
            ? "border-[#E4E4E0] bg-white text-[#161616] hover:bg-[#F4F4F1]"
            : "border-[#E4E4E0] bg-white text-[#5C5C5C] hover:bg-[#F4F4F1] hover:text-[#161616]")
        }
      >
        {triggerLabel ?? (linked ? "Edit partner" : "Link partner")}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-label={linked ? "Edit partner link" : "Link customer to a partner code"}
            className="w-full max-w-[460px] overflow-hidden rounded-[10px] bg-white shadow-2xl ring-1 ring-[#E4E4E0]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="border-b border-[#E4E4E0] px-5 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E6E6E]">
                Partner link
              </p>
              <h2 className="mt-1 font-serif text-[22px] leading-tight tracking-tight text-[#161616]">
                {linked ? "Edit partner" : "Make this customer a partner"}
              </h2>
              <p className="mt-1 truncate text-[12.5px] text-[#5C5C5C]">
                {customer.name} · {customer.email}
              </p>
            </div>

            <form onSubmit={submit} className="space-y-4 px-5 py-4 text-[13px]">
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Checkout code</span>
                <input
                  value={code}
                  onChange={(event) => setCode(normaliseCode(event.target.value))}
                  required
                  minLength={3}
                  maxLength={24}
                  placeholder="TEMPLE10"
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 font-mono uppercase text-[#161616] outline-none focus:border-[#C2410C] focus:ring-2 focus:ring-[#C2410C]/20"
                />
                <span className="block text-[11.5px] text-[#6E6E6E]">
                  Buyers type this at checkout. 3 to 24 characters.
                </span>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="block text-[12px] font-medium text-[#5C5C5C]">Buyer discount</span>
                  <DeskNumber value={discount} onChange={setDiscount} min={1} max={50} suffix="%" />
                </div>
                <div className="space-y-1">
                  <span className="block text-[12px] font-medium text-[#5C5C5C]">Commission</span>
                  <DeskNumber value={commission} onChange={setCommission} min={1} max={50} suffix="%" />
                </div>
              </div>

              <p className="rounded-[8px] bg-[#FAFAF8] px-3 py-2 text-[12px] leading-5 text-[#5C5C5C]">
                Linking uses this customer&apos;s email. They can open the Partner Portal and their
                account Partner dashboard straight away, and can request payouts once they sign the
                agreement.
              </p>

              {error ? (
                <p role="alert" className="text-[12.5px] text-[#991B1B]">
                  {error}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {linked ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={unlink}
                    className="inline-flex h-9 items-center rounded-[8px] border border-[#E4E4E0] bg-white px-3 text-[12.5px] font-medium text-[#5C5C5C] hover:bg-[#F4F4F1] hover:text-[#161616] disabled:opacity-45"
                  >
                    Pause partner
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-9 items-center rounded-[8px] px-3 text-[12.5px] font-medium text-[#5C5C5C] hover:bg-[#F4F4F1]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy || code.length < 3}
                    className="inline-flex h-9 items-center rounded-[8px] bg-[#161616] px-4 text-[12.5px] font-medium text-white hover:bg-black disabled:opacity-45"
                  >
                    {busy ? "Saving…" : linked ? "Save changes" : "Link partner"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
