import { createHmac, timingSafeEqual } from "node:crypto";

export type KeepState = "none" | "active" | "spent";

const TWO_HOURS = 2 * 60 * 60 * 1000;

function secret() {
  return process.env.DESK_MFA_SECRET || process.env.CLERK_SECRET_KEY || "obt-dev-keep";
}

export function signKeepOffer(state: KeepState, exp: number) {
  const payload = `${state}.${exp}`;
  const mac = createHmac("sha256", secret()).update(payload).digest("hex");
  return `${payload}.${mac}`;
}

export function readKeepOffer(token: string | undefined, now = Date.now()): KeepState {
  if (!token) return "none";
  const [state, expRaw, mac] = token.split(".");
  if (!state || !expRaw || !mac) return "none";
  const exp = Number(expRaw);
  const expected = createHmac("sha256", secret()).update(`${state}.${expRaw}`).digest("hex");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return "none";
  if (exp < now) return "none";
  if (state === "active" || state === "spent" || state === "none") return state;
  return "none";
}

export function keepExpiry(now = Date.now()) {
  return now + TWO_HOURS;
}
