import Link from "next/link";

export default function SignedOutNotice() {
  return (
    <div
      role="alertdialog"
      aria-labelledby="signed-out-title"
      className="rounded-card bg-surface p-6 shadow-xl"
    >
      <h2 id="signed-out-title" className="text-lg font-semibold">
        You were signed out
      </h2>
      <p className="mt-2 text-muted">
        Your account was used to log in on another device. Only one device can
        be signed in at a time.
      </p>
      <Link
        href="/login"
        className="mt-4 inline-block rounded-button bg-primary px-4 py-2 font-medium text-white transition-colors hover:bg-primary-hover"
      >
        Log in again
      </Link>
    </div>
  );
}
