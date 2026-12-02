const SHOP_TZ = "Africa/Johannesburg";

const rand = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const randWhole = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

function tidyRand(formatted: string) {
  return formatted.replace(/,00$/, "").replace(/\.00$/, "");
}

/** Major currency units, such as a shelf price of R550. */
export function formatMajor(amount: number) {
  if (Number.isInteger(amount)) return tidyRand(randWhole.format(amount));
  return rand.format(amount);
}

/** Minor units (cents) stored on orders. */
export function formatCents(cents: number) {
  const major = cents / 100;
  if (Number.isInteger(major)) return tidyRand(randWhole.format(major));
  return rand.format(major);
}

/** Compact currency for tight chart axis ticks (minor units/cents). */
export function formatAxisCents(cents: number) {
  const major = cents / 100;
  if (major === 0) return "R0";
  if (Math.abs(major) >= 1_000_000) return `R${(major / 1_000_000).toFixed(1)}m`;
  if (Math.abs(major) >= 1_000) return `R${(major / 1_000).toFixed(major >= 10_000 ? 0 : 1)}k`;
  return `R${Math.round(major)}`;
}

export function formatDay(iso: string) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  return new Intl.DateTimeFormat("en-ZA", {
    timeZone: SHOP_TZ,
    day: "numeric",
    month: "short",
  }).format(new Date(`${iso}T12:00:00+02:00`));
}

export function formatDateTime(ms: number) {
  return new Intl.DateTimeFormat("en-ZA", {
    timeZone: SHOP_TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ms));
}

export function formatShortDate(ms: number) {
  return new Intl.DateTimeFormat("en-ZA", {
    timeZone: SHOP_TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(ms));
}

export function formatRelativeTime(ms: number | null | undefined, now = Date.now()) {
  if (!ms) return "Never";
  const diffSec = Math.max(0, Math.floor((now - ms) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatShortDate(ms);
}
