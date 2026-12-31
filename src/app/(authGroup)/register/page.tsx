"use client";

import { AuthField } from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { ApiClientError } from "@/lib/api-client";
import { register, type SignupAccountType } from "@/lib/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required"),
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    accountType: z.enum(["ORG_OWNER", "USER"]),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [progressMessage, setProgressMessage] = useState("");
  const {
    register: registerField,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { accountType: "ORG_OWNER" },
  });

  const onSubmit = async ({
    confirmPassword: _confirmPassword,
    accountType,
    ...values
  }: RegisterForm) => {
    setProgressMessage("");
    try {
      await register({ ...values, accountType }, setProgressMessage);
      toast.success("Account created. Verify your email to continue.");
      const params = new URLSearchParams({
        email: values.email,
        accountType,
      });
      router.push(`/verify-email?${params.toString()}`);
    } catch (error) {
      if (
        error instanceof ApiClientError &&
        error.status === 503 &&
        error.message.toLowerCase().includes("account was created")
      ) {
        const params = new URLSearchParams({
          email: values.email,
          accountType,
          delivery: "pending",
        });
        router.push(`/verify-email?${params.toString()}`);
        return;
      }
      toast.error(error instanceof Error ? error.message : "Unable to create your account.");
    }
  };

  return (
    <AuthShell
      description="Choose how you want to use Kajkorbo and create your account."
      footer={
        <>
          Already have an account?{" "}
          <Link className="font-semibold text-slate-950 hover:text-lime-700" href="/login">
            Sign in
          </Link>
        </>
      }
      title="Create your account"
    >
      <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-slate-800">Choose your account type</legend>
          {([
            [
              "ORG_OWNER",
              "Organization owner",
              "Continue to create an organization. Your account becomes its owner after setup.",
            ],
            [
              "USER",
              "User / team member",
              "Continue as a regular user. An organization owner can invite you to a team.",
            ],
          ] as const satisfies readonly [SignupAccountType, string, string][]).map(
            ([value, title, description]) => (
              <label
                className="flex cursor-pointer gap-3 rounded-2xl border border-slate-200 p-4 transition has-[:checked]:border-lime-500 has-[:checked]:bg-lime-50"
                key={value}
              >
                <input
                  className="mt-1 accent-lime-600"
                  type="radio"
                  value={value}
                  {...registerField("accountType")}
                />
                <span>
                  <span className="block text-sm font-semibold text-slate-950">{title}</span>
                  <span className="mt-1 block text-xs leading-5 text-slate-600">{description}</span>
                </span>
              </label>
            ),
          )}
        </fieldset>
        <AuthField
          autoComplete="name"
          error={errors.name?.message}
          label="Full name"
          placeholder="Your name"
          {...registerField("name")}
        />
        <AuthField
          autoComplete="email"
          error={errors.email?.message}
          label="Email address"
          placeholder="you@example.com"
          type="email"
          {...registerField("email")}
        />
        <AuthField
          autoComplete="new-password"
          error={errors.password?.message}
          label="Password"
          placeholder="At least 6 characters"
          type="password"
          {...registerField("password")}
        />
        <AuthField
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          label="Confirm password"
          placeholder="Repeat your password"
          type="password"
          {...registerField("confirmPassword")}
        />
        <button
          className="w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? (
            <span className="inline-flex items-center gap-2">
              <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
              Connecting and creating account...
            </span>
          ) : "Create account"}
        </button>
        {progressMessage ? (
          <div className="flex items-center justify-center gap-2 text-center text-xs leading-5 text-slate-500" role="status">
            {isSubmitting ? <LoaderCircle aria-hidden="true" className="shrink-0 animate-spin" size={14} /> : null}
            <span>{progressMessage}</span>
          </div>
        ) : null}
      </form>
      <div className="mt-5 border-t border-slate-200 pt-5">
        <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
          Or continue with
        </p>
        <GoogleAuthButton
          accountType={watch("accountType")}
          onError={(message) => {
            if (message) toast.error(message);
          }}
        />
      </div>
    </AuthShell>
  );
}
