import { MfaForm } from "./mfa-form";
import { loadMfa } from "./actions";

export const dynamic = "force-dynamic";

export default async function MfaPage() {
  const state = await loadMfa();
  return (
    <main className="desk mx-auto flex min-h-screen max-w-md flex-col justify-center bg-[#FAFAF8] px-4 text-[#161616]">
      <h1 className="font-serif text-4xl">Authenticator</h1>
      <MfaForm mode={state.mode} qr={state.qr} secret={state.secret} />
    </main>
  );
}
