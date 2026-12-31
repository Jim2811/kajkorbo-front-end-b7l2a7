"use client";

import { acceptOrganizationInvitation } from "@/app/(dashboardGroup)/_actions/organization-actions";
import { Button } from "@/components/ui/button";
import { useAuthMeQuery } from "@/lib/auth-query";
import { useAuthStore } from "@/stores/auth-store";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

export default function AcceptInvitationPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionQuery = useAuthMeQuery();
  const setUser = useAuthStore((state) => state.setUser);
  const queryClient = useQueryClient();
  const [isAccepting, setIsAccepting] = useState(false);
  const token = searchParams.get("token");

  const onAccept = async () => {
    if (!token) {
      toast.error("This invitation link is missing its invitation token.");
      return;
    }

    setIsAccepting(true);
    try {
      const response = await acceptOrganizationInvitation(token);
      setUser(response.data.user);
      queryClient.setQueryData(["auth", "me"], {
        success: true,
        statusCode: 200,
        message: response.message,
        data: { profile: response.data.user },
      });
      toast.success(`You joined ${response.data.organization.name}.`);
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to accept this invitation.");
    } finally {
      setIsAccepting(false);
    }
  };

  const email = sessionQuery.data?.data.profile.email;

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-5 py-12">
      <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-lime-700">Organization invite</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">Join your team</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          {email
            ? `Accept this invitation while signed in as ${email}.`
            : "Sign in with the email address that received this invitation."}
        </p>
        <Button className="mt-7 w-full" disabled={isAccepting || !token} onClick={onAccept}>
          {isAccepting ? "Accepting invitation..." : "Accept invitation"}
        </Button>
      </section>
    </main>
  );
}
