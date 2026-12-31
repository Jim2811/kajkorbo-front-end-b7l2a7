"use client";

import { AuthField } from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import {
  demoLogin,
  getPostLoginRoute,
  login,
  type AuthUser,
  type DemoRole,
  type SignupAccountType,
} from "@/lib/auth";
import { useAuthStore } from "@/stores/auth-store";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

function getRequestedAccountType(): SignupAccountType | undefined {
  const accountType = new URLSearchParams(window.location.search).get("accountType");
  return accountType === "ORG_OWNER" || accountType === "USER"
    ? accountType
    : undefined;
}

function getSafeNextPath() {
  const nextPath = new URLSearchParams(window.location.search).get("next");
  return nextPath?.startsWith("/") && !nextPath.startsWith("//")
    ? nextPath
    : undefined;
}

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);
  const [demoLoading, setDemoLoading] = useState<DemoRole | null>(null);
  const [isRouting, setIsRouting] = useState(false);
  const { register: registerField, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginForm) => {
    let signedInUser: AuthUser;
    try {
      const response = await login(values);
      signedInUser = response.data.user;
      setUser(signedInUser);
      queryClient.setQueryData(["auth", "me"], {
        success: true,
        statusCode: 200,
        message: "Profile retrieved successfully",
        data: { profile: signedInUser },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to log in.");
      return;
    }

    toast.success(`Welcome back, ${signedInUser.name}!`);
    setIsRouting(true);
    const accountType = getRequestedAccountType();
    const fallbackRoute =
      signedInUser.role === "SUPER_ADMIN"
        ? "/admin"
        : signedInUser.role === "USER" &&
            signedInUser.canCreateOrganization !== false &&
            accountType !== "USER"
          ? "/onboarding/organization"
          : "/dashboard";
    let destination = getSafeNextPath() ?? fallbackRoute;
    if (!getSafeNextPath()) {
      try {
        destination = await getPostLoginRoute(signedInUser, accountType);
      } catch {
        toast.error("Signed in, but your workspace could not be loaded. Opening a safe page.");
      }
    }
    router.replace(destination);
    router.refresh();
  };

  const onDemoLogin = async (role: DemoRole) => {
    setDemoLoading(role);
    try {
      const response = await demoLogin(role);
      setUser(response.data.user);
      queryClient.setQueryData(["auth", "me"], {
        ...response,
        data: { profile: response.data.user },
      });
      toast.success(`Signed in as ${response.data.user.name}.`);
      setIsRouting(true);
      let destination =
        response.data.user.role === "SUPER_ADMIN"
          ? "/admin"
          : response.data.user.role === "USER" &&
              response.data.user.canCreateOrganization !== false &&
              getRequestedAccountType() !== "USER"
            ? "/onboarding/organization"
            : "/dashboard";
      try {
        destination = await getPostLoginRoute(
          response.data.user,
          getRequestedAccountType(),
        );
      } catch {
        toast.error("Demo login succeeded, but workspace lookup failed. Opening a safe page.");
      }
      router.replace(destination);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Demo login is unavailable.");
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <AuthShell
      description="Sign in to continue to your Kajkorbo workspace."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link className="font-semibold text-slate-950 hover:text-lime-700" href="/register">
            Create one
          </Link>
        </>
      }
      title="Welcome back"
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
          autoComplete="current-password"
          error={errors.password?.message}
          label="Password"
          placeholder="Enter your password"
          type="password"
          {...registerField("password")}
        />
        <button
          className="w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting || isRouting || demoLoading !== null}
          type="submit"
        >
          {isSubmitting || isRouting ? (
            <span className="inline-flex items-center gap-2">
              <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
              {isRouting ? "Opening your workspace..." : "Signing in..."}
            </span>
          ) : "Sign in"}
        </button>
        <div className="flex items-center justify-between gap-4 text-sm">
          <Link className="font-medium text-slate-600 hover:text-lime-700" href="/forgot-password">
            Forgot password?
          </Link>
        </div>
        <div className="space-y-2 border-t border-slate-200 pt-5">
          <GoogleAuthButton
            onError={(message) => {
              if (message) toast.error(message);
            }}
          />
        </div>
      </form>
      <div className="mt-7 border-t border-slate-200 pt-6">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
          Try a demo workspace
        </p>
        <div className="mt-4 grid gap-2">
          {([
            ["admin", "Platform admin"],
            ["owner", "Organization owner"],
            ["member", "Delivery team"],
          ] as const).map(([role, label]) => (
            <button
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:border-lime-500 hover:bg-lime-50 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSubmitting || isRouting || demoLoading !== null}
              key={role}
              onClick={() => onDemoLogin(role)}
              type="button"
            >
              {demoLoading === role ? (
                <span className="inline-flex items-center gap-2">
                  <LoaderCircle aria-hidden="true" className="animate-spin" size={15} />
                  Signing in...
                </span>
              ) : label}
            </button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}
