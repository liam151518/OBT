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
  }[];
  action: (formData: FormData) => Promise<void>;
}) {
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [sent, setSent] = useState(false);
  const [chosen, setChosen] = useState(`${picks[0]?.orderId ?? ""}::${picks[0]?.slug ?? ""}`);

  return (
    <form
      action={async (fd) => {
        await action(fd);
        setBody("");
        setSent(true);
      }}
      className="space-y-5 rounded-2xl border border-black/10 bg-bone/55 p-6"
    >
      <input type="hidden" name="pick" value={chosen} />
      <input type="hidden" name="rating" value={rating} />

      <div className="space-y-2">
        <span className="block text-sm font-medium text-ink">Select piece</span>
        <div className="grid gap-2 sm:grid-cols-2">
          {picks.map((pick) => {
            const val = `${pick.orderId}::${pick.slug}`;
            const active = chosen === val;
            return (
              <button
                key={pick.key}
                type="button"
                onClick={() => {
                  setChosen(val);
                  setSent(false);
                }}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left text-sm transition ${
                  active
                    ? "border-ember bg-white ring-1 ring-ember"
                    : "border-black/10 bg-white hover:border-black/25"
                }`}
              >
                {pick.image ? (
                  <img
                    src={pick.image}
                    alt=""
                    className="h-12 w-10 shrink-0 rounded border border-black/10 bg-white object-contain"
                  />
                ) : null}
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink">{pick.name}</span>
                  <span className="block text-xs text-ink/60">
                    {pick.color} · {pick.size}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="block text-sm font-medium text-ink">Rating</span>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              aria-label={`${star} stars`}
              className="rounded-lg p-1 transition hover:scale-110"
            >
              <svg
                viewBox="0 0 20 20"
                className={`h-6 w-6 ${
                  star <= rating ? "fill-ember text-ember" : "fill-black/15 text-black/15"
                }`}
              >
                <path d="m10 2 2.3 4.7 5.2.8-3.8 3.6.9 5.2L10 13.8l-4.6 2.5.9-5.2L2.5 7.5l5.2-.8L10 2Z" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <label className="block text-sm font-medium text-ink">
        Headline
        <input
          name="title"
          required
          minLength={3}
          placeholder="How it fits and wears"
          className="mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-white px-3.5 text-sm font-normal outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
        />
      </label>

      <label className="block text-sm font-medium text-ink">
        <span className="flex items-baseline justify-between">
          <span>Review</span>
          <span className="tabular text-xs font-normal text-ink/55">{body.trim().length} / 24 min</span>
        </span>
        <textarea
          name="body"
          required
          minLength={24}
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Share how the fabric, cut, and sizing hold up in training…"
          className="mt-1.5 w-full rounded-xl border border-black/15 bg-white p-3.5 text-sm font-normal outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
        />
      </label>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          className="h-11 rounded-xl bg-ember px-6 text-sm font-semibold text-white transition hover:opacity-95"
        >
          Submit review
        </button>
        {sent ? <span className="text-sm font-medium text-[#166534]">Submitted for review.</span> : null}
      </div>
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
    "mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-white px-3.5 text-sm font-normal outline-none transition focus:border-ember focus:ring-2 focus:ring-ember/25";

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
            label="Receive member newsletter dispatches"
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
      <h3 className="font-serif text-2xl tracking-tight">New message</h3>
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
          className="mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-white px-3.5 text-sm font-normal outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
        />
      </label>

      <label className="block text-sm font-medium text-ink">
        Message
        <textarea
          name="body"
          required
          minLength={2}
          rows={4}
          className="mt-1.5 w-full rounded-xl border border-black/15 bg-white p-3.5 text-sm font-normal outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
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
