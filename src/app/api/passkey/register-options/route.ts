import { NextResponse } from "next/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { RP_ID, RP_NAME } from "@/lib/config";

// Must already be signed in (with the PIN) to attach a passkey to the account.
export async function POST() {
  const s = getSession();
  if ("error" in s)
    return NextResponse.json({ reason: s.error }, { status: 401 });
  const user = s.user;

  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID: RP_ID,
    userID: new TextEncoder().encode(user.id),
    userName: user.identifier,
    attestationType: "none",
    excludeCredentials: user.passkeys.map((p) => ({ id: p.credentialID })),
    authenticatorSelection: {
      authenticatorAttachment: "platform", // Face ID / Touch ID / fingerprint / Windows Hello
      userVerification: "required", // forces the biometric (or device PIN) check
      residentKey: "preferred",
    },
  });

  db.challenges.set(user.id, options.challenge);
  return NextResponse.json({ options });
}
