"use client";

import { useSignIn } from "@clerk/nextjs";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function SignInForm() {
  const { signIn, fetchStatus } = useSignIn();
  const router = useRouter();
  const next = useSearchParams().get("redirect_url") || "/account";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setNotice("");
    const { error } = await signIn.password({ identifier: email, password });
    if (error) {
      setNotice(error.message || "That email or password was not accepted");
      return;
    }
    router.push(next);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <img src="/obt-wordmark-white.svg" alt="One Body Temple" className="mb-8 h-8 w-auto" />
      <h1 className="font-serif text-4xl">Sign in</h1>
      <form onSubmit={submit} className="mt-6 grid gap-3">
        <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required placeholder="Email" className="h-11 rounded-xl bg-[#141414] px-3 outline-none focus:ring-2 focus:ring-[#C2410C]" />
        <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required placeholder="Password" className="h-11 rounded-xl bg-[#141414] px-3 outline-none focus:ring-2 focus:ring-[#C2410C]" />
        {notice ? <p className="text-sm text-white">{notice}</p> : null}
        <button disabled={fetchStatus === "fetching"} className="h-11 rounded-xl bg-[#C2410C] font-medium text-[#0A0A0A]">
          Sign in
        </button>
      </form>
      <a href={`/sign-up?redirect_url=${encodeURIComponent(next)}`} className="mt-4 text-sm">
        Create account
      </a>
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
