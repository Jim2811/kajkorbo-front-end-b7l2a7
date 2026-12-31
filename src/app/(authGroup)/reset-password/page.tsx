"use client";

import { AuthField } from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import { resetPassword } from "@/lib/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const resetPasswordSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address"),
    otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit reset code"),
    newPassword: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;

export default function ResetPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const { register: registerField, handleSubmit, setValue, formState: { errors, isSubmitting } } =
    useForm<ResetPasswordForm>({ resolver: zodResolver(resetPasswordSchema) });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const email = params.get("email");
    const otp = params.get("otp");
    if (email) setValue("email", email);
    if (otp) setValue("otp", otp);
  }, [setValue]);

  const onSubmit = async ({ confirmPassword: _confirmPassword, ...values }: ResetPasswordForm) => {
    try {
      await resetPassword(values);
      setSubmitted(true);
      toast.success("Your password has been reset successfully.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to reset your password.");
    }
  };

  return (
    <AuthShell
      description="Choose a new password for your Kajkorbo account."
      footer={
        <>
          Already have access?{" "}
          <Link className="font-semibold text-slate-950 hover:text-lime-700" href="/login">
            Sign in
          </Link>
        </>
      }
      title="Set a new password"
    >
      {submitted ? (
        <div className="space-y-4">
          <Link
            className="block w-full rounded-xl bg-slate-950 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-slate-800"
            href="/login"
          >
            Continue to sign in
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
          <AuthField
            autoComplete="one-time-code"
            error={errors.otp?.message}
            inputMode="numeric"
            label="Reset code"
            maxLength={6}
            placeholder="123456"
            {...registerField("otp")}
          />
          <AuthField
            autoComplete="new-password"
            error={errors.newPassword?.message}
            label="New password"
            placeholder="At least 6 characters"
            type="password"
            {...registerField("newPassword")}
          />
          <AuthField
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            label="Confirm new password"
            placeholder="Repeat your new password"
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
                Resetting password...
              </span>
            ) : "Reset password"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
