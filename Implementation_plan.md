# Sign-up and Login System: Implementation Plan

Frontend developer assignment. Live link: [add your Render URL here]. Source code: [add your GitHub link here].

## 1. Overview

This is a web app where a user registers with an email or phone number, date of birth and surname, then logs in with a 6-digit PIN or with Face ID / fingerprint. Only one device can be signed in at a time, and five wrong PIN attempts block login for one hour.

It is built with Next.js (App Router), TypeScript and Tailwind CSS. Because the role is frontend, the backend is a thin set of mock API routes inside the same Next.js project, and most of the effort went into the screens, form handling and user experience.

## 2. Assumptions

- It is a web app. Biometrics use WebAuthn passkeys, which cover Face ID, Touch ID, fingerprint sensors and Windows Hello.
- The 6-digit code is a PIN the user chooses at sign-up. It is not a one-time code sent by SMS or email.
- "One active device" means one active session. A new login signs out the previous one.
- There is no database. Users are kept in an in-memory store, which resets when the server restarts.
- The email or phone number is not verified with an OTP in this version. It is listed under next steps.

## 3. Tech stack

- Next.js 14 (App Router), React 18, TypeScript
- Tailwind CSS for styling
- React Hook Form with Zod for form validation
- @simplewebauthn/browser and @simplewebauthn/server (v10) for Face ID / fingerprint
- bcryptjs to hash the PIN
- An httpOnly cookie for the session

## 4. User flow

**Sign-up**

1. The user opens /signup and enters email or phone, surname and date of birth.
2. They create a 6-digit PIN and confirm it. Errors show under each field as they leave it.
3. The account is created, a session starts, and they land on the dashboard.

**Turn on biometrics (optional)**

1. On the dashboard the user clicks "Turn on Face ID or fingerprint".
2. The browser shows the device prompt. On success the passkey is saved to the account.

**Log in with PIN**

1. The user enters email or phone and the 6-digit PIN.
2. A wrong PIN shows how many attempts are left before the block.
3. A correct PIN starts a session and opens the dashboard.

**Log in with biometrics**

1. The user enters email or phone and clicks "Use Face ID or fingerprint".
2. The device prompt appears. If it passes, a session starts.

**Five wrong attempts**

1. On the fifth wrong PIN the form is replaced by a message and a one-hour countdown.
2. Biometric login is blocked as well while the account is locked.
3. When the countdown ends the form comes back.

**Login from a second device**

1. The user logs in on device B while device A is still open.
2. Device A checks its session every few seconds and when the tab regains focus.
3. It finds the session is no longer the active one and shows "You were signed out".

## 5. Architecture

```
src/
  app/
    page.tsx                 redirects to /login or /dashboard
    signup/page.tsx
    login/page.tsx
    dashboard/page.tsx       protected page, session check, biometrics setup
    api/
      signup/route.ts
      login-pin/route.ts
      me/route.ts            returns the current user or 401
      logout/route.ts
      passkey/
        register-options/route.ts
        register-verify/route.ts
        login-options/route.ts
        login-verify/route.ts
  components/
    SignupForm.tsx
    LoginForm.tsx
    PinInput.tsx
    LockoutTimer.tsx
    EnableBiometrics.tsx
    SignedOutNotice.tsx
    Field.tsx, AuthCard.tsx
  lib/
    db.ts                    in-memory store
    session.ts               cookie and one-device logic
    lockout.ts               attempt limit and lock time
    validation.ts            Zod schemas
    useSession.ts            client hook that checks /api/me
    config.ts                WebAuthn domain settings
  middleware.ts              sends users without a cookie to /login
```

The browser talks only to the API routes. The routes read and write the in-memory store through `lib/db.ts`, so swapping in a real database later touches one layer.

## 6. How each requirement is met

| Requirement                             | Approach                                                                                 | Main files                                  |
| --------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------- |
| Sign-up with email/phone, DOB, surname  | Form with Zod validation on the client, the same rules checked again on the server       | SignupForm.tsx, validation.ts, api/signup   |
| Login with a 6-digit code               | PIN input with six boxes, PIN hashed with bcrypt and compared on the server              | PinInput.tsx, LoginForm.tsx, api/login-pin  |
| Login with Face ID or biometrics        | WebAuthn passkeys. The device checks the biometric, the server only verifies a signature | EnableBiometrics.tsx, api/passkey/\*        |
| One active device                       | Each login creates a new session ID and overwrites the one stored on the user            | session.ts, useSession.ts                   |
| Block for 1 hour after 5 wrong attempts | Failed counter and lock time stored on the user, countdown shown in the UI               | lockout.ts, api/login-pin, LockoutTimer.tsx |

## 7. Key code

### 7.1 Validation

The PIN must be exactly six digits, and the confirm field must match. The same schema runs in the browser for instant feedback and on the server for safety.

```ts
export const pin = z.string().regex(/^\d{6}$/, "PIN must be exactly 6 digits");

export const signupSchema = signupBase
  .extend({ confirmPin: z.string() })
  .refine((d) => d.pin === d.confirmPin, {
    path: ["confirmPin"],
    message: "PINs do not match",
  });
```

