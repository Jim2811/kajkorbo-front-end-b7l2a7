"use client";

import {
  getPostLoginRoute,
  googleLogin,
  type SignupAccountType,
} from "@/lib/auth";
import { useAuthStore } from "@/stores/auth-store";
import { useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

type GoogleCredentialResponse = {
  credential: string;
};

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: { type: "standard"; theme: "outline"; size: "large"; width: number },
          ) => void;
        };
      };
    };
  }
}

export function GoogleAuthButton({
  onError,
  accountType,
}: Readonly<{
  onError?: (message: string) => void;
  accountType?: SignupAccountType;
}>) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const accountTypeRef = useRef(accountType);
  accountTypeRef.current = accountType;
  const router = useRouter();
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);
  const [loading, setLoading] = useState(false);
  const [progressMessage, setProgressMessage] = useState("");

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
    if (!clientId || !buttonRef.current) return;

    const initializeGoogle = () => {
      if (!window.google || !buttonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (credentialResponse) => {
          onError?.("");
          setLoading(true);
          setProgressMessage("");
          try {
            const queryAccountType = new URLSearchParams(window.location.search).get("accountType");
            const requestedAccountType =
              accountTypeRef.current ??
              (queryAccountType === "ORG_OWNER" || queryAccountType === "USER"
                ? queryAccountType
                : undefined);
            const response = await googleLogin(
              credentialResponse.credential,
              setProgressMessage,
              requestedAccountType,
            );
            const user = response.data.result.user;
            setUser(user);
            queryClient.setQueryData(["auth", "me"], {
              success: true,
              statusCode: 200,
              message: "Profile retrieved successfully",
              data: { profile: user },
            });
            const nextPath = new URLSearchParams(window.location.search).get("next");
            const safeNextPath =
              nextPath?.startsWith("/") && !nextPath.startsWith("//")
                ? nextPath
                : undefined;
            const fallbackPath =
              user.role === "SUPER_ADMIN"
                ? "/admin"
                : user.role === "USER" &&
                    user.canCreateOrganization !== false &&
                    requestedAccountType !== "USER"
                  ? "/onboarding/organization"
                  : "/dashboard";
            let destination = safeNextPath ?? fallbackPath;
            if (!safeNextPath) {
              try {
                destination = await getPostLoginRoute(
                  user,
                  requestedAccountType ?? undefined,
                );
              } catch {
                onError?.("Google sign-in succeeded, but workspace lookup failed. Opening a safe page.");
              }
            }
            toast.success(`Signed in with Google. Welcome, ${user.name}!`);
            router.replace(destination);
            router.refresh();
          } catch (error) {
            onError?.(
              error instanceof Error
                ? error.message
                : "Unable to continue with Google. Please try again.",
            );
          } finally {
            setLoading(false);
          }
        },
      });
      window.google.accounts.id.renderButton(buttonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        width: Math.min(360, buttonRef.current.clientWidth || 360),
      });
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existingScript) {
      if (window.google) initializeGoogle();
      else existingScript.addEventListener("load", initializeGoogle, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initializeGoogle;
    document.head.appendChild(script);
  }, [onError, queryClient, router, setUser]);

  if (!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()) {
    return (
      <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800" role="status">
        Google login is not configured.
      </p>
    );
  }

  return (
    <div aria-busy={loading} className="space-y-2">
      <div className={loading ? "pointer-events-none flex justify-center opacity-60" : "flex justify-center"} ref={buttonRef} />
      {loading ? (
        <p aria-live="polite" className="flex items-center justify-center gap-2 text-center text-xs text-slate-500" role="status">
          <LoaderCircle aria-hidden="true" className="animate-spin" size={14} />
          {progressMessage || "Signing in with Google..."}
        </p>
      ) : null}
    </div>
  );
}
