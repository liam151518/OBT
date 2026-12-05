import { AccountMenu } from "@/components/site/account-menu";
import { PromoBanner } from "@/components/site/promo-banner";
import { SiteShell } from "@/components/site/site-shell";
import { syncSignedInCustomer } from "@/lib/sync-customer";

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  await syncSignedInCustomer();
  return (
    <>
      <PromoBanner />
      <SiteShell account={<AccountMenu />}>{children}</SiteShell>
    </>
  );
}
