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
