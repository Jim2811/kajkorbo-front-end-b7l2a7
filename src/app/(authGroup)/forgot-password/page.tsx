"use client";

import { AuthField } from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import { forgotPassword } from "@/lib/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const { register: registerField, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<ForgotPasswordForm>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async (values: ForgotPasswordForm) => {
    try {
      await forgotPassword(values);
      setSubmitted(true);
      toast.success("If an account exists for that email, a password reset code has been sent.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to send the reset email.");
    }
  };

  return (
    <AuthShell
      description="Enter your email and we will send you a code to reset your password."
      footer={
        <>
          Remember your password?{" "}
          <Link className="font-semibold text-slate-950 hover:text-lime-700" href="/login">
            Sign in
          </Link>
        </>
      }
      title="Forgot your password?"
    >
      {submitted ? (
        <div className="space-y-4">
          <Link
            className="block w-full rounded-xl bg-slate-950 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-slate-800"
            href="/reset-password"
          >
            Enter reset code
          </Link>
        </div>
      ) : (
        <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
          <AuthField
            autoComplete="email"
            error={errors.email?.message}
            label="Email address"
            placeholder="you@example.com"
            type="email"
            {...registerField("email")}
          />
          <Link
            className="block w-full rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700"
            href="/reset-password"
          >
            Enter reset code
          </Link>
          <button
            className="w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
                Sending code...
              </span>
            ) : "Send reset code"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