### 7.2 PIN input

Six single-digit boxes. Typing moves focus forward, Backspace moves back, and pasting a full code fills all boxes. Only digits are accepted.

```ts
function handleChange(i: number, raw: string) {
  const d = raw.replace(/\D/g, "").slice(-1);
  if (!d) return;
  const next = (value.slice(0, i) + d + value.slice(i + 1)).slice(0, 6);
  onChange(next);
  focus(next.length);
}
```

### 7.3 PIN login and lockout (server)

A locked account is rejected before the PIN is even checked. Each wrong PIN increases the counter, and the fifth one sets the lock time. The server sends back how much time is left, so a wrong clock on the user's device cannot break the countdown.

```ts
const left = lockRemaining(user);
if (left > 0)
  return NextResponse.json(
    { error: "locked", retryAfterMs: left },
    { status: 423 },
  );

const ok = await bcrypt.compare(parsed.data.pin, user.pinHash);
if (!ok) {
  user.failedAttempts += 1;
  if (user.failedAttempts >= MAX_ATTEMPTS) {
    user.lockUntil = Date.now() + LOCK_MS;
    user.failedAttempts = 0;
    return NextResponse.json(
      { error: "locked", retryAfterMs: LOCK_MS },
      { status: 423 },
    );
  }
  return NextResponse.json(
    { error: GENERIC, attemptsLeft: MAX_ATTEMPTS - user.failedAttempts },
    { status: 401 },
  );
}

user.failedAttempts = 0;
startSession(user);
```

The wrong-PIN message is the same for an unknown account and a wrong PIN, so nobody can use the form to find out which accounts exist.

### 7.4 One active device

Every login makes a new session ID and stores it on the user. A cookie from an older login no longer matches, so that device is treated as signed out.

```ts
export function startSession(user: User) {
  const sessionId = randomUUID();
  user.activeSessionId = sessionId;
  cookies().set("sid", `${user.id}.${sessionId}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
}

// in getSession()
if (user.activeSessionId !== sessionId) return { error: "signed_in_elsewhere" };
```

On the client, the dashboard calls /api/me every five seconds and when the tab gets focus. A `signed_in_elsewhere` answer shows the "You were signed out" message.

### 7.5 Lockout countdown (UI)

When the server answers with status 423, the login form swaps the PIN input for a countdown. The timer works out the end time once and recalculates every second.

```ts
setLockEnd(Date.now() + retryAfterMs);
```

### 7.6 Face ID and fingerprint with WebAuthn

Registration happens while the user is signed in with their PIN. The device creates a key pair. The private key stays on the device and the public key is stored on the account.

```ts
const options = await generateRegistrationOptions({
  rpName: RP_NAME,
  rpID: RP_ID,
  userID: new TextEncoder().encode(user.id),
  userName: user.identifier,
  attestationType: "none",
  authenticatorSelection: {
    authenticatorAttachment: "platform",
    userVerification: "required",
    residentKey: "required",
  },
});
```

In the browser the prompt is one call: `const cred = await startRegistration(options);`. At login the server sends a random challenge, the device signs it after the biometric check, and the server verifies the signature with the stored public key. The face or fingerprint data never leaves the device.

## 8. Security notes

- The PIN is hashed with bcrypt and never stored or logged in plain text.
- A six-digit PIN has only one million combinations, so the five-attempt lock is what protects it.
- The session cookie is httpOnly, so page scripts cannot read it.
- Login errors are generic, and the biometric endpoint gives the same answer for a missing account and an account without a passkey.
- Biometric login is also refused while an account is locked.
- Passkeys are tied to the site domain, so a passkey cannot be used on a look-alike site.

## 9. Deployment

The app is deployed on Render as a single Node web service. A long-running server is used because the in-memory store would not survive on serverless platforms, where each request can run on a different instance.

- Build command: `npm install && npm run build`
- Start command: `npm start`
- Environment variables: `NODE_VERSION=20`, `RP_ID` set to the domain only, and `ORIGIN` set to the full https URL

On the free tier the service sleeps after a period without visitors, so the first load can take about a minute.

## 10. Limitations and next steps

- The in-memory store is a demo choice. Accounts disappear when the server restarts. A real database such as Postgres or MongoDB would fix this.
- Email and phone are not verified yet. The next step is an OTP sent by email or SMS.
- Rate limiting is per account only. Production would also limit by IP address.
- The one-device rule is per session. Binding to a physical device would need a native app.
- The session check runs by polling every five seconds. WebSockets or server-sent events would sign the old device out instantly.
- Tested on desktop browsers. Mobile browser testing is still to be done.

## 11. Run and test locally

Requires Node 20 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000 and use `localhost`, not `127.0.0.1`, because passkeys are tied to the domain.

1. Sign up at /signup and set a PIN.
2. On the dashboard turn on Face ID or fingerprint, then log out and use the biometric button on /login.
3. Log in in a normal window, then log in again with the same account in a private window. The first window shows the signed-out message.
4. Enter a wrong PIN five times to see the one-hour lockout. For a quick test set `LOCK_MS` in `src/lib/lockout.ts` to `30 * 1000`.
