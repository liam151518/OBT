"use client";

import { HandleSSOCallback } from "@clerk/nextjs";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function Callback() {
  const router = useRouter();
  const next = useSearchParams().get("redirect_url") || "/account";

  function go(url: string) {
    if (url.startsWith("http")) window.location.href = url;
    else router.push(url);
  }

  return (
    <main className="mx-auto max-w-md px-4 pb-16">
      <div className="rounded-3xl bg-bone/55 p-8 sm:p-10">
        <h1 className="font-serif text-5xl tracking-tight">Signing in</h1>
        <p className="mt-4 text-sm text-ink/70">Taking you back to the shop.</p>
        <HandleSSOCallback
          navigateToApp={({ decorateUrl }) => go(decorateUrl(next))}
          navigateToSignIn={() => router.push(`/sign-in?redirect_url=${encodeURIComponent(next)}`)}
          navigateToSignUp={() => router.push(`/sign-up?redirect_url=${encodeURIComponent(next)}`)}
        />
      </div>
    </main>
  );
}

export default function SSOCallbackPage() {
  return (
    <Suspense>
      <Callback />
    </Suspense>
  );
}
