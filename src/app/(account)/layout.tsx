import { auth, currentUser } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";
import { AccountNav } from "@/components/account/account-nav";
import { isAdmin } from "@/lib/session";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth();
  let credit = 0;
  let staff = false;
  let name = "";
  let email = "";
  let imageUrl: string | undefined;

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
    imageUrl = user?.imageUrl;
  }

  return (
    <AccountNav
      name={name}
      email={email}
      imageUrl={imageUrl}
      creditCents={credit}
      isStaff={staff}
    >
      {children}
    </AccountNav>
  );
}
