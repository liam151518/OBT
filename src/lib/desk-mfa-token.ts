import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

function key() {
  return process.env.DESK_MFA_SECRET || process.env.CLERK_SECRET_KEY || "obt-desk-dev";
}

export function signDeskMfa(userId: string, sessionId: string) {
  return createHmac("sha256", key()).update(`desk.${userId}.${sessionId}`).digest("hex");
}

export async function isDeskSessionVerified(userId: string, sessionId: string | null) {
  if (!sessionId) return false;
  const cookie = (await cookies()).get("desk_mfa")?.value;
  if (!cookie) return false;
  const expected = signDeskMfa(userId, sessionId);
  const a = Buffer.from(cookie);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function setDeskMfaCookie(userId: string, sessionId: string) {
  (await cookies()).set("desk_mfa", signDeskMfa(userId, sessionId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}
