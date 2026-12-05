/**
 * Pure crypto for the Desk MFA gate. No `next/headers` import, so
 * `src/proxy.ts` can use this to enforce and re-arm the gate before
 * any route renders.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

/** Inactivity window before The Desk asks for the authenticator code again. */
export const DESK_MFA_WINDOW_MS = 15 * 60 * 1000;

/** Tolerate a little clock skew between the issuing and verifying process. */
const FUTURE_TOLERANCE_MS = 60 * 1000;

function key() {
  return process.env.DESK_MFA_SECRET || process.env.CLERK_SECRET_KEY || "obt-desk-dev";
}

function mac(userId: string, sessionId: string, issuedAt: number) {
  return createHmac("sha256", key()).update(`desk.${userId}.${sessionId}.${issuedAt}`).digest("hex");
}

/** Cookie value: `<issuedAt>.<hmac>`. Re-issued on every verified request. */
export function signDeskMfa(userId: string, sessionId: string, issuedAt = Date.now()) {
  return `${issuedAt}.${mac(userId, sessionId, issuedAt)}`;
}

/**
 * True only when the cookie was issued by us, for this Clerk session,
 * inside the inactivity window. A cookie from an older format fails the
 * timestamp parse and is rejected, so the next desk visit re-prompts.
 */
export function verifyDeskMfa(
  value: string | undefined,
  userId: string,
  sessionId: string | null,
  now = Date.now(),
) {
  if (!value || !sessionId) return false;
  const [issuedRaw, given] = value.split(".");
  const issuedAt = Number(issuedRaw);
  if (!given || !Number.isFinite(issuedAt)) return false;

  const expected = mac(userId, sessionId, issuedAt);
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

  if (issuedAt > now + FUTURE_TOLERANCE_MS) return false;
  return now - issuedAt < DESK_MFA_WINDOW_MS;
}
