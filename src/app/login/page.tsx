import Link from "next/link";
import AuthCard from "@/components/AuthCard";
import LoginForm from "@/components/LoginForm";
import {
  Fingerprint,
  HouseArrowLeft,
  KeyRound,
  Numbers,
  UserKey,
} from "lucide-react";

export default function LoginPage() {
  return (
    <>
      <main className="flex md:flex-row flex-col min-h-screen items-center justify-center gap-16  px-4 py-10">
        <div className="hidden sm:flex flex-col items-start gap-4">
          <h1 className="text-6xl font-extrabold  text-navy w-80">
            Welcome Back!
          </h1>

          <p className="text-xl text-primary w-80 ">
            Sign in to continue your secure jurney
          </p>
          <ul>
            <li className="text-base text-primary font-semibold flex items-center gap-2 p-2">
              <div className=" p-2 flex w-12 h-12  items-center justify-center rounded-full bg-soft-blue  text-primary">
                <Fingerprint />
              </div>
              Use Face Id
            </li>
            <li className="text-base text-primary font-semibold flex items-center gap-2 p-2">
              <div className=" p-2 flex w-12 h-12  items-center justify-center rounded-full bg-soft-blue  text-primary">
                <UserKey />
              </div>
              Use Passkey
            </li>
            <li className="text-base text-primary font-semibold flex items-center gap-2 p-2">
              <div className=" p-2 flex w-12 h-12  items-center justify-center rounded-full bg-soft-blue  text-primary">
                <Numbers />
              </div>
              Or Enter your PIN
            </li>
          </ul>
        </div>
        <AuthCard
          title="Log In"
          icon={<HouseArrowLeft className="h-8 w-8" />}
          subtitle="Enter your email or phone number"
          footer={
            <>
              New here?{" "}
              <Link href="/signup" className="font-medium text-brand underline">
                Create an account
              </Link>
            </>
          }
        >
          <LoginForm />
        </AuthCard>
      </main>
    </>
  );
}
