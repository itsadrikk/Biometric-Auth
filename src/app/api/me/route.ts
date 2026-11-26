import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET() {
  const s = getSession();
  if ('error' in s) return NextResponse.json({ reason: s.error }, { status: 401 });

  const { identifier, surname, dob, passkeys } = s.user;
  return NextResponse.json({ user: { identifier, surname, dob, hasPasskey: passkeys.length > 0 } });
}
