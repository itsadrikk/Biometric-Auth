import type { User } from './db';

export const MAX_ATTEMPTS = 5;
export const LOCK_MS = 60 * 60 * 1000; // 1 hour

/** Milliseconds of lock left (0 = not locked). Clears an expired lock. */
export function lockRemaining(user: User): number {
  if (!user.lockUntil) return 0;
  const left = user.lockUntil - Date.now();
  if (left <= 0) {
    user.lockUntil = null;
    user.failedAttempts = 0;
    return 0;
  }
  return left;
}
