"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signupSchema, type SignupInput } from "@/lib/validation";
import Field from "./Field";
import PinInput from "./PinInput";
import { Mail, User } from "lucide-react";

export default function SignupForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const today = new Date().toISOString().slice(0, 10);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    mode: "onTouched",
    defaultValues: {
      identifier: "",
      surname: "",
      dob: "",
      pin: "",
      confirmPin: "",
    },
  });

  async function onSubmit(data: SignupInput) {
    setServerError("");
    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      const fields = json.fields as Record<string, string[]> | undefined;
      if (fields) {
        Object.entries(fields).forEach(([name, msgs]) =>
          setError(name as keyof SignupInput, { message: msgs?.[0] }),
        );
      }
      setServerError(json.error ?? "Something went wrong. Please try again.");
      return;
    }
    router.push("/dashboard");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <Field
        label="Email or phone number"
        type="text"
        icon={<Mail className="h-5 w-5 text-muted" />}
        autoComplete="username"
        inputMode="email"
        placeholder="you@example.com or +91**********"
        error={errors.identifier?.message}
        {...register("identifier")}
      />
      <Field
        label="Full Name"
        icon={<User className="h-5 w-5 text-muted" />}
        type="text"
        autoComplete="family-name"
        error={errors.surname?.message}
        {...register("surname")}
      />
      <Field
        label="Date of birth"
        type="date"
        max={today}
        autoComplete="bday"
        error={errors.dob?.message}
        {...register("dob")}
      />

      <div>
        <p className="mb-2 text-sm font-medium text-navy" id="pin-label">
          Create a 6-digit PIN
        </p>
        <Controller
          name="pin"
          control={control}
          render={({ field }) => (
            <PinInput
              label="PIN"
              value={field.value}
              onChange={field.onChange}
              invalid={!!errors.pin}
            />
          )}
        />
        {errors.pin && (
          <p role="alert" className="mt-1 text-sm text-danger">
            {errors.pin.message}
          </p>
        )}
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-navy">Confirm PIN</p>
        <Controller
          name="confirmPin"
          control={control}
          render={({ field }) => (
            <PinInput
              label="Confirm PIN"
              value={field.value}
              onChange={field.onChange}
              invalid={!!errors.confirmPin}
            />
          )}
        />
        {errors.confirmPin && (
          <p role="alert" className="mt-1 text-sm text-danger">
            {errors.confirmPin.message}
          </p>
        )}
      </div>

      {serverError && (
        <p
          role="alert"
          className="rounded-input bg-red-50 p-3 text-sm text-danger"
        >
          {serverError}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-button bg-primary px-4 py-3 font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-primary disabled:opacity-60"
      >
        {isSubmitting ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
