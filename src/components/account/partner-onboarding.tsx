"use client";

import { useState } from "react";
import type { AccountPartnerMetrics } from "@/components/account/types";
import { formatDateTime } from "@/lib/format";
import {
  AGREEMENT_CLAUSES,
  AGREEMENT_HASH,
  AGREEMENT_TITLE,
  AGREEMENT_VERSION,
  CONSENT_CLAUSES,
  HOW_IT_WORKS,
  LEGAL_REVIEW_NOTICE,
} from "@/lib/partner-agreement";

const STEPS = [
  { id: "how_it_works", label: "How it works" },
  { id: "preferences", label: "Your choices" },
  { id: "sign", label: "Sign" },
  { id: "bank", label: "Bank details" },
] as const;

type StepId = (typeof STEPS)[number]["id"];

const FIELD =
  "h-11 w-full rounded-xl border border-black/15 bg-white px-3.5 text-sm text-ink outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/10";
const PRIMARY =
  "inline-flex h-11 items-center justify-center rounded-xl bg-ink px-5 text-sm font-semibold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-45";
const SECONDARY =
  "inline-flex h-11 items-center rounded-xl border border-black/15 px-4 text-xs font-semibold text-ink transition hover:bg-bone";

function Stepper({
  current,
  done,
  locked,
  onPick,
}: {
  current: StepId;
  done: string[];
  locked: StepId[];
  onPick: (step: StepId) => void;
}) {
  return (
    <ol className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {STEPS.map((step, index) => {
        const isDone = done.includes(step.id);
        const isLocked = locked.includes(step.id);
        const isCurrent = current === step.id;
        return (
          <li key={step.id}>
            <button
              type="button"
              disabled={isLocked}
              onClick={() => onPick(step.id)}
              aria-current={isCurrent ? "step" : undefined}
              className={`flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left transition ${
                isCurrent
                  ? "border-ink bg-ink text-white"
                  : isLocked
                    ? "cursor-not-allowed border-black/[0.06] bg-[#F8F7F4] text-ink/35"
                    : "border-black/[0.09] bg-white text-ink hover:border-black/25"
              }`}
            >
              <span
                className={`tabular grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${
                  isCurrent
                    ? "bg-white text-ink"
                    : isDone
                      ? "bg-[#15803D] text-white"
                      : "bg-black/[0.06] text-ink/55"
                }`}
              >
                {isDone ? "✓" : index + 1}
              </span>
              <span className="min-w-0 truncate text-xs font-semibold">{step.label}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function PartnerOnboarding({
  metrics,
  onSaveOnboarding,
  onSignAgreement,
  onSaveBank,
}: {
  metrics: AccountPartnerMetrics;
  onSaveOnboarding?: (formData: FormData) => Promise<void>;
  onSignAgreement?: (formData: FormData) => Promise<void>;
  onSaveBank?: (formData: FormData) => Promise<void>;
}) {
  const done = metrics.onboarding.steps;
  const signed = metrics.agreementSigned;
  const [step, setStep] = useState<StepId>(() => {
    if (!done.includes("how_it_works")) return "how_it_works";
    if (!done.includes("preferences")) return "preferences";
    if (!signed) return "sign";
    return "bank";
  });
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [consents, setConsents] = useState<string[]>([]);
  const [signedName, setSignedName] = useState("");
  const [confirmedEmail, setConfirmedEmail] = useState("");
  const [ownAccount, setOwnAccount] = useState(false);
  const [differentHolder, setDifferentHolder] = useState(false);
  const [accountName, setAccountName] = useState("");

  const locked: StepId[] = [];
  if (!done.includes("how_it_works")) locked.push("preferences", "sign", "bank");
  else if (!done.includes("preferences")) locked.push("sign", "bank");
  else if (!signed) locked.push("bank");

  async function run(kind: string, task: () => Promise<void>, next?: StepId) {
    setBusy(kind);
    setError("");
    try {
      await task();
      if (next) setStep(next);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That did not save");
    } finally {
      setBusy("");
    }
  }

  const holderDiffers =
    accountName.trim().length > 1 &&
    signedName.trim().length > 1 &&
    accountName.trim().toLowerCase() !== signedName.trim().toLowerCase();

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/45">
          Partner setup
        </p>
        <h1 className="mt-1 font-serif text-3xl tracking-tight text-ink sm:text-4xl">
          Become a One Body Temple partner
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-ink/65">
          Four short steps. You cannot add bank details until the agreement is signed, and you can
          change your choices later.
        </p>
      </div>

      <Stepper current={step} done={done} locked={locked} onPick={setStep} />

      {error ? (
        <p role="alert" className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#991B1B]">
          {error}
        </p>
      ) : null}

      {step === "how_it_works" ? (
        <section className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
          <div className="border-b border-black/[0.08] px-5 py-4">
            <h2 className="font-serif text-lg tracking-tight text-ink">How the partner programme works</h2>
            <p className="text-xs text-ink/60">Read this before anything else.</p>
          </div>
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {HOW_IT_WORKS.map((item, index) => (
              <div key={item.title} className="rounded-xl bg-[#F8F7F4] p-4">
                <span className="tabular grid h-6 w-6 place-items-center rounded-lg bg-ink text-[11px] font-semibold text-white">
                  {index + 1}
                </span>
                <h3 className="mt-2.5 text-sm font-semibold text-ink">{item.title}</h3>
                <p className="mt-1 text-xs leading-5 text-ink/70">{item.body}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.08] bg-[#FAFAF8] px-5 py-4">
            <p className="text-xs text-ink/60">
              Your code is <span className="font-mono font-semibold text-ink">{metrics.affiliate.code}</span> and
              buyers get {metrics.affiliate.discountPercent}% off.
            </p>
            {onSaveOnboarding ? (
              <form
                action={(formData) =>
                  run("how", () => onSaveOnboarding(formData), "preferences")
                }
              >
                <input type="hidden" name="step" value="how_it_works" />
                <button type="submit" disabled={busy !== ""} className={PRIMARY}>
                  {busy === "how" ? "Saving…" : "I understand, continue"}
                </button>
              </form>
            ) : null}
          </div>
        </section>
      ) : null}

      {step === "preferences" ? (
        <section className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
          <div className="border-b border-black/[0.08] px-5 py-4">
            <h2 className="font-serif text-lg tracking-tight text-ink">What you opt into</h2>
            <p className="text-xs text-ink/60">Change any of these later from your partner page.</p>
          </div>
          {onSaveOnboarding ? (
            <form
              className="space-y-4 p-5"
              action={(formData) => run("prefs", () => onSaveOnboarding(formData), "sign")}
            >
              <input type="hidden" name="step" value="preferences" />

              <fieldset className="space-y-2">
                <legend className="text-xs font-medium text-ink/70">How you prefer to be paid</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    { value: "store_credit", label: "Store credit (+10% bonus)" },
                    { value: "bank", label: "Bank transfer" },
                  ].map((option) => (
                    <label
                      key={option.value}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-black/12 px-3.5 py-3 text-sm text-ink hover:border-black/30"
                    >
                      <input
                        type="radio"
                        name="preferredPayout"
                        value={option.value}
                        defaultChecked={
                          (metrics.onboarding.preferredPayout ?? "store_credit") === option.value
                        }
                        className="h-4 w-4 accent-[#0E0E0E]"
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-black/12 px-3.5 py-3 text-sm">
                <input
                  type="checkbox"
                  name="marketingContact"
                  defaultChecked={metrics.onboarding.marketingContact ?? false}
                  className="mt-0.5 h-4 w-4 accent-[#0E0E0E]"
                />
                <span>
                  <span className="font-medium text-ink">Contact me about partner news</span>
                  <span className="mt-0.5 block text-xs text-ink/60">
                    Drops, new pieces, and partner-only campaigns. Nothing else.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-black/12 px-3.5 py-3 text-sm">
                <input
                  type="checkbox"
                  name="publicNameAllowed"
                  defaultChecked={metrics.onboarding.publicNameAllowed ?? false}
                  className="mt-0.5 h-4 w-4 accent-[#0E0E0E]"
                />
                <span>
                  <span className="font-medium text-ink">You may show my name as a partner</span>
                  <span className="mt-0.5 block text-xs text-ink/60">
                    Off by default. We never show your email or earnings.
                  </span>
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button type="submit" disabled={busy !== ""} className={PRIMARY}>
                  {busy === "prefs" ? "Saving…" : "Save choices and continue"}
                </button>
                <button type="button" onClick={() => setStep("how_it_works")} className={SECONDARY}>
                  Back
                </button>
              </div>
            </form>
          ) : null}
        </section>
      ) : null}

      {step === "sign" ? (
        <section className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
          <div className="border-b border-black/[0.08] px-5 py-4">
            <h2 className="font-serif text-lg tracking-tight text-ink">
              Partner agreement {AGREEMENT_VERSION}
            </h2>
            <p className="text-xs text-ink/60">
              Every box must be ticked. Your signature is stored with a timestamp and the exact text
              you agreed to.
            </p>
          </div>

          {signed && metrics.agreement ? (
            <div className="space-y-4 p-5">
              <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[13px] text-[#166534]">
                Signed by <strong>{metrics.agreement.signatureText}</strong> on{" "}
                {formatDateTime(metrics.agreement.signedAt)}
              </div>
              <dl className="grid gap-3 rounded-xl bg-[#F8F7F4] p-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-ink/50">Email confirmed</dt>
                  <dd className="mt-0.5 font-medium text-ink">{metrics.agreement.email ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-ink/50">Version</dt>
                  <dd className="mt-0.5 font-medium text-ink">{metrics.agreement.version}</dd>
                </div>
                <div>
                  <dt className="text-ink/50">IP address</dt>
                  <dd className="tabular mt-0.5 font-medium text-ink">{metrics.agreement.ip}</dd>
                </div>
                <div>
                  <dt className="text-ink/50">Identity check</dt>
                  <dd className="mt-0.5 font-medium text-ink">Email confirmation</dd>
                </div>
              </dl>
              <p className="break-all font-mono text-[10.5px] text-ink/45">
                SHA-256: {metrics.agreement.documentHash}
              </p>
              <button type="button" onClick={() => setStep("bank")} className={PRIMARY}>
                Continue to bank details
              </button>
            </div>
          ) : onSignAgreement ? (
            <form
              className="space-y-4 p-5"
              action={(formData) => run("sign", () => onSignAgreement(formData), "bank")}
            >
              <p className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-[11.5px] leading-5 text-[#92400E]">
                {LEGAL_REVIEW_NOTICE}
              </p>

              <div className="max-h-[420px] overflow-y-auto rounded-xl border border-black/[0.08] bg-[#F8F7F4] p-4">
                <p className="font-serif text-sm tracking-tight text-ink">
                  {AGREEMENT_TITLE} {AGREEMENT_VERSION}
                </p>
                <div className="mt-3 space-y-4">
                  {AGREEMENT_CLAUSES.map((clause) => (
                    <div key={clause.number}>
                      <h3 className="text-xs font-semibold text-ink">
                        {clause.number}. {clause.heading}
                      </h3>
                      <div className="mt-1 space-y-1.5">
                        {clause.body.map((line, index) => (
                          <p key={index} className="text-[11.5px] leading-5 text-ink/70">
                            {line}
                          </p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <p className="break-all font-mono text-[10.5px] text-ink/45">SHA-256: {AGREEMENT_HASH}</p>

              <fieldset className="space-y-2">
                <legend className="text-xs font-medium text-ink/70">Acknowledge each of these</legend>
                {CONSENT_CLAUSES.map((clause) => (
                  <label
                    key={clause.id}
                    className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-black/12 px-3.5 py-3 text-sm"
                  >
                    <input
                      type="checkbox"
                      name="consent"
                      value={clause.id}
                      checked={consents.includes(clause.id)}
                      onChange={(event) =>
                        setConsents((current) =>
                          event.target.checked
                            ? [...current, clause.id]
                            : current.filter((id) => id !== clause.id),
                        )
                      }
                      className="mt-0.5 h-4 w-4 accent-[#0E0E0E]"
                    />
                    <span className="text-ink/85">{clause.label}</span>
                  </label>
                ))}
              </fieldset>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-ink/70">Full legal name (your signature)</span>
                  <input
                    name="signedName"
                    required
                    minLength={2}
                    value={signedName}
                    onChange={(event) => setSignedName(event.target.value)}
                    placeholder="Type your full legal name"
                    className={FIELD}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-ink/70">
                    Confirm your account email
                  </span>
                  <input
                    name="confirmedEmail"
                    type="email"
                    required
                    value={confirmedEmail}
                    onChange={(event) => setConfirmedEmail(event.target.value)}
                    placeholder={metrics.affiliate.name ? "Your account email" : "Email"}
                    className={FIELD}
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={busy !== "" || consents.length !== CONSENT_CLAUSES.length}
                  className={PRIMARY}
                >
                  {busy === "sign" ? "Signing…" : "Sign the agreement"}
                </button>
                <button type="button" onClick={() => setStep("preferences")} className={SECONDARY}>
                  Back
                </button>
              </div>
              {consents.length !== CONSENT_CLAUSES.length ? (
                <p className="text-xs text-ink/55">
                  Tick all {CONSENT_CLAUSES.length} acknowledgements to enable signing.
                </p>
              ) : null}
            </form>
          ) : null}
        </section>
      ) : null}

      {step === "bank" ? (
        <section className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
          <div className="border-b border-black/[0.08] px-5 py-4">
            <h2 className="font-serif text-lg tracking-tight text-ink">Bank details</h2>
            <p className="text-xs text-ink/60">
              Where your EFT payouts go. The desk never sees your full account number.
            </p>
          </div>

          {!signed ? (
            <div className="p-5">
              <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-[13px] text-[#92400E]">
                Sign the partner agreement first. Bank details are locked until you do.
              </div>
              <button type="button" onClick={() => setStep("sign")} className={`${PRIMARY} mt-4`}>
                Go to signing
              </button>
            </div>
          ) : metrics.bankSummary ? (
            <div className="space-y-4 p-5">
              <dl className="grid gap-3 rounded-xl bg-[#F8F7F4] p-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-ink/50">Account holder</dt>
                  <dd className="mt-0.5 font-medium text-ink">{metrics.bankSummary.accountName}</dd>
                </div>
                <div>
                  <dt className="text-ink/50">Bank</dt>
                  <dd className="mt-0.5 font-medium text-ink">{metrics.bankSummary.bankName}</dd>
                </div>
                <div>
                  <dt className="text-ink/50">Account</dt>
                  <dd className="tabular mt-0.5 font-medium text-ink">{metrics.bankSummary.maskedAccount}</dd>
                </div>
                <div>
                  <dt className="text-ink/50">Branch code</dt>
                  <dd className="tabular mt-0.5 font-medium text-ink">{metrics.bankSummary.branchCode}</dd>
                </div>
              </dl>
              <p className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[13px] text-[#166534]">
                Bank details saved. Your partner page is ready.
              </p>
            </div>
          ) : onSaveBank ? (
            <form className="space-y-4 p-5" action={(formData) => run("bank", () => onSaveBank(formData))}>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-ink/70">Account holder name</span>
                <input
                  name="accountName"
                  required
                  value={accountName}
                  onChange={(event) => setAccountName(event.target.value)}
                  className={FIELD}
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-ink/70">Bank name</span>
                  <input name="bankName" required placeholder="FNB, Capitec, Standard Bank…" className={FIELD} />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-ink/70">Branch code</span>
                  <input name="branchCode" required placeholder="250655" className={`${FIELD} tabular`} />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-ink/70">Account number</span>
                <input
                  name="accountNumber"
                  required
                  placeholder="Enter the full account number"
                  className={`${FIELD} tabular`}
                />
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-black/12 px-3.5 py-3 text-sm">
                <input
                  type="checkbox"
                  name="ownAccount"
                  checked={ownAccount}
                  onChange={(event) => setOwnAccount(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0E0E0E]"
                />
                <span className="text-ink/85">
                  This account is mine, or I am authorised to use it.
                </span>
              </label>

              {holderDiffers ? (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-3 text-sm">
                  <input
                    type="checkbox"
                    name="differentHolderConfirmed"
                    checked={differentHolder}
                    onChange={(event) => setDifferentHolder(event.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#0E0E0E]"
                  />
                  <span className="text-[#92400E]">
                    The account holder differs from my signed name. I confirm I am authorised to use
                    this account.
                  </span>
                </label>
              ) : null}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={busy !== "" || !ownAccount || (holderDiffers && !differentHolder)}
                  className={PRIMARY}
                >
                  {busy === "bank" ? "Saving…" : "Save bank details"}
                </button>
                <button type="button" onClick={() => setStep("sign")} className={SECONDARY}>
                  Back
                </button>
              </div>
            </form>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
