import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { db, type User } from "./db";

export const COOKIE = "sid";

/**
 * ONE-DEVICE RULE: every login creates a fresh sessionId and overwrites user.activeSessionId.
 * Any other browser still holding the old id fails the check in getSession().
 */
export function startSession(user: User) {
  const sessionId = randomUUID();
  user.activeSessionId = sessionId;
  cookies().set(COOKIE, `${user.id}.${sessionId}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function endSession() {
  const s = getSession();
  if ("user" in s) s.user.activeSessionId = null;
  cookies().delete(COOKIE);
}

export type SessionResult =
  | { user: User }
  | { error: "no_session" | "signed_in_elsewhere" };

export function getSession(): SessionResult {
  const raw = cookies().get(COOKIE)?.value;
  if (!raw) return { error: "no_session" };
  const [userId, sessionId] = raw.split(".");
  const user = db.users.get(userId);
  if (!user) return { error: "no_session" };
  if (user.activeSessionId !== sessionId)
    return { error: "signed_in_elsewhere" };
  return { user };
}
