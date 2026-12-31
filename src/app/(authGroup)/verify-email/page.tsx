"use client";

import { AuthField } from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import {
  getPostLoginRoute,
  resendVerificationCode,
  verifyEmail,
} from "@/lib/auth";
import { useAuthStore } from "@/stores/auth-store";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const verificationSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit verification code"),
});

type VerificationForm = z.infer<typeof verificationSchema>;

export default function VerifyEmailPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);
  const [isResending, setIsResending] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const { register: registerField, handleSubmit, getValues, formState: { errors, isSubmitting } } =
    useForm<VerificationForm>({
      resolver: zodResolver(verificationSchema),
      defaultValues: { email: searchParams.get("email") ?? "", otp: "" },
    });

  useEffect(() => {
    if (searchParams.get("delivery") === "pending") {
      toast.info("Registration could not confirm email delivery. Request a new code below.");
    }
  }, [searchParams]);

  const onResend = async () => {
    const parsedEmail = z.string().trim().email().safeParse(getValues("email"));
    if (!parsedEmail.success) {
      toast.error("Enter a valid email address before requesting a new code.");
      return;
    }

    setIsResending(true);
    try {
      const response = await resendVerificationCode(parsedEmail.data);
      toast.success(response.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to send a new verification code.");
    } finally {
      setIsResending(false);
    }
  };

  const onSubmit = async (values: VerificationForm) => {
    try {
      const response = await verifyEmail(values);
      setUser(response.data.user);
      queryClient.setQueryData(["auth", "me"], {
        success: true,
        statusCode: 200,
        message: response.message,
        data: { profile: response.data.user },
      });
      setIsRedirecting(true);
      toast.success("Email verified. Opening your workspace...");
      const accountType = searchParams.get("accountType");
      const requestedAccountType =
        accountType === "ORG_OWNER" || accountType === "USER"
          ? accountType
          : undefined;
      router.replace(
        await getPostLoginRoute(response.data.user, requestedAccountType),
      );
      router.refresh();
    } catch (error) {
      setIsRedirecting(false);
      toast.error(error instanceof Error ? error.message : "Unable to verify your email.");
    }
  };

  return (
    <AuthShell
      description="Enter the 6-digit code sent to your email address."
      footer={
        <>
          Need to start over?{" "}
          <Link className="font-semibold text-slate-950 hover:text-lime-700" href="/register">
            Register again
          </Link>
        </>
      }
      title="Verify your email"
    >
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
          label="Verification code"
          maxLength={6}
          placeholder="123456"
          {...registerField("otp")}
        />
        <button
          className="w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting || isRedirecting}
          type="submit"
        >
          {isSubmitting || isRedirecting ? (
            <span className="inline-flex items-center gap-2">
              <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
              {isRedirecting ? "Opening your workspace..." : "Verifying..."}
            </span>
          ) : "Verify email"}
        </button>
        <button
          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isResending || isSubmitting || isRedirecting}
          onClick={onResend}
          type="button"
        >
          {isResending ? (
            <span className="inline-flex items-center gap-2">
              <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
              Sending a new code...
            </span>
          ) : "Resend verification code"}
        </button>
      </form>
      {isRedirecting ? (
        <div
          aria-live="polite"
          className="mt-5 flex items-center justify-center gap-3 rounded-xl bg-lime-50 px-4 py-3 text-sm font-medium text-lime-900"
          role="status"
        >
          <LoaderCircle aria-hidden="true" className="animate-spin" size={18} />
          Your email is verified. Preparing your workspace...
        </div>
      ) : null}
    </AuthShell>
  );
}
