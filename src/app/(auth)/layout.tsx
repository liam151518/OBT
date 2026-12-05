import Link from "next/link";
import { syncSignedInCustomer } from "@/lib/sync-customer";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  await syncSignedInCustomer();
  return (
    <div className="min-h-screen bg-white text-ink">
      <header className="border-b border-black/10 bg-white">
        <div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-8">
          <Link href="/shop" className="w-fit text-sm font-medium text-ink/75 hover:text-ink">
            ← Shop
          </Link>
          <Link href="/" aria-label="One Body Temple" className="justify-self-center">
            <img src="/obt-wordmark-black.svg" alt="" className="h-6 w-auto sm:h-7" />
          </Link>
          <div />
        </div>
      </header>
      <div className="py-12 sm:py-16">{children}</div>
    </div>
  );
}
