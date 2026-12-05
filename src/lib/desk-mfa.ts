import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { createHash, randomBytes } from "node:crypto";
import { Secret, TOTP } from "otpauth";
import QRCode from "qrcode";
import { redirect } from "next/navigation";
import { setDeskMfaCookie } from "@/lib/desk-mfa-cookie";
import { isAdmin } from "@/lib/session";

const BRAND_ISSUER = "One Body Temple";

export type DeskMfaMetadata = {
  deskTotpSecret?: string;
  deskTotpPending?: string;
  deskBackupHashes?: string[];
  deskMfaFails?: number;
  deskMfaLockedUntil?: number;
};

function hashBackup(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

export async function loadDeskMfaState() {
  const session = await auth();
  if (!session.userId) redirect("/sign-in?redirect_url=/admin");
  if (!(await isAdmin())) redirect("/account");
  const user = await currentUser();
  const client = await clerkClient();
  const meta = (user?.privateMetadata ?? {}) as DeskMfaMetadata;
  const lockedUntil =
    meta.deskMfaLockedUntil && meta.deskMfaLockedUntil > Date.now() ? meta.deskMfaLockedUntil : null;

  if (meta.deskTotpSecret) {
    return {
      mode: "verify" as const,
      qr: null,
      secret: null,
      backups: null as string[] | null,
      email: user?.primaryEmailAddress?.emailAddress ?? "",
      lockedUntil,
    };
  }

  let pending = meta.deskTotpPending;
  if (!pending) {
    pending = new Secret({ size: 20 }).base32;
    await client.users.updateUserMetadata(session.userId, {
      privateMetadata: { ...meta, deskTotpPending: pending },
    });
  }
  const email = user?.primaryEmailAddress?.emailAddress ?? "staff";
  const uri = new TOTP({
    issuer: BRAND_ISSUER,
    label: email,
    secret: Secret.fromBase32(pending),
  }).toString();
  const qr = await QRCode.toDataURL(uri, { width: 220, margin: 1 });
  return {
    mode: "enroll" as const,
    qr,
    secret: pending,
    backups: null as string[] | null,
    email,
    lockedUntil,
  };
}

export async function verifyDeskMfaCode(rawCode: string) {
  const session = await auth();
  if (!session.userId || !session.sessionId) redirect("/sign-in?redirect_url=/admin");
  if (!(await isAdmin())) redirect("/account");
  const client = await clerkClient();
  const user = await client.users.getUser(session.userId);
  const meta = (user.privateMetadata ?? {}) as DeskMfaMetadata;

  if (meta.deskMfaLockedUntil && meta.deskMfaLockedUntil > Date.now()) {
    const mins = Math.max(1, Math.ceil((meta.deskMfaLockedUntil - Date.now()) / 60_000));
    throw new Error(`Too many failed codes. Try again in ${mins}m.`);
  }

  const secret = meta.deskTotpSecret ?? meta.deskTotpPending;
  const normalized = rawCode.replace(/\s/g, "").toUpperCase();
  const digitsOnly = normalized.replace(/-/g, "");
  const formattedBackup =
    digitsOnly.length === 8 && !normalized.includes("-")
      ? `${digitsOnly.slice(0, 4)}-${digitsOnly.slice(4)}`
      : normalized;

  const totpOk =
    secret && /^\d{6}$/.test(normalized)
      ? new TOTP({ secret: Secret.fromBase32(secret) }).validate({ token: normalized, window: 1 }) !== null
      : false;

  const backupHashes = meta.deskBackupHashes ?? [];
  const backupIndex = backupHashes.findIndex(
    (item) => item === hashBackup(formattedBackup) || item === hashBackup(normalized),
  );

  if (!totpOk && backupIndex === -1) {
    const fails = (meta.deskMfaFails ?? 0) + 1;
    const lockedUntil = fails >= 8 ? Date.now() + 15 * 60 * 1000 : undefined;
    await client.users.updateUserMetadata(session.userId, {
      privateMetadata: {
        ...meta,
        deskMfaFails: fails,
        deskMfaLockedUntil: lockedUntil,
      },
    });
    if (lockedUntil) throw new Error("Locked for 15 minutes after 8 failed attempts.");
    throw new Error(`Code not accepted (${8 - fails} attempts left).`);
  }

  let backups: string[] | null = null;
  let hashes = backupHashes;
  let nextSecret = meta.deskTotpSecret;

  if (!meta.deskTotpSecret && meta.deskTotpPending) {
    nextSecret = meta.deskTotpPending;
    backups = Array.from({ length: 8 }, () => {
      const raw = randomBytes(4).toString("hex").toUpperCase();
      return `${raw.slice(0, 4)}-${raw.slice(4)}`;
    });
    hashes = backups.map(hashBackup);
  }

  if (backupIndex >= 0) {
    hashes = hashes.filter((_, index) => index !== backupIndex);
  }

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
