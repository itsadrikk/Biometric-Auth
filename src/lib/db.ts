export type Passkey = {
  credentialID: string; // base64url
  publicKey: string; // base64
  counter: number;
  transports?: string[];
};

export type User = {
  id: string;
  identifier: string; // normalized email or phone
  identifierType: "email" | "phone";
  surname: string;
  dob: string;
  pinHash: string;
  failedAttempts: number;
  lockUntil: number | null; // epoch ms
  activeSessionId: string | null; // the ONE device/session allowed to be signed in
  passkeys: Passkey[];
};

type Store = { users: Map<string, User>; challenges: Map<string, string> };
const g = globalThis as unknown as { __authDb?: Store };

export const db: Store = (g.__authDb ??= {
  users: new Map(),
  challenges: new Map(),
});

export function findByIdentifier(normalized: string): User | undefined {
  for (const u of db.users.values()) if (u.identifier === normalized) return u;
  return undefined;
}
