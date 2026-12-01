"use client";

import { useState } from "react";
import { verifyMfa } from "./actions";

export function MfaForm({ mode, qr, secret }: { mode: "enroll" | "verify"; qr: string | null; secret: string | null }) {
  const [code, setCode] = useState("");
  const [backups, setBackups] = useState<string[] | null>(null);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    try {
      const result = await verifyMfa(code);
      setBackups(result.backups);
      if (!result.backups) window.location.href = "/admin";
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Code not accepted");
    }
  }

  if (backups) {
    return (
      <div className="mt-6">
        <p>Save these backup codes. They are shown once.</p>
        <ul className="mt-3 font-mono">{backups.map((item) => <li key={item}>{item}</li>)}</ul>
        <a href="/admin" className="mt-4 inline-block rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">Continue</a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 grid gap-3">
      {mode === "enroll" && qr ? <img src={qr} alt="Authenticator QR code" width={220} height={220} /> : null}
      {secret ? <p className="break-all text-xs text-ink/60">{secret}</p> : null}
      <input value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" placeholder="6-digit code" className="h-12 rounded-full border border-black/10 px-4" />
      {error ? <p className="text-sm">{error}</p> : null}
      <button className="h-12 rounded-full bg-ink text-sm font-medium text-white">Verify</button>
    </form>
  );
}
