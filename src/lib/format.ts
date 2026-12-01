const rand = new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" });

/** Major currency units, such as a shelf price of R550. */
export function formatMajor(amount: number) {
  return rand.format(amount);
}

/** Minor units (cents) stored on orders. */
export function formatCents(cents: number) {
  return rand.format(cents / 100);
}

export function formatDay(iso: string) {
  return new Intl.DateTimeFormat("en-ZA", {
    timeZone: "Africa/Johannesburg",
    day: "numeric",
    month: "short",
  }).format(new Date(`${iso}T12:00:00+02:00`));
}
