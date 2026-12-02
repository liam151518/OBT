"use server";

import { loadDeskMfaState, verifyDeskMfaCode } from "@/lib/desk-mfa";

export async function loadMfa() {
  return await loadDeskMfaState();
}

export async function verifyMfa(code: string) {
  return await verifyDeskMfaCode(code);
}
