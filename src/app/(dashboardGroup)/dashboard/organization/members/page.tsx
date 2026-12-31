"use client";

import { AuthField } from "@/components/auth/auth-field";
import { OrganizationShell } from "@/components/organization/organization-shell";
import { OrganizationOwnerGuard } from "@/components/organization/organization-owner-guard";
import { inviteOrganizationMember, listOrganizationMembers } from "@/app/(dashboardGroup)/_actions/organization-actions";
import { useOrganizationStore } from "@/stores/organization-store";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const inviteSchema = z.object({
  email: z.string().trim().email("Enter a valid user email"),
});

type InviteForm = z.infer<typeof inviteSchema>;

export default function OrganizationMembersPage() {
  const organization = useOrganizationStore((state) => state.organization);
  const [search, setSearch] = useState("");
  const membersQuery = useQuery({
    queryKey: ["organization", organization?.id, "members", search],
    queryFn: () => {
      if (!organization) throw new Error("Organization is unavailable.");
      return listOrganizationMembers(organization.id, search);
    },
    enabled: Boolean(organization),
  });
  useEffect(() => {
    if (membersQuery.error) {
      toast.error(membersQuery.error instanceof Error ? membersQuery.error.message : "Unable to load members.");
    }
  }, [membersQuery.error]);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<InviteForm>({ resolver: zodResolver(inviteSchema) });

  if (!organization) {
    return (
      <OrganizationOwnerGuard>
        <OrganizationShell description="Connect an organization first." title="Members">
          <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
            Organization context is unavailable in this browser session.
          </p>
        </OrganizationShell>
      </OrganizationOwnerGuard>
    );
  }

  const onSubmit = async ({ email }: InviteForm) => {
    try {
      const response = await inviteOrganizationMember(organization.id, email);
      toast.success(response.message || `Invitation created for ${email}.`);
      reset();
      await membersQuery.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to create invitation.");
    }
  };

  return (
    <OrganizationOwnerGuard>
      <OrganizationShell
        description="Invite existing Kajkorbo users to join your organization."
        title="Members"
      >
        <div className="max-w-xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-slate-950">Invite a member</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          The user must already have a Kajkorbo account. Pending invitations are managed by the backend.
        </p>
        <form className="mt-6 space-y-5" onSubmit={handleSubmit(onSubmit)}>
          <AuthField
            autoComplete="email"
            error={errors.email?.message}
            label="Member email"
            placeholder="member@example.com"
            type="email"
            {...register("email")}
          />
          <button className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Sending invitation..." : "Send invitation"}
          </button>
        </form>
        </div>
        <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Organization members</h2>
              <p className="mt-1 text-sm text-slate-600">Search current members here. Invite a user by their email if they are not listed yet.</p>
            </div>
            <label className="block text-sm font-medium text-slate-700">
              Search
              <input
                className="mt-1.5 block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm sm:w-72"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name or email"
                value={search}
              />
            </label>
          </div>
          {membersQuery.isLoading ? (
            <p className="mt-5 text-sm text-slate-500">Loading members…</p>
          ) : membersQuery.isError ? (
            <div className="mt-5 rounded-xl border border-slate-200 p-4 text-sm text-slate-600">
              Member data is unavailable.{" "}
              <button className="font-semibold underline" onClick={() => void membersQuery.refetch()} type="button">Try again</button>
            </div>
          ) : (membersQuery.data?.data.members.length ?? 0) === 0 ? (
            <p className="mt-5 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No members found.</p>
          ) : (
            <ul className="mt-5 divide-y divide-slate-100">
              {membersQuery.data?.data.members.map((member) => (
                <li className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between" key={member.id}>
                  <div>
                    <p className="font-medium text-slate-900">{member.user.name}</p>
                    <p className="text-sm text-slate-500">{member.user.email}</p>
                  </div>
                  <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{member.role.replaceAll("_", " ")}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </OrganizationShell>
    </OrganizationOwnerGuard>
  );
}
