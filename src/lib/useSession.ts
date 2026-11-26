'use client';
import { useCallback, useEffect, useState } from 'react';

export type SessionUser = { identifier: string; surname: string; dob: string; hasPasskey: boolean };
export type SessionState =
  | { status: 'loading' }
  | { status: 'ok'; user: SessionUser }
  | { status: 'replaced' } // signed in on another device
  | { status: 'none' }; // not signed in

/** Checks /api/me on load, every 5s, and whenever the tab regains focus. */
export function useSession() {
  const [state, setState] = useState<SessionState>({ status: 'loading' });

  const check = useCallback(async () => {
    try {
      const res = await fetch('/api/me', { cache: 'no-store' });
      if (res.ok) {
        const { user } = await res.json();
        setState({ status: 'ok', user });
        return;
      }
      const { reason } = await res.json().catch(() => ({ reason: 'no_session' }));
      setState({ status: reason === 'signed_in_elsewhere' ? 'replaced' : 'none' });
    } catch {
      // network blip: keep the last known state
    }
  }, []);

  useEffect(() => {
    check();
    const id = setInterval(check, 5000);
    window.addEventListener('focus', check);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', check);
    };
  }, [check]);

  return { state, refresh: check };
}
