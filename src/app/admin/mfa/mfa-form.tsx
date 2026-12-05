"use client";

import { useState } from "react";
import { CopyButton } from "@/components/desk/ui/primitives";
import { verifyMfa } from "./actions";

export function MfaForm({
  mode,
  qr,
  secret,
  lockedUntil,
  next = "/admin",
}: {
  mode: "enroll" | "verify";
  qr: string | null;
  secret: string | null;
  lockedUntil?: number | null;
  next?: string;
}) {
  const [code, setCode] = useState("");
  const [backups, setBackups] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const result = await verifyMfa(code);
      if (result.backups) {
        setBackups(result.backups);
        setSubmitting(false);
      } else {
        window.location.href = next;
      }
    } catch (caught) {
      setSubmitting(false);
      setError(caught instanceof Error ? caught.message : "Code not accepted");
    }
  }

  if (backups) {
    return (
      <div className="space-y-4">
        <div className="rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-[12.5px] text-[#92400E]">
          Save these 8 one-time recovery codes now. They are stored hashed and never shown again.
        </div>
        <div className="grid grid-cols-2 gap-2 rounded-[8px] border border-[#E4E4E0] bg-[#FAFAF8] p-3 font-mono text-[13px] font-medium text-[#161616]">
          {backups.map((item) => (
            <span key={item} className="tabular rounded bg-white px-2 py-1 text-center ring-1 ring-[#E4E4E0]">
              {item}
            </span>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3 pt-1">
          <CopyButton text={backups.join("\n")} label="Copy codes" />
          <a
            href={next}
            className="inline-flex h-10 items-center justify-center rounded-[8px] bg-[#161616] px-4 text-[13px] font-medium text-white hover:bg-black"
          >
            Enter The Desk
          </a>
        </div>
      </div>
    );
  }

  const isLocked = Boolean(lockedUntil && lockedUntil > Date.now());

  return (
    <form onSubmit={submit} className="space-y-4">
      {mode === "enroll" && qr ? (
        <div className="space-y-3">
          <p className="text-[12.5px] leading-5 text-[#5C5C5C]">
            Scan with your authenticator app (1Password, Google Authenticator, or Apple Passwords), then enter the 6-digit code.
          </p>
          <div className="flex justify-center rounded-[8px] border border-[#E4E4E0] bg-white p-3">
            <img src={qr} alt="Authenticator QR code" width={220} height={220} className="h-[220px] w-[220px]" />
          </div>
          {secret ? (
            <details className="rounded-[8px] border border-[#E4E4E0] bg-[#FAFAF8] px-3 py-2 text-[12px]">
              <summary className="cursor-pointer font-medium text-[#5C5C5C]">
                Manual Base32 setup key
              </summary>
              <div className="mt-2 flex items-center justify-between gap-2">
                <code className="break-all font-mono text-[11.5px] text-[#161616]">{secret}</code>
                <CopyButton text={secret} label="Copy" />
              </div>
            </details>
          ) : null}
        </div>
      ) : (
        <p className="text-[12.5px] text-[#5C5C5C]">
          Enter your 6-digit authenticator code or an unused recovery code for this session.
        </p>
      )}

      {isLocked ? (
        <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-[12.5px] text-[#991B1B]">
          Too many failed attempts. Verification is locked for 15 minutes.
        </div>
      ) : null}

      <div>
        <label htmlFor="mfa-code" className="block text-[12px] font-medium text-[#5C5C5C]">
          Verification code
        </label>
        <input
          id="mfa-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          inputMode="text"
          autoComplete="one-time-code"
          autoFocus
          required
          placeholder="000000"
          className="tabular mt-1.5 h-10 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 text-[15px] tracking-[0.16em] text-[#161616] outline-none transition focus:border-[#C2410C] focus:ring-2 focus:ring-[#C2410C]/20"
        />
      </div>

      {error ? (
        <p className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12.5px] text-[#991B1B]">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting || isLocked}
        className="h-10 w-full rounded-[8px] bg-[#161616] text-[13px] font-medium text-white transition hover:bg-black disabled:opacity-45"
      >
        {submitting ? "Verifying…" : mode === "enroll" ? "Activate authenticator" : "Verify session"}
      </button>
    </form>
  );
}
