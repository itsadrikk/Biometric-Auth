# Sign-up and login assignment (Next.js)

Sign-up with email/phone + DOB + surname, login with a 6-digit PIN or Face ID / fingerprint (WebAuthn passkeys),
one active device at a time, and a 1-hour block after 5 wrong PIN attempts.

## Run
Requires Node 20+.

    npm install
    npm run dev
    # open http://localhost:3000  (use localhost, not 127.0.0.1: passkeys are tied to the domain)

## Try each requirement
1. **Sign-up:** go to /signup, fill the form, set a PIN.
2. **Biometrics:** on the dashboard click "Turn on Face ID or fingerprint", then log out and use "Use Face ID or fingerprint" on /login.
   (Needs a device with Face ID, Touch ID, fingerprint or Windows Hello. Chrome DevTools > More tools > WebAuthn can simulate one.)
3. **One device:** log in in a normal window, then log in again with the same account in a private window.
   The first window shows "You were signed out" within 5 seconds (or when you focus it).
4. **Lockout:** enter a wrong PIN 5 times. The login form is replaced by a 1-hour countdown.
   To test quickly, change `LOCK_MS` in `src/lib/lockout.ts` to `30 * 1000`.

## Mock backend
`src/lib/db.ts` is an in-memory store. Data resets when the server restarts. In production this would be a real
database (Postgres/MongoDB) with SMS/email OTP verification and per-IP rate limiting.
