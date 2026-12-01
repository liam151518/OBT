import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";

export const metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-[1440px] flex-col justify-center px-6 py-20">
      <p className="text-xs uppercase tracking-[0.22em] text-ink/50">Account</p>
      <Suspense>
        <Show when="signed-out">
          <h1 className="mt-2 font-serif text-5xl tracking-tight">Sign in</h1>
          <p className="mt-4 max-w-md text-ink/70">
            Sign in to keep this browser&apos;s cart with your account. You can still shop as a guest.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <SignInButton mode="modal">
              <button type="button" className="rounded-full bg-ink px-6 py-3 text-sm text-white">
                Sign in
              </button>
            </SignInButton>
            <SignUpButton mode="modal">
              <button type="button" className="rounded-full border border-ink px-6 py-3 text-sm">
                Create account
              </button>
            </SignUpButton>
          </div>
        </Show>
        <Show when="signed-in">
          <h1 className="mt-2 font-serif text-5xl tracking-tight">Your account</h1>
          <div className="mt-8">
            <UserButton />
          </div>
          <Link href="/shop" className="mt-8 w-fit rounded-full bg-ink px-6 py-3 text-sm text-white">
            Continue shopping
          </Link>
        </Show>
      </Suspense>
    </main>
  );
}
