import Link from "next/link";
import AuthCard from "@/components/AuthCard";
import SignupForm from "@/components/SignupForm";
import {
  Fingerprint,
  HouseArrowLeft,
  KeyRound,
  Numbers,
  UserKey,
  UserPlus,
} from "lucide-react";

export default function SignupPage() {
  return (
    <main className="flex min-h-screen items-center justify-center gap-10 px-4 py-10">
      <div className=" hidden sm:flex flex-col items-start gap-4 ">
        <h1 className="text-6xl font-extrabold tracking-tight text-navy w-80">
          Create Your Account
        </h1>
        <p className="text-xl text-muted w-80 ">
          Secure access with PIN, Face ID, and Passkey.
        </p>
        <ul>
          <li className="text-base text-primary font-semibold flex items-center gap-2 p-2">
            <div className=" p-2 flex w-12 h-12  items-center justify-center rounded-full bg-soft-blue  text-primary">
              <Fingerprint />
            </div>
            Biometric Authentication
          </li>
          <li className="text-base text-primary font-semibold flex items-center gap-2 p-2">
            <div className=" p-2 flex w-12 h-12  items-center justify-center rounded-full bg-soft-blue  text-primary">
              <Numbers />
            </div>
            6-digit PIN
          </li>
          <li className="text-base text-primary font-semibold flex items-center gap-2 p-2">
            <div className=" p-2 flex w-12 h-12  items-center justify-center rounded-full bg-soft-blue  text-primary">
              <UserKey />
            </div>
            Passkey Support
          </li>
        </ul>
      </div>
      <AuthCard
        icon={<UserPlus className="h-8 w-8" />}
        title="Create Account"
        subtitle="Fill in the details to get started"
        footer={
          <>
            Already registered?{" "}
            <Link href="/login" className="font-medium text-primary underline">
              Log in
            </Link>
          </>
        }
      >
        <SignupForm />
      </AuthCard>
    </main>
  );
}
