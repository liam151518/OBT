import { cache } from "react";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { isDeskSessionVerified } from "@/lib/desk-mfa-cookie";

export const isAdmin = cache(async () => {
  const user = await currentUser();
  if (!user) return false;
  if (user.publicMetadata?.role === "admin") return true;
  const allow = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const email = user.primaryEmailAddress?.emailAddress?.toLowerCase() ?? "";
  return Boolean(email && allow.includes(email));
});

export const requireStaff = cache(async () => {
  const session = await auth();
  if (!session.userId) redirect("/sign-in?redirect_url=/admin");
  if (!(await isAdmin())) redirect("/account");
  if (!(await isDeskSessionVerified(session.userId, session.sessionId))) redirect("/admin/mfa");
  return session;
});

export const staffClient = cache(async () => {
  await requireStaff();
  return process.env.CONVEX_SERVER_SECRET ?? "";
});
