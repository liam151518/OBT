"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";

export function WomensComingSoon() {
  const submit = useMutation(api.contact.submit);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || status === "sending") return;
    setStatus("sending");
    try {
      await submit({
        name: "Women's Waitlist",
        email: trimmed,
        message: "Notify me when the One Body Temple Women's collection launches.",
      });
      setEmail("");
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="rounded-3xl border border-black/10 bg-bone p-7 sm:p-10">
      <p className="text-[11px] uppercase tracking-[0.18em] text-ember">In development · Coming real soon</p>
      <h2 className="mt-3 max-w-xl font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
        The Women&apos;s line is in development — coming real soon.
      </h2>
      <p className="mt-4 max-w-xl text-base leading-7 text-ink/75">
        Dedicated women&apos;s silhouettes are in pattern and fit. The cut is being finished before it is offered.
        The unisex pieces below are ready now.
      </p>
      {status === "sent" ? (
        <p className="mt-6 text-sm font-medium">You&apos;re on the early-access list.</p>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 flex max-w-md flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="womens-waitlist-email">
            Email for the Women&apos;s drop
          </label>
          <input
            id="womens-waitlist-email"
            type="email"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (status === "error") setStatus("idle");
            }}
            placeholder="Email"
            className="h-12 min-w-0 flex-1 rounded-full border border-black/10 bg-white px-4 text-sm outline-none placeholder:text-ink/40"
          />
          <button
            type="submit"
            disabled={status === "sending"}
            className="h-12 shrink-0 rounded-full bg-ink px-5 text-sm font-medium text-white disabled:opacity-60"
          >
            {status === "sending" ? "Saving…" : "Notify me when it drops"}
          </button>
        </form>
      )}
      {status === "error" ? <p className="mt-2 text-sm text-ember">Could not save that. Try again.</p> : null}
    </section>
  );
}
