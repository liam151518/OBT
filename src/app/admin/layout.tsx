import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { DeskShell } from "@/components/desk/desk-shell";
import { isDeskSessionVerified } from "@/lib/desk-mfa-cookie";
import { isAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session.userId) redirect("/sign-in?redirect_url=/admin");
  if (!(await isAdmin())) redirect("/account");
  // Defence in depth: `src/proxy.ts` already redirects an unverified desk
  // request, so this only fires if the proxy is bypassed. Redirecting here
  // instead of rendering means a new page cannot forget the gate.
  if (!(await isDeskSessionVerified(session.userId, session.sessionId))) {
    redirect("/admin/mfa");
  }
  return <DeskShell>{children}</DeskShell>;
}
