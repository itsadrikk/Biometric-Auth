"use client";
import { useEffect, useState } from "react";
import {
  browserSupportsWebAuthn,
  startRegistration,
} from "@simplewebauthn/browser";

type Props = { hasPasskey: boolean; onDone: () => void };

export default function EnableBiometrics({ hasPasskey, onDone }: Props) {
  const [status, setStatus] = useState<"idle" | "working" | "done">("idle");
  const [error, setError] = useState("");
  const [supported, setSupported] = useState(true);

  useEffect(() => setSupported(browserSupportsWebAuthn()), []);

  if (!supported) {
    return (
      <p className="text-sm text-navy">
        This browser does not support Face ID or fingerprint login.
      </p>
    );
  }

  async function enable() {
    setError("");
    setStatus("working");
    try {
      const optRes = await fetch("/api/passkey/register-options", {
        method: "POST",
      });
      if (!optRes.ok) throw new Error("options");
      const { options } = await optRes.json();

      const cred = await startRegistration(options); // browser shows the biometric prompt
      const verRes = await fetch("/api/passkey/register-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cred),
      });
      if (!verRes.ok) throw new Error("verify");

      setStatus("done");
      onDone();
    } catch (err) {
      setStatus("idle");
      if (err instanceof Error && err.name === "NotAllowedError")
        setError("Setup was cancelled. Try again when ready.");
      else if (err instanceof Error && err.name === "InvalidStateError")
        setError("This device is already registered.");
      else setError("Could not turn on biometric login. Please try again.");
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={enable}
        disabled={status === "working"}
        className="rounded-button bg-primary px-4 py-2 font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-primary disabled:opacity-60"
      >
        {status === "working"
          ? "Waiting for your device…"
          : hasPasskey
            ? "Add another device"
            : "Turn on Face ID or fingerprint"}
      </button>
      {status === "done" && (
        <p className="mt-2 text-sm text-primary">Biometric login is on.</p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
