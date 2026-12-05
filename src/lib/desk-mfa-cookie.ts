/**
 * Cookie side of the Desk MFA gate. Server components and server actions
 * read and write through here; `src/proxy.ts` enforces and re-arms the
 * sliding window with the pure helpers in `desk-mfa-token.ts`.
 */
import { cookies } from "next/headers";
import { DESK_MFA_WINDOW_MS, signDeskMfa, verifyDeskMfa } from "@/lib/desk-mfa-token";

export async function isDeskSessionVerified(userId: string, sessionId: string | null) {
  if (!sessionId) return false;
  const cookie = (await cookies()).get("desk_mfa")?.value;
  return verifyDeskMfa(cookie, userId, sessionId);
}

export async function setDeskMfaCookie(userId: string, sessionId: string) {
  (await cookies()).set("desk_mfa", signDeskMfa(userId, sessionId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    // The browser drops the cookie on its own if the sliding re-arm ever stops.
    maxAge: DESK_MFA_WINDOW_MS / 1000,
  });
}
