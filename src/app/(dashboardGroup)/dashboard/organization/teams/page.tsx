"use client";

import { AuthField } from "@/components/auth/auth-field";
import { OrganizationShell } from "@/components/organization/organization-shell";
import { OrganizationOwnerGuard } from "@/components/organization/organization-owner-guard";
import { addTeamMember, assignTeamLeader, createTeam, deleteTeam, listOrganizationMembers, removeTeamMember } from "@/app/(dashboardGroup)/_actions/organization-actions";
import { useOrganizationStore } from "@/stores/organization-store";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const teamSchema = z.object({
  name: z.string().trim().min(1, "Team name is required"),
  description: z.string().trim().optional(),
});

type TeamForm = z.infer<typeof teamSchema>;

export default function OrganizationTeamsPage() {
  const organization = useOrganizationStore((state) => state.organization);
  const teams = useOrganizationStore((state) => state.teams);
  const addTeam = useOrganizationStore((state) => state.addTeam);
  const removeTeam = useOrganizationStore((state) => state.removeTeam);
  const updateTeam = useOrganizationStore((state) => state.updateTeam);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberInputs, setMemberInputs] = useState<Record<string, string>>({});
  const membersQuery = useQuery({
    queryKey: ["organization", organization?.id, "members", memberSearch],
    queryFn: () => {
      if (!organization) throw new Error("Organization is unavailable.");
      return listOrganizationMembers(organization.id, memberSearch);
    },
    enabled: Boolean(organization),
  });
  useEffect(() => {
    if (membersQuery.error) {
      toast.error(membersQuery.error instanceof Error ? membersQuery.error.message : "Unable to load organization members.");
    }
  }, [membersQuery.error]);
  const organizationMembers = membersQuery.data?.data.members ?? [];
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<TeamForm>({ resolver: zodResolver(teamSchema) });

  if (!organization) {
    return (
      <OrganizationOwnerGuard>
        <OrganizationShell description="Connect an organization first." title="Teams">
          <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
            Organization context is unavailable in this browser session.
          </p>
        </OrganizationShell>
      </OrganizationOwnerGuard>
    );
  }

  const onCreate = async (values: TeamForm) => {
    try {
      const response = await createTeam(organization.id, {
        name: values.name,
        description: values.description || undefined,
      });
      addTeam(response.data.team);
      reset();
      toast.success("Team created.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to create team.");
    }
  };

  const onDelete = async (teamId: string) => {
    try {
      await deleteTeam(teamId);
      removeTeam(teamId);
      toast.success("Team deleted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete team.");
    }
  };

  const onAddMember = async (teamId: string) => {
    const userId = memberInputs[teamId]?.trim();
    if (!userId) {
      toast.error("Choose an organization member first.");
      return;
    }
    try {
      await addTeamMember(teamId, userId);
      setMemberInputs((current) => ({ ...current, [teamId]: "" }));
      toast.success("Member added to the team.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to add team member.");
    }
  };

  const onRemoveMember = async (teamId: string) => {
    const userId = memberInputs[teamId]?.trim();
    if (!userId) {
      toast.error("Choose an organization member first.");
      return;
    }
    try {
      await removeTeamMember(teamId, userId);
      setMemberInputs((current) => ({ ...current, [teamId]: "" }));
      toast.success("Member removed from the team.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to remove team member.");
    }
  };

  const onAssignLeader = async (teamId: string) => {
    const userId = memberInputs[teamId]?.trim();
    if (!userId) {
      toast.error("Choose an organization member first.");
      return;
    }
    try {
      const response = await assignTeamLeader(teamId, userId);
      updateTeam(response.data.team);
      setMemberInputs((current) => ({ ...current, [teamId]: "" }));
      toast.success("Team leader assigned.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to assign team leader.");
    }
  };

  return (
    <OrganizationOwnerGuard>
      <OrganizationShell description="Create teams and manage their membership." title="Teams">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <form className="h-fit space-y-5 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8" onSubmit={handleSubmit(onCreate)}>
          <div>
            <h2 className="text-lg font-semibold text-slate-950">Create a team</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Start with a clear name and purpose.</p>
          </div>
          <AuthField error={errors.name?.message} label="Team name" placeholder="Product design" {...register("name")} />
          <label className="block text-sm font-medium text-slate-800">
            Description
            <textarea className="mt-2 block min-h-24 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-lime-500 focus:ring-4 focus:ring-lime-100" placeholder="What does this team own?" {...register("description")} />
          </label>
          <button className="w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Creating..." : "Create team"}
          </button>
        </form>
        <div className="space-y-4">
          <label className="block text-sm font-medium text-slate-800">
            Search organization members
            <input
              className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-lime-500 focus:ring-4 focus:ring-lime-100"
              onChange={(event) => setMemberSearch(event.target.value)}
              placeholder="Search by name or email"
              value={memberSearch}
            />
          </label>
          {membersQuery.isLoading ? (
            <p className="rounded-xl bg-white p-4 text-sm text-slate-500">Loading organization members…</p>
          ) : membersQuery.isError ? (
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
              Member data is unavailable.{" "}
              <button className="font-semibold underline" onClick={() => void membersQuery.refetch()} type="button">Try again</button>
            </div>
          ) : organizationMembers.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-600">
              No organization members found. Invite members from the Members page before assigning them to a team.
            </p>
          ) : null}
          {teams.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No teams created yet.
            </div>
          ) : teams.map((team) => (
            <article className="rounded-3xl border border-slate-200 bg-white p-6" key={team.id}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-950">{team.name}</h2>
                  <p className="mt-1 text-sm text-slate-600">{team.description || "No description provided."}</p>
                </div>
                <button aria-label={`Delete ${team.name}`} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => onDelete(team.id)} type="button">
                  <Trash2 size={17} />
                </button>
              </div>
              <div className="mt-5 border-t border-slate-100 pt-5">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Select an organization member
                  <select
                    className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal normal-case outline-none focus:border-lime-500 focus:ring-4 focus:ring-lime-100"
                    onChange={(event) => setMemberInputs((current) => ({ ...current, [team.id]: event.target.value }))}
                    value={memberInputs[team.id] ?? ""}
                  >
                    <option value="">Choose by name and email</option>
                    {organizationMembers.map((member) => (
                      <option key={member.user.id} value={member.user.id}>
                        {member.user.name} · {member.user.email}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white" onClick={() => onAddMember(team.id)} type="button">Add member</button>
                  <button className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700" onClick={() => onAssignLeader(team.id)} type="button">Assign leader</button>
                  <button className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700" onClick={() => onRemoveMember(team.id)} type="button">Remove member</button>
                </div>
              </div>
            </article>
          ))}
        </div>
        </div>
      </OrganizationShell>
    </OrganizationOwnerGuard>
  );
}
