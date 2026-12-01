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
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <img src="/obt-wordmark-white.svg" alt="One Body Temple" className="mb-8 h-8 w-auto" />
      <h1 className="font-serif text-4xl">Create account</h1>
      <form onSubmit={submit} className="mt-6 grid gap-3">
        <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required placeholder="Email" className="h-11 rounded-xl bg-[#141414] px-3 outline-none focus:ring-2 focus:ring-[#C2410C]" />
        <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required placeholder="Password" className="h-11 rounded-xl bg-[#141414] px-3 outline-none focus:ring-2 focus:ring-[#C2410C]" />
        {pending ? (
          <input value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" placeholder="Email code" className="h-11 rounded-xl bg-[#141414] px-3 outline-none focus:ring-2 focus:ring-[#C2410C]" />
        ) : null}
        {notice ? <p className="text-sm text-white">{notice}</p> : null}
        <button disabled={fetchStatus === "fetching"} className="h-11 rounded-xl bg-[#C2410C] font-medium text-[#0A0A0A]">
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
