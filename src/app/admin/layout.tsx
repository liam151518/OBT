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
  // This layout also wraps /admin/mfa. Redirecting to that page from here
  // loops and the authenticator form never paints. The proxy sends every
  // other /admin URL there; this branch only renders that form.
  if (!(await isDeskSessionVerified(session.userId, session.sessionId))) {
    return children;
  }
  return <DeskShell>{children}</DeskShell>;
}
