"use client";

import { useSignIn } from "@clerk/nextjs";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { GoogleAuthButton } from "@/components/site/google-auth-button";

const field = "mt-1 h-12 w-full rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink";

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
      setNotice(error.message || "That email or password was not accepted.");
      return;
    }
    if (signIn.status !== "complete") {
      setNotice("This sign-in needs another check before it can finish.");
      return;
    }
    await signIn.finalize({
      navigate: ({ decorateUrl }) => {
        const url = decorateUrl(next);
        if (url.startsWith("http")) window.location.href = url;
        else router.push(url);
      },
    });
  }

  return (
    <main className="mx-auto max-w-md px-4 pb-16">
      <div className="rounded-3xl bg-bone/55 p-8 sm:p-10">
        <h1 className="font-serif text-5xl tracking-tight">Sign in</h1>
        <div className="mt-8">
          <GoogleAuthButton mode="sign-in" next={next} disabled={fetchStatus === "fetching"} onError={setNotice} />
          <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-[0.14em] text-ink/40">
            <span className="h-px flex-1 bg-black/10" />
            or
            <span className="h-px flex-1 bg-black/10" />
          </div>
        </div>
        <form onSubmit={submit} className="grid gap-4">
          <label className="text-sm">
            Email address
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required className={field} />
          </label>
          <label className="text-sm">
            Password
            <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required className={field} />
          </label>
          {notice ? <p className="text-sm text-ember">{notice}</p> : null}
          <button disabled={fetchStatus === "fetching"} className="mt-2 h-12 rounded-full bg-ink text-sm font-medium text-white disabled:opacity-40">
            {fetchStatus === "fetching" ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <a href={`/sign-up?redirect_url=${encodeURIComponent(next)}`} className="mt-5 inline-block text-sm underline underline-offset-4">
          Create account
        </a>
      </div>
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
