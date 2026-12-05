import type { MutationCtx, QueryCtx } from "../_generated/server";

type Ctx = QueryCtx | MutationCtx;

/** Desk and machine calls. The Next.js staff client passes CONVEX_SERVER_SECRET. */
export async function assertStaffOrMachine(ctx: Ctx, secret?: string) {
  const expected = process.env.CONVEX_SERVER_SECRET;
  if (secret && expected && secret === expected) return;
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Unauthorized");
  const email = identity.email?.toLowerCase() ?? "";
  const allow = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const role = (identity as { role?: string }).role;
  if (role === "admin" || (email && allow.includes(email))) return;
  throw new Error("Unauthorized");
}

export const RECOGNISED = ["paid", "packing", "shipped", "delivered"] as const;

export function isRecognised(status: string) {
  return (RECOGNISED as readonly string[]).includes(status);
}

/**
 * Resolves the partner profile for a signed-in shopper. The email is derived
 * from the stored customer row, never from the browser, so a caller cannot
 * act on another partner's agreement, bank details, or payout balance.
 */
export async function requirePartner(ctx: Ctx, userId: string) {
  const id = userId?.trim();
  if (!id) throw new Error("Partner profile not found");
  const customer = await ctx.db
    .query("customers")
    .withIndex("by_user", (q) => q.eq("userId", id))
    .unique();
  const email = customer?.email.trim().toLowerCase();
  if (!email) throw new Error("Partner profile not found");
  const affiliates = await ctx.db.query("affiliates").collect();
  const affiliate = affiliates.find((item) => item.email.trim().toLowerCase() === email);
  if (!affiliate) throw new Error("Partner profile not found");
  return affiliate;
}
