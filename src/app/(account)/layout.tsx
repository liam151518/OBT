import Link from "next/link";
import { auth, currentUser } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";
import { AccountNav } from "@/components/account/account-nav";
import { ShopFrame } from "@/components/site/shop-frame";
import { formatCents } from "@/lib/format";
import { isAdmin } from "@/lib/session";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth();
  let credit = 0;
  let staff = false;
  let name = "";
  let email = "";
  if (userId) {
    const [user, amount, admin] = await Promise.all([
      currentUser(),
      fetchQuery(api.checkout.creditForUser, { userId }).catch(() => 0),
      isAdmin(),
    ]);
    credit = amount;
    staff = admin;
    name = user?.fullName || user?.firstName || "";
    email = user?.primaryEmailAddress?.emailAddress ?? "";
  }

  return (
    <ShopFrame>
      <div className="mx-auto max-w-[1100px] px-4 pb-16 sm:px-6">
        {userId ? (
          <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-serif text-5xl tracking-tight">{name || "Account"}</h1>
              {email ? <p className="mt-2 text-sm text-ink/60">{email}</p> : null}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="rounded-full bg-bone px-4 py-2 text-sm tabular-nums">Credit {formatCents(credit)}</p>
              {staff ? (
                <Link href="/admin" className="rounded-full bg-ink px-4 py-2 text-sm text-white">
                  The Desk
                </Link>
              ) : null}
            </div>
          </header>
        ) : null}
        <AccountNav />
        {children}
      </div>
    </ShopFrame>
  );
}
