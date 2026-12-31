"use client";

import { useAuthMeQuery } from "@/lib/auth-query";
import { useAuthStore } from "@/stores/auth-store";
import { getMyOrganizations, listTeams } from "@/app/(dashboardGroup)/_actions/organization-actions";
import { useOrganizationStore } from "@/stores/organization-store";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { toast } from "sonner";

export function SessionProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  const setUser = useAuthStore((state) => state.setUser);
  const setLoading = useAuthStore((state) => state.setLoading);
  const setOrganization = useOrganizationStore((state) => state.setOrganization);
  const setTeams = useOrganizationStore((state) => state.setTeams);
  const protectedPath =
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/onboarding/organization" ||
    pathname.startsWith("/invitations/");
  const sessionQuery = useAuthMeQuery(protectedPath);

  useEffect(() => {
    if (!protectedPath) {
      setLoading(false);
      return;
    }

    if (sessionQuery.isSuccess) {
      const profile = sessionQuery.data.data.profile;
      setUser(profile);
      if (profile.role !== "USER" && profile.role !== "SUPER_ADMIN") {
        getMyOrganizations()
          .then(async (response) => {
            const organization = response.data.organizations[0] ?? null;
            setOrganization(organization);
            if (organization) {
              const teamsResponse = await listTeams(organization.id);
              setTeams(teamsResponse.data.teams);
            } else {
              setTeams([]);
            }
          })
          .catch((error: unknown) => {
            setOrganization(null);
            setTeams([]);
            toast.error(
              error instanceof Error
                ? error.message
                : "Unable to load your organization workspace.",
            );
          });
      } else {
        setOrganization(null);
        setTeams([]);
      }
      setLoading(false);
      return;
    }

    if (sessionQuery.isError) {
      setUser(null);
      setLoading(false);
    }
  }, [
    sessionQuery.data,
    sessionQuery.error,
    sessionQuery.isError,
    sessionQuery.isSuccess,
    setLoading,
    setOrganization,
    setTeams,
    setUser,
    protectedPath,
  ]);

  return <>{children}</>;
}
