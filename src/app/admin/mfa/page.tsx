import Link from "next/link";
import { MfaForm } from "./mfa-form";
import { loadMfa } from "./actions";

export const dynamic = "force-dynamic";

export default async function MfaPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect_url?: string }>;
}) {
  const state = await loadMfa();
  const raw = (await searchParams).redirect_url;
  // Only same-origin paths, so the gate cannot be used as an open redirect.
  const next = raw && raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/admin/mfa")
    ? raw
    : "/admin";
  return (
    <main className="desk flex min-h-screen flex-col bg-[#FAFAF8] text-[#161616]">
      <header className="flex h-[56px] items-center justify-between border-b border-[#262626] bg-[#0F0F0F] px-5 text-white">
        <img src="/obt-wordmark-white.svg" alt="One Body Temple" className="h-6 w-auto" />
        <Link href="/" className="text-[12.5px] text-white/70 hover:text-white">
          Return to storefront
        </Link>
      </header>

      <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center px-4 py-12">
        <div className="overflow-hidden rounded-[10px] bg-white ring-1 ring-[#E4E4E0]">
          <div className="border-b border-[#E4E4E0] px-6 py-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E6E6E]">
              Staff security · Session gate
            </p>
            <h1 className="mt-1 font-serif text-[28px] leading-tight tracking-tight text-[#161616]">
              Authenticator check
            </h1>
            {state.email ? (
              <p className="mt-1 text-[12.5px] text-[#5C5C5C]">{state.email}</p>
            ) : null}
          </div>

          <div className="px-6 py-5">
            <MfaForm
              mode={state.mode}
              qr={state.qr}
              secret={state.secret}
              lockedUntil={state.lockedUntil}
              next={next}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
