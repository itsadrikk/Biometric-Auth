import { NextResponse } from "next/server";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import type { AuthenticationResponseJSON } from "@simplewebauthn/types";
import { db, findByIdentifier } from "@/lib/db";
import { normalizeIdentifier } from "@/lib/validation";
import { startSession } from "@/lib/session";
import { lockRemaining } from "@/lib/lockout";
import { ORIGIN, RP_ID } from "@/lib/config";

const FAIL = "Biometric check failed. Try again or use your PIN.";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const cred = body?.cred as AuthenticationResponseJSON | undefined;
  const identifier =
    typeof body?.identifier === "string"
      ? normalizeIdentifier(body.identifier)
      : "";
  const user = identifier ? findByIdentifier(identifier) : undefined;
  if (!user || !cred)
    return NextResponse.json({ error: FAIL }, { status: 400 });

  const left = lockRemaining(user);
  if (left > 0)
    return NextResponse.json(
      { error: "locked", retryAfterMs: left },
      { status: 423 },
    );

  const passkey = user.passkeys.find((p) => p.credentialID === cred.id);
  const expectedChallenge = db.challenges.get(user.id);
  if (!passkey || !expectedChallenge)
    return NextResponse.json({ error: FAIL }, { status: 400 });

  try {
    const result = await verifyAuthenticationResponse({
      response: cred,
      expectedChallenge,
      expectedOrigin: ORIGIN,
      expectedRPID: RP_ID,
      requireUserVerification: true,
      authenticator: {
        credentialID: passkey.credentialID,
        credentialPublicKey: Uint8Array.from(
          Buffer.from(passkey.publicKey, "base64"),
        ),
        counter: passkey.counter,
        transports: passkey.transports as never,
      },
    });
    if (!result.verified)
      return NextResponse.json({ error: FAIL }, { status: 400 });

    passkey.counter = result.authenticationInfo.newCounter;
    db.challenges.delete(user.id);
    user.failedAttempts = 0;
    startSession(user); // same one-device rule as PIN login
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("login-verify failed:", err);
    return NextResponse.json({ error: FAIL }, { status: 400 });
  }
}
