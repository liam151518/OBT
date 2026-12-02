"use client";

import { useSignUp } from "@clerk/nextjs";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { GoogleAuthButton } from "@/components/site/google-auth-button";

const field = "mt-1 h-12 w-full rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink";

function SignUpForm() {
  const { signUp, fetchStatus } = useSignUp();
  const router = useRouter();
  const next = useSearchParams().get("redirect_url") || "/account";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setNotice("");
    if (!pending) {
      const { error } = await signUp.password({ emailAddress: email, password });
      if (error) {
        setNotice(error.message || "Could not create the account");
        return;
      }
      await signUp.verifications.sendEmailCode();
      setPending(true);
      return;
    }
    const { error } = await signUp.verifications.verifyEmailCode({ code });
    if (error) {
      setNotice(error.message || "That code was not accepted");
      return;
    }
    await signUp.finalize({
      navigate: async () => router.push(next),
    });
  }

  return (
    <main className="mx-auto max-w-md px-4 pb-16">
      <div className="rounded-3xl bg-bone/55 p-8 sm:p-10">
        <h1 className="font-serif text-5xl tracking-tight">Create account</h1>
        {pending ? null : (
          <div className="mt-8">
            <GoogleAuthButton mode="sign-up" next={next} disabled={fetchStatus === "fetching"} onError={setNotice} />
            <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-[0.14em] text-ink/40">
              <span className="h-px flex-1 bg-black/10" />
              or
              <span className="h-px flex-1 bg-black/10" />
            </div>
          </div>
        )}
        <form onSubmit={submit} className={pending ? "mt-8 grid gap-4" : "grid gap-4"}>
          <label className="text-sm">
            Email address
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required className={field} />
          </label>
          <label className="text-sm">
            Password
            <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required className={field} />
          </label>
          {pending ? (
            <label className="text-sm">
              6-digit verification code
              <input value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" required className={field} />
            </label>
          ) : null}
          {notice ? <p className="text-sm text-ember">{notice}</p> : null}
          <button disabled={fetchStatus === "fetching"} className="mt-2 h-12 rounded-full bg-ink text-sm font-medium text-white disabled:opacity-40">
            {fetchStatus === "fetching" ? "Working…" : pending ? "Verify" : "Create account"}
          </button>
        </form>
        <a href={`/sign-in?redirect_url=${encodeURIComponent(next)}`} className="mt-5 inline-block text-sm underline underline-offset-4">
          Sign in
        </a>
      </div>
    </main>
  );
}

export default function SignUpPage() {
  return (
    <Suspense>
      <SignUpForm />
    </Suspense>
  );
}
