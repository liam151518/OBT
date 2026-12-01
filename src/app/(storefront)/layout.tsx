import { AccountMenu } from "@/components/site/account-menu";
import { PromoBanner } from "@/components/site/promo-banner";
import { SiteShell } from "@/components/site/site-shell";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PromoBanner />
      <SiteShell account={<AccountMenu />}>{children}</SiteShell>
    </>
  );
}
