import { MfaForm } from "./mfa-form";
import { loadMfa } from "./actions";

export const dynamic = "force-dynamic";

export default async function MfaPage() {
  const state = await loadMfa();
  return (
    <main className="desk mx-auto flex min-h-screen max-w-md flex-col justify-center bg-white px-4 text-ink">
      <img src="/obt-wordmark-black.svg" alt="One Body Temple" className="mb-8 h-8 w-auto" />
      <h1 className="font-serif text-5xl tracking-tight">Authenticator</h1>
      <MfaForm mode={state.mode} qr={state.qr} secret={state.secret} />
    </main>
  );
}
