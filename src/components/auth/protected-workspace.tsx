"use client";

import { ApiClientError } from "@/lib/api-client";
import { useAuthMeQuery } from "@/lib/auth-query";
import { useAuthStore } from "@/stores/auth-store";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

export function ProtectedWorkspace({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const sessionQuery = useAuthMeQuery();
  const currentUser = user ?? sessionQuery.data?.data.profile;
  const isPending = sessionQuery.isPending || sessionQuery.isFetching;
  const isUnauthorized =
    sessionQuery.error instanceof ApiClientError &&
    (sessionQuery.error.status === 401 || sessionQuery.error.status === 403);

  useEffect(() => {
    if (sessionQuery.isError && !isUnauthorized) {
      toast.error(
        sessionQuery.error instanceof Error
          ? sessionQuery.error.message
          : "The account service is temporarily unavailable.",
        { id: "workspace-session-error" },
      );
    }
  }, [isUnauthorized, sessionQuery.error, sessionQuery.isError]);

  useEffect(() => {
    if (isPending) return;
    if (isUnauthorized || (!currentUser && !sessionQuery.isError)) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    if (pathname.startsWith("/admin") && currentUser?.role !== "SUPER_ADMIN") {
      router.replace("/dashboard");
      return;
    }

    if (
      pathname === "/onboarding/organization" &&
      (currentUser?.role !== "USER" ||
        currentUser.canCreateOrganization === false)
    ) {
      router.replace("/dashboard");
      return;
    }

    if (
      pathname.startsWith("/dashboard/organization") &&
      currentUser?.role !== "ORG_OWNER"
    ) {
      router.replace("/dashboard");
    }
  }, [
    currentUser,
    isPending,
    isUnauthorized,
    pathname,
    router,
    sessionQuery.isError,
  ]);

  if (isPending || !currentUser || isUnauthorized) {
    if (sessionQuery.isError && !isUnauthorized) {
      return (
        <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-5">
          <section className="rounded-3xl border border-red-200 bg-white p-7">
            <h1 className="text-xl font-semibold text-slate-950">Your workspace is temporarily unavailable</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">We could not verify your session right now. Retry the request in a moment.</p>
            <button
              className="mt-5 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white"
              onClick={() => void sessionQuery.refetch()}
              type="button"
            >
              Try again
            </button>
          </section>
        </main>
      );
    }
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div
          aria-label="Checking your session"
          className="h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-lime-600"
          role="status"
        />
      </main>
    );
  }

  if (pathname.startsWith("/admin") && currentUser.role !== "SUPER_ADMIN") {
    return null;
  }
  if (
    pathname === "/onboarding/organization" &&
    (currentUser.role !== "USER" || currentUser.canCreateOrganization === false)
  ) {
    return null;
  }
  if (
    pathname.startsWith("/dashboard/organization") &&
    currentUser.role !== "ORG_OWNER"
  ) {
    return null;
  }

  return <>{children}</>;
}
