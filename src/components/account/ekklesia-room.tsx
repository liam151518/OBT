"use client";

import Link from "next/link";
import { useState } from "react";
import { CopyCode } from "@/components/account/copy-code";
import type {
  AccountBroadcast,
  AccountCommunityNote,
} from "@/components/account/types";
import { formatShortDate } from "@/lib/format";

const PILLARS = [
  { name: "Foundation", line: "The reason beneath the reason." },
  { name: "Stewardship", line: "You did not make yourself. You are responsible for yourself." },
  { name: "Discipline", line: "The willingness to be your own demanding standard." },
  { name: "Excellence", line: "The refusal to put in less than you have." },
  { name: "Purpose", line: "The compass that makes every decision easier." },
] as const;

function sectionHref(baseHref: string, extraQuery: string, section: string, params?: Record<string, string>) {
  const qs = new URLSearchParams(extraQuery || "");
  qs.set("section", section);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v) qs.set(k, v);
    }
  }
  return `${baseHref}?${qs.toString()}`;
}

export function EkklesiaRoom({
  posts,
  communityNotes,
  newsletterOptIn,
  onToggleNewsletter,
  baseHref = "/account",
  extraQuery = "",
}: {
  posts: AccountBroadcast[];
  communityNotes: AccountCommunityNote[];
  newsletterOptIn: boolean;
  onToggleNewsletter?: (next: boolean) => Promise<void>;
  baseHref?: string;
  extraQuery?: string;
}) {
  const [subscribed, setSubscribed] = useState(newsletterOptIn);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const handleToggle = async () => {
    const next = !subscribed;
    setSubscribed(next);
    setJustSaved(false);
    if (!onToggleNewsletter) {
      setJustSaved(true);
      return;
    }
    setSaving(true);
    try {
      await onToggleNewsletter(next);
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 2400);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">Ekklesia</h1>
          <p className="mt-1 text-sm text-ink/65">
            The gathered assembly: daily scripture anchor, dispatches from One Body Temple, and
            verified member reflections.
          </p>
        </div>

        <Link
          href={sectionHref(baseHref, extraQuery, "support", {
            topic: "Community note for Ekklesia",
          })}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-black active:translate-y-px"
        >
          <span>Send a note to the team</span>
          <span aria-hidden>→</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* LEFT 7 COLS: DISPATCHES + COMMUNITY REFLECTIONS */}
        <div className="space-y-5 lg:col-span-7">
          {/* STANDING ANCHOR BANNER */}
          <article
            className="relative overflow-hidden rounded-2xl p-6 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_16px_30px_-14px_rgba(14,14,14,0.4)]"
            style={{
              background:
                "linear-gradient(145deg, #0E0E0E 0%, #201D1A 52%, #443E37 95%, #756D62 140%)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-white/14 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-white ring-1 ring-white/20">
                ANCHOR WORD
              </span>
              <span className="text-xs text-white/65">One Body. One Calling.</span>
            </div>
            <blockquote className="mt-3.5 font-serif text-2xl leading-snug tracking-tight text-white sm:text-[26px]">
              &ldquo;Your body is a temple. Honor it through how you live.&rdquo;
            </blockquote>
            <p className="mt-2.5 max-w-xl text-xs leading-5 text-white/75">
              Your body is a gift entrusted to you. Not to be neglected, and not to be worshipped,
              but to be stewarded with discipline, excellence, and purpose.
            </p>
          </article>

          {/* LIVE STUDIO DISPATCHES */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl tracking-tight text-ink">
                Dispatches from One Body Temple
              </h2>
              <span className="tabular text-xs font-medium text-ink/55">
                {posts.length} {posts.length === 1 ? "active dispatch" : "active dispatches"}
              </span>
            </div>

            {posts.length === 0 ? (
              <div className="rounded-2xl border border-black/[0.09] bg-white p-6 shadow-[0_1px_2px_rgba(14,14,14,0.03)]">
                <p className="text-sm font-semibold text-ink">No time-limited drop codes active today</p>
                <p className="mt-1 text-xs leading-5 text-ink/65">
                  When we publish a daily scripture reflection, early drop window, or private
                  member code from the desk, it lands directly here and in your inbox if Ekklesia
                  email is enabled.
                </p>
              </div>
            ) : (
              posts.map((post) => (
                <article
                  key={post._id}
                  className="rounded-2xl border border-black/[0.09] bg-white p-6 shadow-[0_1px_3px_rgba(14,14,14,0.04)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-bone px-2 py-0.5 text-[11px] font-semibold text-ink">
                      Studio Dispatch
                    </span>
                    <span className="tabular text-xs text-ink/55">
                      Active until {formatShortDate(post.endsAt)}
                    </span>
                  </div>

                  <h3 className="mt-2.5 font-serif text-2xl tracking-tight text-ink">
                    {post.title}
                  </h3>
                  <p className="mt-2.5 whitespace-pre-wrap text-sm leading-6 text-ink/80">
                    {post.body}
                  </p>

                  {post.code ? (
                    <div className="mt-4 rounded-xl border border-dashed border-black/15 bg-[#F8F7F4] p-3.5">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-semibold text-ink">Member code included</span>
                        {post.discountPercent ? (
                          <span className="tabular font-semibold text-ink/70">
                            {post.discountPercent}% off at checkout
                          </span>
                        ) : null}
                      </div>
                      <CopyCode code={post.code} discountPercent={post.discountPercent} />
                    </div>
                  ) : null}
                </article>
              ))
            )}
          </div>

          {/* COMMUNITY REFLECTIONS (REAL VERIFIED PUBLISHED NOTES) */}
          <section className="rounded-2xl border border-black/[0.09] bg-white p-6 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl tracking-tight text-ink">Member Voices</h2>
                <p className="text-xs text-ink/60">
                  Verified reflections from athletes and members wearing the uniform.
                </p>
              </div>
              <Link
                href={sectionHref(baseHref, extraQuery, "reviews")}
                className="inline-flex h-8 items-center rounded-xl bg-bone px-3 text-xs font-semibold text-ink transition hover:bg-bone/80"
              >
                Add your reflection →
              </Link>
            </div>

            {communityNotes.length === 0 ? (
              <div className="mt-4 rounded-xl bg-[#F8F7F4] p-4 text-xs leading-5 text-ink/70">
                Verified member notes appear here as reviews are published. Own a piece already?
                Head to{" "}
                <Link
                  href={sectionHref(baseHref, extraQuery, "reviews")}
                  className="font-semibold text-ink underline underline-offset-4"
                >
                  Reviews
                </Link>{" "}
                to leave the first word on how you train in it.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {communityNotes.slice(0, 4).map((note) => (
                  <article
                    key={note._id}
                    className="rounded-xl border border-black/[0.07] bg-[#F8F7F4] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-ink">{note.authorName}</span>
                        <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-medium text-ink/65 ring-1 ring-black/[0.08]">
                          Verified · {note.productName}
                        </span>
                      </div>
                      <span className="tabular text-[11px] text-ink/55">
                        {note.rating}/5 · {formatShortDate(note.createdAt)}
                      </span>
                    </div>
                    {note.body && note.body !== "Rated this piece." ? (
                      <p className="mt-2 text-xs leading-5 text-ink/80">{note.body}</p>
                    ) : (
                      <p className="mt-2 text-xs text-ink/65">
                        Rated {note.productName} {note.rating} out of 5 stars.
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT 5 COLS: EMAIL PREFERENCE + FIVE PILLARS */}
        <aside className="space-y-4 lg:col-span-5">
          <section className="rounded-2xl border border-black/[0.09] bg-white p-5 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg tracking-tight text-ink">
                  Daily Word &amp; Drop Alerts
                </h2>
                <p className="mt-1 text-xs leading-5 text-ink/65">
                  Receive Ekklesia scripture notes, women&apos;s line updates, and member codes by
                  email.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={subscribed}
                disabled={saving}
                onClick={() => void handleToggle()}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                  subscribed ? "bg-ink" : "bg-black/15"
                }`}
              >
                <span
                  className={`h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
                    subscribed ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-black/[0.07] pt-2.5 text-[11px]">
              <span className="font-medium text-ink/65">
                Status: {subscribed ? "Subscribed to Ekklesia" : "Paused"}
              </span>
              {saving ? (
                <span className="text-ink/55">Saving…</span>
              ) : justSaved ? (
                <span className="font-semibold text-ink">Preference saved</span>
              ) : null}
            </div>
          </section>

          <section className="rounded-2xl border border-black/[0.09] bg-white p-5 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
            <h2 className="font-serif text-lg tracking-tight text-ink">The Five Pillars</h2>
            <p className="mt-0.5 text-xs text-ink/60">
              What One Body Temple stands on every day.
            </p>
            <ol className="mt-4 divide-y divide-black/[0.07]">
              {PILLARS.map((pillar, idx) => (
                <li key={pillar.name} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span className="tabular mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-bone text-[10px] font-bold text-ink">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-ink">{pillar.name}</p>
                    <p className="mt-0.5 text-xs leading-5 text-ink/65">{pillar.line}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-2xl border border-black/[0.09] bg-bone/65 p-5">
            <h2 className="font-serif text-lg tracking-tight text-ink">Speak with the Assembly</h2>
            <p className="mt-1 text-xs leading-5 text-ink/75">
              Want to suggest a silhouette, ask about training groups, or share what you are
              building toward? Every message goes straight to the founders.
            </p>
            <Link
              href={sectionHref(baseHref, extraQuery, "support", {
                topic: "Ekklesia community note",
              })}
              className="mt-3.5 inline-flex h-9 w-full items-center justify-center rounded-xl bg-ink px-4 text-xs font-semibold text-white transition hover:bg-black active:translate-y-px"
            >
              Write to One Body Temple
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
