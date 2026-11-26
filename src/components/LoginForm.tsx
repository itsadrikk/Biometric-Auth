"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  browserSupportsWebAuthn,
  startAuthentication,
} from "@simplewebauthn/browser";
import { loginSchema } from "@/lib/validation";
import Field from "./Field";
import PinInput from "./PinInput";
import LockoutTimer from "./LockoutTimer";
import { Mail, ScanFace } from "lucide-react";

const postJson = (url: string, body: unknown) =>
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export default function LoginForm() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [lockEnd, setLockEnd] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [canUseBiometrics, setCanUseBiometrics] = useState(false);

  useEffect(() => setCanUseBiometrics(browserSupportsWebAuthn()), []);

  const clearLock = useCallback(() => {
    setLockEnd(null);
    setAttemptsLeft(null);
  }, []);

  const locked = lockEnd !== null;

  function showLock(retryAfterMs: number) {
    // Server sends "time left", so a wrong device clock can't break the countdown.
    setLockEnd(Date.now() + retryAfterMs);
    setPin("");
    setError("");
    setAttemptsLeft(null);
  }

  async function loginWithPin(e: FormEvent) {
    e.preventDefault();
    setError("");
    const check = loginSchema.safeParse({ identifier, pin });
    if (!check.success) {
      const issue = check.error.issues[0];
      setError(
        issue.path[0] === "pin" ? "Enter your 6-digit PIN" : issue.message,
      );
      return;
    }

    setBusy(true);
    try {
      const res = await postJson("/api/login-pin", { identifier, pin });
      const json = await res.json().catch(() => ({}));
      if (res.ok) return router.push("/dashboard");
      if (res.status === 423) return showLock(json.retryAfterMs);

      setPin("");
      setError(json.error ?? "Login failed. Please try again.");
      setAttemptsLeft(
        typeof json.attemptsLeft === "number" ? json.attemptsLeft : null,
      );
    } catch {
      setError(
        "Could not reach the server. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function loginWithBiometrics() {
    setError("");
    if (!identifier.trim()) {
      setError("Enter your email or phone number first");
      return;
    }
    setBusy(true);
    try {
      const optRes = await postJson("/api/passkey/login-options", {
        identifier,
      });
      const optJson = await optRes.json().catch(() => ({}));
      if (optRes.status === 423) return showLock(optJson.retryAfterMs);
      if (!optRes.ok)
        return setError(optJson.error ?? "Biometric login is not available.");

      const cred = await startAuthentication(optJson.options); // browser shows Face ID / fingerprint prompt
      const verRes = await postJson("/api/passkey/login-verify", {
        identifier,
        cred,
      });
      const verJson = await verRes.json().catch(() => ({}));
      if (verRes.status === 423) return showLock(verJson.retryAfterMs);
      if (!verRes.ok)
        return setError(verJson.error ?? "Biometric check failed.");

      router.push("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error && err.name === "NotAllowedError"
          ? "Biometric check was cancelled. Try again or use your PIN."
          : "Biometric login failed. Use your PIN instead.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={loginWithPin} noValidate className="space-y-5">
      <Field
        label="Email or phone number"
        id="identifier"
        icon={<Mail className="h-5 w-5 text-muted" />}
        placeholder="Email or phone number"
        type="text"
        autoComplete="username webauthn"
        value={identifier}
        onChange={(e) => setIdentifier(e.target.value)}
        disabled={busy}
      />

      {locked ? (
        <LockoutTimer endsAt={lockEnd} onExpire={clearLock} />
      ) : (
        <>
          <div>
            <p className="mb-2 text-sm font-medium text-navy">6-digit PIN</p>
            <PinInput
              label="PIN"
              value={pin}
              onChange={setPin}
              disabled={busy}
              invalid={!!error}
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md bg-red-50 p-3 text-sm text-danger"
            >
              {error}
              {attemptsLeft !== null && (
                <span className="font-medium">
                  {" "}
                  {attemptsLeft} {attemptsLeft === 1 ? "attempt" : "attempts"}{" "}
                  left before a 1-hour block.
                </span>
              )}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-button bg-primary px-4 py-3 font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-primary disabled:opacity-60"
          >
            {busy ? "Checking…" : "Log in with PIN"}
          </button>

          {canUseBiometrics && (
            <>
              <div className="flex items-center gap-3 text-xs text-muted">
                <span className="h-px flex-1 bg-border" /> or{" "}
                <span className="h-px flex-1 bg-border" />
              </div>
              <button
                type="button"
                onClick={loginWithBiometrics}
                disabled={busy}
                className="w-full rounded-button border border-border bg-surface px-4 py-3 font-medium text-primary transition-colors hover:bg-page focus-visible:outline-primary disabled:opacity-60 flex items-center justify-center gap-2 sm:gap-4"
              >
                <ScanFace /> Use Face ID or fingerprint
              </button>
            </>
          )}
        </>
      )}
    </form>
  );
}
