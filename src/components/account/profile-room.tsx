"use client";

import { useClerk } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import type { AccountProfileData } from "@/components/account/types";
import { SelectMenu, SwitchToggle } from "@/components/desk/ui/primitives";
import { formatShortDate } from "@/lib/format";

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

type AddressSuggestion = {
  label: string;
  line: string;
  city: string;
  province: string;
  postalCode: string;
};

export function ProfileRoom({
  profile,
  previewMode = false,
  onSaveProfile,
}: {
  profile: AccountProfileData;
  previewMode?: boolean;
  onSaveProfile?: (formData: FormData) => Promise<void>;
}) {
  const { signOut } = useClerk();
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [line, setLine] = useState(profile.line);
  const [city, setCity] = useState(profile.city);
  const [province, setProvince] = useState(profile.province || "Gauteng");
  const [postalCode, setPostalCode] = useState(profile.postalCode);

  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [openMenu, setOpenMenu] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void fetch(`/api/address-search?q=${encodeURIComponent(q)}`)
        .then((r) => r.json())
        .then((data: { results?: AddressSuggestion[] }) => {
          setSuggestions(data.results ?? []);
          setHighlightIdx(0);
        })
        .catch(() => setSuggestions([]));
    }, 240);
    return () => window.clearTimeout(timer);
  }, [query]);

  const applySuggestion = (item: AddressSuggestion) => {
    setLine(item.line);
    setCity(item.city);
    if (PROVINCES.includes(item.province)) setProvince(item.province);
    setPostalCode(item.postalCode);
    setOpenMenu(false);
    setSuggestions([]);
  };

  const inputCls =
    "mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-[#F8F7F4] px-3.5 text-sm font-normal text-ink outline-none transition focus:border-ink focus:bg-white focus:ring-2 focus:ring-ink/12";

  const initials = (name || email || "OB")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">
          Profile &amp; Delivery
        </h1>
        <p className="mt-1 text-sm text-ink/65">
          Keep your South African courier details saved so checkout takes seconds.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* LEFT 8 COLS: IDENTITY + SA DELIVERY FORM */}
        <form
          action={async (formData) => {
            setSaving(true);
            setSaved(false);
            try {
              if (onSaveProfile) {
                await onSaveProfile(formData);
              }
              setSaved(true);
              window.setTimeout(() => setSaved(false), 2800);
            } finally {
              setSaving(false);
            }
          }}
          className="space-y-6 rounded-2xl border border-black/[0.09] bg-white p-6 shadow-[0_1px_3px_rgba(14,14,14,0.04)] lg:col-span-8"
        >
          {/* MEMBER HEADER */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/[0.08] pb-5">
            <div className="flex items-center gap-4">
              {profile.imageUrl ? (
                <img
                  src={profile.imageUrl}
                  alt=""
                  className="h-14 w-14 rounded-full object-cover ring-1 ring-black/12"
                />
              ) : (
                <span className="grid h-14 w-14 place-items-center rounded-full bg-ink text-sm font-bold text-white">
                  {initials}
                </span>
              )}
              <div>
                <p className="font-serif text-xl tracking-tight text-ink">
                  {name || "Account holder"}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {(profile.allEmails.length > 0 ? profile.allEmails : [email])
                    .filter(Boolean)
                    .map((em) => (
                      <span
                        key={em}
                        className="rounded-lg bg-[#F8F7F4] px-2.5 py-0.5 text-xs text-ink/75 ring-1 ring-black/[0.08]"
                      >
                        {em}
                      </span>
                    ))}
                </div>
              </div>
            </div>

            {profile.memberSince ? (
              <span className="tabular text-xs text-ink/55">
                Member since {formatShortDate(profile.memberSince)}
              </span>
            ) : null}
          </div>

          {/* PERSONAL DETAILS */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">
              Identity &amp; Contact
            </h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-ink">
                Full name
                <input
                  name="name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className={inputCls}
                />
              </label>
              <label className="block text-xs font-semibold text-ink">
                Primary email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className={inputCls}
                />
              </label>
              <label className="block text-xs font-semibold text-ink sm:col-span-2">
                South African mobile number (for courier pin &amp; SMS)
                <input
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="082 000 0000…"
                  className={inputCls}
                />
              </label>
            </div>
          </div>

          {/* SAVED COURIER ADDRESS WITH SA AUTOCOMPLETE */}
          <div className="border-t border-black/[0.08] pt-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">
                Default Courier Address (South Africa)
              </h2>
              <span className="text-[11px] text-ink/50">Pre-fills `/checkout`</span>
            </div>

            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div className="relative sm:col-span-2">
                <label className="block text-xs font-semibold text-ink">
                  Street address &amp; suburb
                  <input
                    name="line"
                    autoComplete="street-address"
                    role="combobox"
                    aria-expanded={openMenu && suggestions.length > 0}
                    aria-controls="profile-sa-address-list"
                    aria-autocomplete="list"
                    value={line}
                    onChange={(e) => {
                      setLine(e.target.value);
                      setQuery(e.target.value);
                      setOpenMenu(true);
                    }}
                    onKeyDown={(e) => {
                      if (!openMenu || suggestions.length === 0) return;
                      if (e.key === "ArrowDown") {
                        e.preventDefault();
                        setHighlightIdx((i) => (i + 1) % suggestions.length);
                      } else if (e.key === "ArrowUp") {
                        e.preventDefault();
                        setHighlightIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
                      } else if (e.key === "Enter" && suggestions[highlightIdx]) {
                        e.preventDefault();
                        applySuggestion(suggestions[highlightIdx]);
                      } else if (e.key === "Escape") {
                        setOpenMenu(false);
                      }
                    }}
                    placeholder="Start typing street and suburb…"
                    className={inputCls}
                  />
                </label>

                {openMenu && suggestions.length > 0 ? (
                  <ul
                    id="profile-sa-address-list"
                    role="listbox"
                    className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-black/15 bg-white p-1 shadow-xl"
                  >
                    {suggestions.map((item, idx) => (
                      <li
                        key={`${item.label}-${idx}`}
                        role="option"
                        aria-selected={idx === highlightIdx}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          applySuggestion(item);
                        }}
                        className={`cursor-pointer rounded-lg px-3 py-2 text-xs ${
                          idx === highlightIdx ? "bg-ink text-white" : "text-ink hover:bg-bone/60"
                        }`}
                      >
                        {item.label}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <label className="block text-xs font-semibold text-ink">
                City / Town
                <input
                  name="city"
                  autoComplete="address-level2"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className={inputCls}
                />
              </label>

              <div className="block text-xs font-semibold text-ink">
                <span className="mb-1.5 block">Province</span>
                <SelectMenu
                  key={province}
                  name="province"
                  variant="store"
                  defaultValue={province}
                  onChange={(next) => setProvince(next)}
                  options={PROVINCES.map((p) => ({ value: p, label: p }))}
                />
              </div>

              <label className="block text-xs font-semibold text-ink">
                Postal code
                <input
                  name="postalCode"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="2000…"
                  className={inputCls}
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-black/[0.08] pt-5">
            <SwitchToggle
              name="newsletter"
              defaultChecked={profile.newsletterOptIn}
              label="Receive Ekklesia daily word & private drop codes"
            />

            <div className="flex items-center gap-3">
              {saved ? (
                <span className="rounded-lg bg-bone px-2.5 py-1 text-xs font-semibold text-ink">
                  Changes saved
                </span>
              ) : null}
              <button
                type="submit"
                disabled={saving}
                className="h-11 rounded-xl bg-ink px-6 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-black active:translate-y-px disabled:opacity-45"
              >
                {saving ? "Saving…" : "Save profile"}
              </button>
            </div>
          </div>
        </form>

        {/* RIGHT 4 COLS: SESSION & ACCOUNT CARE */}
        <aside className="space-y-4 lg:col-span-4">
          <section className="rounded-2xl border border-black/[0.09] bg-white p-5 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
            <h2 className="font-serif text-lg tracking-tight text-ink">Session &amp; Security</h2>
            <p className="mt-1 text-xs leading-5 text-ink/65">
              Authenticated via Clerk. Your order history, store credit, and support conversations
              are tied to your verified account.
            </p>
            <div className="mt-4 rounded-xl bg-[#F8F7F4] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">This device</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                  <span className="h-1.5 w-1.5 rounded-full bg-ink" />
                  Active
                </span>
              </div>
              <p className="mt-1 truncate text-[11px] text-ink/60">{email}</p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!previewMode) void signOut({ redirectUrl: "/" });
              }}
              className="mt-4 h-10 w-full rounded-xl border border-black/15 bg-white px-4 text-xs font-semibold text-ink transition hover:bg-bone active:translate-y-px"
            >
              Sign out on this device
            </button>
          </section>

          <section className="rounded-2xl border border-black/[0.09] bg-bone/65 p-5">
            <h2 className="font-serif text-lg tracking-tight text-ink">Delivery Guarantee</h2>
            <p className="mt-1 text-xs leading-5 text-ink/75">
              Standard courier across South Africa is free from R 1,000 net goods (R 99 under
              R 1,000). Tracked Insured cover and personal Founder Delivery are selectable at
              checkout.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
