import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";

function AccountIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7">
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5.5 19.2c1.4-2.6 3.6-3.9 6.5-3.9s5.1 1.3 6.5 3.9" strokeLinecap="round" />
    </svg>
  );
}

export function AccountMenu() {
  return (
    <Suspense>
      <Show when="signed-out">
        <Link href="/sign-in" aria-label="Sign in" className="grid h-10 w-10 place-items-center rounded-full hover:opacity-60">
          <AccountIcon />
        </Link>
      </Show>
      <Show when="signed-in">
        <Link href="/account" className="hidden px-2 text-sm sm:inline">
          Account
        </Link>
        <div className="grid h-10 w-10 place-items-center">
          <UserButton />
        </div>
      </Show>
    </Suspense>
  );
}
