"use server";

import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { createHash, randomBytes } from "node:crypto";
import { Secret, TOTP } from "otpauth";
import QRCode from "qrcode";
import { redirect } from "next/navigation";
import { setDeskMfaCookie } from "@/lib/desk-mfa-token";
import { isAdmin } from "@/lib/session";

type Meta = {
  deskTotpSecret?: string;
  deskTotpPending?: string;
  deskBackupHashes?: string[];
  deskMfaFails?: number;
  deskMfaLockedUntil?: number;
};

function hash(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

export async function loadMfa() {
  const session = await auth();
  if (!session.userId) redirect("/sign-in?redirect_url=/admin");
  if (!(await isAdmin())) redirect("/account");
  const user = await currentUser();
  const client = await clerkClient();
  const meta = (user?.privateMetadata ?? {}) as Meta;
  if (meta.deskTotpSecret) return { mode: "verify" as const, qr: null, secret: null, backups: null as string[] | null };
  let pending = meta.deskTotpPending;
  if (!pending) {
    pending = new Secret({ size: 20 }).base32;
    await client.users.updateUserMetadata(session.userId, { privateMetadata: { ...meta, deskTotpPending: pending } });
  }
  const email = user?.primaryEmailAddress?.emailAddress ?? "staff";
  const uri = new TOTP({ issuer: "One Body Temple", label: email, secret: Secret.fromBase32(pending) }).toString();
  const qr = await QRCode.toDataURL(uri, { width: 220, margin: 1 });
  return { mode: "enroll" as const, qr, secret: pending, backups: null as string[] | null };
}

export async function verifyMfa(code: string) {
  const session = await auth();
  if (!session.userId || !session.sessionId) redirect("/sign-in?redirect_url=/admin");
  const client = await clerkClient();
  const user = await client.users.getUser(session.userId);
  const meta = (user.privateMetadata ?? {}) as Meta;
  if (meta.deskMfaLockedUntil && meta.deskMfaLockedUntil > Date.now()) throw new Error("Locked");
  const secret = meta.deskTotpSecret ?? meta.deskTotpPending;
  const token = code.replace(/\s/g, "").toUpperCase();
  const totpOk = secret
    ? new TOTP({ secret: Secret.fromBase32(secret) }).validate({ token, window: 1 }) !== null
    : false;
  const backupIndex = (meta.deskBackupHashes ?? []).findIndex((item) => item === hash(token));
  if (!totpOk && backupIndex === -1) {
    const fails = (meta.deskMfaFails ?? 0) + 1;
    await client.users.updateUserMetadata(session.userId, {
      privateMetadata: {
        ...meta,
        deskMfaFails: fails,
        deskMfaLockedUntil: fails >= 8 ? Date.now() + 15 * 60 * 1000 : undefined,
      },
    });
    throw new Error("Code not accepted");
  }
  let backups: string[] | null = null;
  let hashes = meta.deskBackupHashes ?? [];
  let nextSecret = meta.deskTotpSecret;
  if (!meta.deskTotpSecret && meta.deskTotpPending) {
    nextSecret = meta.deskTotpPending;
    backups = Array.from({ length: 8 }, () => {
      const raw = randomBytes(4).toString("hex").toUpperCase();
      return `${raw.slice(0, 4)}-${raw.slice(4)}`;
    });
    hashes = backups.map(hash);
  }
  if (backupIndex >= 0) hashes = hashes.filter((_, index) => index !== backupIndex);
  await client.users.updateUserMetadata(session.userId, {
    privateMetadata: {
      ...meta,
      deskTotpSecret: nextSecret,
      deskTotpPending: undefined,
      deskBackupHashes: hashes,
      deskMfaFails: 0,
      deskMfaLockedUntil: undefined,
    },
  });
  await setDeskMfaCookie(session.userId, session.sessionId);
  return { backups };
}
