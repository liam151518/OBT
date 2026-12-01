"use client";

import { useSignUp } from "@clerk/nextjs";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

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
      <h1 className="font-serif text-5xl tracking-tight">Create account</h1>
      <form onSubmit={submit} className="mt-8 grid gap-3">
        <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required placeholder="Email" className="h-12 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
        <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required placeholder="Password" className="h-12 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
        {pending ? (
          <input value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" placeholder="Email code" className="h-12 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
        ) : null}
        {notice ? <p className="text-sm text-ember">{notice}</p> : null}
        <button disabled={fetchStatus === "fetching"} className="mt-2 h-12 rounded-full bg-ink text-sm font-medium text-white disabled:opacity-40">
          {pending ? "Verify" : "Create account"}
        </button>
      </form>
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
