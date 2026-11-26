import { NextResponse } from "next/server";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { db, findByIdentifier } from "@/lib/db";
import { normalizeIdentifier } from "@/lib/validation";
import { lockRemaining } from "@/lib/lockout";
import { RP_ID } from "@/lib/config";

const UNAVAILABLE =
  "Biometric login is not set up for this account. Use your PIN instead.";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const identifier =
    typeof body?.identifier === "string"
      ? normalizeIdentifier(body.identifier)
      : "";
  const user = identifier ? findByIdentifier(identifier) : undefined;

  // Same message whether the account is missing or has no passkey.
  if (!user || user.passkeys.length === 0)
    return NextResponse.json({ error: UNAVAILABLE }, { status: 400 });

  const left = lockRemaining(user);
  if (left > 0)
    return NextResponse.json(
      { error: "locked", retryAfterMs: left },
      { status: 423 },
    );

  const options = await generateAuthenticationOptions({
    rpID: RP_ID,
    userVerification: "required",
    // allowCredentials: user.passkeys.map((p) => ({ id: p.credentialID, transports: p.transports as never })),
  });

  db.challenges.set(user.id, options.challenge);
  return NextResponse.json({ options });
}
