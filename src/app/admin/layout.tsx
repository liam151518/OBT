import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { DeskShell } from "@/components/desk/desk-shell";
import { isDeskSessionVerified } from "@/lib/desk-mfa-token";
import { isAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session.userId) redirect("/sign-in?redirect_url=/admin");
  if (!(await isAdmin())) redirect("/account");
  if (!(await isDeskSessionVerified(session.userId, session.sessionId))) {
    // Zero database reads before TOTP verification
    return <div className="desk min-h-screen bg-[#FAFAF8] text-[#161616]">{children}</div>;
  }
  return <DeskShell>{children}</DeskShell>;
}
