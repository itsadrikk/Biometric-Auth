import { NextResponse } from "next/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/types";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { ORIGIN, RP_ID } from "@/lib/config";

export async function POST(req: Request) {
  const s = getSession();
  if ("error" in s)
    return NextResponse.json({ reason: s.error }, { status: 401 });
  const user = s.user;

  const cred = (await req
    .json()
    .catch(() => null)) as RegistrationResponseJSON | null;
  const expectedChallenge = db.challenges.get(user.id);
  if (!cred || !expectedChallenge)
    return NextResponse.json({ error: "Start again" }, { status: 400 });

  try {
    const result = await verifyRegistrationResponse({
      response: cred,
      expectedChallenge,
      expectedOrigin: ORIGIN,
      expectedRPID: RP_ID,
      requireUserVerification: true,
    });
    if (!result.verified || !result.registrationInfo) {
      return NextResponse.json(
        { error: "Could not verify this device" },
        { status: 400 },
      );
    }

    const { credentialID, credentialPublicKey, counter } =
      result.registrationInfo;
    user.passkeys.push({
      credentialID:
        typeof credentialID === "string"
          ? credentialID
          : Buffer.from(credentialID).toString("base64url"),
      publicKey: Buffer.from(credentialPublicKey).toString("base64"),
      counter,
      transports: cred.response.transports,
    });
    db.challenges.delete(user.id);
    return NextResponse.json({ verified: true });
  } catch {
    return NextResponse.json(
      { error: "Could not verify this device" },
      { status: 400 },
    );
  }
}
