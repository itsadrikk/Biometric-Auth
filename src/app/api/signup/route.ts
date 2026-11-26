import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { db, findByIdentifier } from '@/lib/db';
import { signupBase, normalizeIdentifier } from '@/lib/validation';
import { startSession } from '@/lib/session';

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = signupBase.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please fix the highlighted fields', fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { identifier, surname, dob, pin } = parsed.data;
  const normalized = normalizeIdentifier(identifier);

  if (findByIdentifier(normalized)) {
    return NextResponse.json({ error: 'An account with this email or phone already exists' }, { status: 409 });
  }

  const user = {
    id: randomUUID(),
    identifier: normalized,
    identifierType: normalized.includes('@') ? ('email' as const) : ('phone' as const),
    surname: surname.trim(),
    dob,
    pinHash: await bcrypt.hash(pin, 10), // never store the PIN itself
    failedAttempts: 0,
    lockUntil: null,
    activeSessionId: null,
    passkeys: [],
  };
  db.users.set(user.id, user);

  startSession(user);
  return NextResponse.json({ ok: true }, { status: 201 });
}
