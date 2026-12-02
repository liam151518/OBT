"use client";

import { useClerk } from "@clerk/nextjs";
import { useState } from "react";
import { SelectMenu, SwitchToggle } from "@/components/desk/ui/primitives";

const PROVINCES = [
  "Gauteng",
  "Western Cape",
  "KwaZulu-Natal",
  "Eastern Cape",
  "Free State",
  "Mpumalanga",
  "Limpopo",
  "North West",
  "Northern Cape",
];

function Stars({
  rating,
  onPick,
}: {
  rating: number;
  onPick?: (value: number) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={!onPick}
          onClick={() => onPick?.(star)}
          aria-label={`${star} stars`}
          className="rounded-lg p-1 transition active:scale-95 disabled:cursor-default"
        >
          <svg
            viewBox="0 0 20 20"
            className={`h-7 w-7 ${star <= rating ? "fill-ink text-ink" : "fill-black/15 text-black/15"}`}
          >
            <path d="m10 2 2.3 4.7 5.2.8-3.8 3.6.9 5.2L10 13.8l-4.6 2.5.9-5.2L2.5 7.5l5.2-.8L10 2Z" />
          </svg>
        </button>
      ))}
    </div>
  );
}

export function ReviewComposer({
  picks,
  action,
}: {
  picks: {
    key: string;
    orderId: string;
    slug: string;
    name: string;
    color: string;
    size: string;
    image?: string;
    reference?: string;
    existing?: { rating: number; title: string; body: string; status: string } | null;
  }[];
  action: (formData: FormData) => Promise<void>;
}) {
  return (
    <div className="space-y-3">
      {picks.map((pick) =>
        pick.existing ? (
          <article key={pick.key} className="flex gap-4 rounded-2xl border border-black/10 bg-white p-4">
            {pick.image ? (
              <img src={pick.image} alt="" className="h-20 w-16 shrink-0 rounded-xl border border-black/10 bg-white object-contain p-1" />
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="font-medium text-ink">{pick.name}</p>
              <p className="text-xs text-ink/60">
                {pick.color} · {pick.size}
                {pick.reference ? ` · ${pick.reference}` : ""}
              </p>
              <Stars rating={pick.existing.rating} />
              {pick.existing.body && pick.existing.body !== "Rated this piece." ? (
                <p className="mt-1 text-sm leading-6 text-ink/80">{pick.existing.body}</p>
              ) : null}
            </div>
          </article>
        ) : (
          <PieceReview key={pick.key} pick={pick} action={action} />
        ),
      )}
    </div>
  );
}

function PieceReview({
  pick,
  action,
}: {
  pick: {
    orderId: string;
    slug: string;
    name: string;
    color: string;
    size: string;
    image?: string;
    reference?: string;
  };
  action: (formData: FormData) => Promise<void>;
}) {
  const [rating, setRating] = useState(5);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <form
      action={async (formData) => {
        setBusy(true);
        setError("");
        try {
          await action(formData);
        } catch (caught) {
          setError(caught instanceof Error ? caught.message : "Could not save the review");
          setBusy(false);
        }
      }}
      className="rounded-2xl border border-black/10 bg-bone/55 p-4"
    >
      <input type="hidden" name="orderId" value={pick.orderId} />
      <input type="hidden" name="slug" value={pick.slug} />
      <input type="hidden" name="title" value={pick.name} />
      <input type="hidden" name="rating" value={rating} />
      <div className="flex flex-wrap items-center gap-4">
        {pick.image ? (
          <img src={pick.image} alt="" className="h-20 w-16 shrink-0 rounded-xl border border-black/10 bg-white object-contain p-1" />
        ) : null}
        <div className="min-w-0 flex-1">
          <p className="font-medium text-ink">{pick.name}</p>
          <p className="text-xs text-ink/60">
            {pick.color} · {pick.size}
            {pick.reference ? ` · ${pick.reference}` : ""}
          </p>
          <Stars rating={rating} onPick={setRating} />
        </div>
      </div>
      <textarea
        name="body"
        rows={2}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="A line is enough. Stars are enough on their own."
        className="mt-3 w-full rounded-xl border border-black/15 bg-white p-3 text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/15"
      />
      {error ? <p className="mt-2 text-sm text-ink">{error}</p> : null}
      <button
        type="submit"
        disabled={busy}
        className="mt-3 h-11 rounded-xl bg-ink px-5 text-sm font-semibold text-white transition hover:bg-black disabled:opacity-40"
      >
        {busy ? "Saving…" : "Leave review"}
      </button>
    </form>
  );
}

export function ProfileFormClient({
  defaultName,
  defaultEmail,
  allEmails,
  imageUrl,
  defaultPhone,
  defaultLine,
  defaultCity,
  defaultProvince,
  defaultPostalCode,
  defaultNewsletter,
  action,
}: {
  defaultName: string;
  defaultEmail: string;
  allEmails: string[];
  imageUrl?: string;
  defaultPhone: string;
  defaultLine: string;
  defaultCity: string;
  defaultProvince: string;
  defaultPostalCode: string;
  defaultNewsletter: boolean;
  action: (formData: FormData) => Promise<void>;
}) {
  const { signOut } = useClerk();
  const [saved, setSaved] = useState(false);

  const inputCls =
    "mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-white px-3.5 text-sm font-normal outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/15";

  return (
    <div className="space-y-6">
      <form
        action={async (fd) => {
          await action(fd);
          setSaved(true);
        }}
        className="space-y-6 rounded-2xl border border-black/10 bg-bone/55 p-6"
      >
        <div className="flex items-center gap-4 border-b border-black/10 pb-5">
          {imageUrl ? (
            <img src={imageUrl} alt="" className="h-14 w-14 rounded-full object-cover ring-1 ring-black/10" />
          ) : (
            <span className="grid h-14 w-14 place-items-center rounded-full bg-ink text-base font-semibold text-white">
              {(defaultName || defaultEmail || "OB").slice(0, 2).toUpperCase()}
            </span>
          )}
          <div>
            <p className="font-semibold text-ink">{defaultName || "Account holder"}</p>
            <div className="mt-0.5 flex flex-wrap gap-1.5">
              {(allEmails.length > 0 ? allEmails : [defaultEmail]).filter(Boolean).map((em) => (
                <span key={em} className="rounded-lg bg-white px-2.5 py-0.5 text-xs text-ink/70 ring-1 ring-black/10">
                  {em}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-ink">
            Full name
            <input name="name" defaultValue={defaultName} required className={inputCls} />
          </label>
          <label className="block text-sm font-medium text-ink">
            Primary email
            <input name="email" type="email" defaultValue={defaultEmail} required className={inputCls} />
          </label>
          <label className="block text-sm font-medium text-ink sm:col-span-2">
            Phone number
            <input name="phone" defaultValue={defaultPhone} className={inputCls} />
          </label>
        </div>

        <div className="border-t border-black/10 pt-5">
          <p className="mb-3 text-sm font-semibold text-ink">Saved delivery address</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-ink sm:col-span-2">
              Street address
              <input name="line" defaultValue={defaultLine} className={inputCls} />
            </label>
            <label className="block text-sm font-medium text-ink">
              City
              <input name="city" defaultValue={defaultCity} className={inputCls} />
            </label>
            <div className="block text-sm font-medium text-ink">
              <span className="mb-1.5 block">Province</span>
              <SelectMenu
                name="province"
                variant="store"
                defaultValue={defaultProvince || "Gauteng"}
                options={PROVINCES.map((p) => ({ value: p, label: p }))}
              />
            </div>
            <label className="block text-sm font-medium text-ink">
              Postal code
              <input name="postalCode" defaultValue={defaultPostalCode} className={inputCls} />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-black/10 pt-5">
          <SwitchToggle
            name="newsletter"
            defaultChecked={defaultNewsletter}
            label="Send Ekklesia to this email"
          />

          <div className="flex items-center gap-3">
            {saved ? <span className="text-sm font-medium text-[#166534]">Saved</span> : null}
            <button
              type="submit"
              className="h-11 rounded-xl bg-ink px-6 text-sm font-semibold text-white hover:bg-black"
            >
              Save profile
            </button>
          </div>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white p-5">
        <div>
          <p className="text-sm font-semibold text-ink">Active session</p>
          <p className="text-xs text-ink/60">Signed in on this device</p>
        </div>
        <button
          type="button"
          onClick={() => void signOut({ redirectUrl: "/" })}
          className="h-10 rounded-xl border border-black/15 px-4 text-sm font-medium text-ink hover:bg-bone"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

export function NewMessageForm({
  email,
  orderOptions,
  action,
}: {
  email: string;
  orderOptions: { value: string; label: string }[];
  action: (formData: FormData) => Promise<void>;
}) {
  return (
    <form action={action} className="space-y-4 rounded-2xl border border-black/10 bg-bone/55 p-6">
      <h3 className="font-serif text-2xl tracking-tight">New support</h3>
      <input type="hidden" name="email" value={email} />

      {orderOptions.length > 1 ? (
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-ink">Related order</span>
          <SelectMenu
            name="orderId"
            variant="store"
            defaultValue=""
            options={orderOptions}
          />
        </div>
      ) : null}

      <label className="block text-sm font-medium text-ink">
        Subject
        <input
          name="subject"
          required
          placeholder="Order question, sizing, or delivery"
          className="mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-white px-3.5 text-sm font-normal outline-none focus:border-ink focus:ring-2 focus:ring-ink/15"
        />
      </label>

      <label className="block text-sm font-medium text-ink">
        Message
        <textarea
          name="body"
          required
          minLength={2}
          rows={4}
          className="mt-1.5 w-full rounded-xl border border-black/15 bg-white p-3.5 text-sm font-normal outline-none focus:border-ink focus:ring-2 focus:ring-ink/15"
        />
      </label>

      <button
        type="submit"
        className="h-11 rounded-xl bg-ink px-6 text-sm font-semibold text-white hover:bg-black"
      >
        Send message
      </button>
    </form>
  );
}
