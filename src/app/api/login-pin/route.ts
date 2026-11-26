import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { findByIdentifier } from '@/lib/db';
import { loginSchema, normalizeIdentifier } from '@/lib/validation';
import { startSession } from '@/lib/session';
import { LOCK_MS, MAX_ATTEMPTS, lockRemaining } from '@/lib/lockout';

const GENERIC = 'Incorrect email/phone or PIN';

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: GENERIC }, { status: 400 });

  const user = findByIdentifier(normalizeIdentifier(parsed.data.identifier));
  // Same message for "no such account" and "wrong PIN" so attackers can't probe for accounts.
  if (!user) return NextResponse.json({ error: GENERIC }, { status: 401 });

  const left = lockRemaining(user);
  if (left > 0) return NextResponse.json({ error: 'locked', retryAfterMs: left }, { status: 423 });

  const ok = await bcrypt.compare(parsed.data.pin, user.pinHash);

  if (!ok) {
    user.failedAttempts += 1;
    if (user.failedAttempts >= MAX_ATTEMPTS) {
      user.lockUntil = Date.now() + LOCK_MS;
      user.failedAttempts = 0;
      return NextResponse.json({ error: 'locked', retryAfterMs: LOCK_MS }, { status: 423 });
    }
    return NextResponse.json(
      { error: GENERIC, attemptsLeft: MAX_ATTEMPTS - user.failedAttempts },
      { status: 401 }
    );
  }

  user.failedAttempts = 0;
  user.lockUntil = null;
  startSession(user); // overwrites activeSessionId -> any other device is now signed out
  return NextResponse.json({ ok: true });
}
