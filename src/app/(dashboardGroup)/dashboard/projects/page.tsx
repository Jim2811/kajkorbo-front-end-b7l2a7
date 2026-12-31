"use client";

import {
  createProject,
  listProjects,
  searchProjects,
} from "@/app/(dashboardGroup)/_actions/project-actions";
import { OrganizationShell } from "@/components/organization/organization-shell";
import { useAuthStore } from "@/stores/auth-store";
import { useOrganizationStore } from "@/stores/organization-store";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const projectSchema = z.object({
  teamId: z.string().min(1, "Select a team"),
  name: z.string().trim().min(1, "Project name is required"),
  description: z.string().trim().optional(),
});

type ProjectForm = z.infer<typeof projectSchema>;

export default function ProjectsPage() {
  const user = useAuthStore((state) => state.user);
  const organization = useOrganizationStore((state) => state.organization);
  const teams = useOrganizationStore((state) => state.teams);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const canManage = ["ORG_OWNER", "TEAM_LEADER", "ADMIN", "MANAGER"].includes(user?.role ?? "");
  const projectsQuery = useQuery({
    queryKey: ["projects", organization?.id, submittedSearch],
    queryFn: () => {
      if (!organization) throw new Error("Your organization workspace is unavailable.");
      return submittedSearch
        ? searchProjects(organization.id, submittedSearch)
        : listProjects(organization.id);
    },
    enabled: Boolean(organization),
    retry: false,
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProjectForm>({
    resolver: zodResolver(projectSchema),
  });

  useEffect(() => {
    if (projectsQuery.error) {
      toast.error(projectsQuery.error instanceof Error ? projectsQuery.error.message : "Unable to load projects.");
    }
  }, [projectsQuery.error]);

  const onCreate = async (values: ProjectForm) => {
    if (!organization) return;
    try {
      const response = await createProject({
        ...values,
        organizationId: organization.id,
        description: values.description || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ["projects", organization.id] });
      reset();
      toast.success(`Project "${response.data.project.name}" created.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to create project.");
    }
  };

  return (
    <OrganizationShell description="Plan work by team, track status, and organize delivery into sprints." title="Projects">
      {!organization ? (
        <p className="rounded-2xl bg-amber-50 p-5 text-sm text-amber-900">Your organization workspace is unavailable.</p>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          {canManage ? (
            <form className="h-fit space-y-4 rounded-3xl border border-slate-200 bg-white p-6" onSubmit={handleSubmit(onCreate)}>
              <h2 className="text-lg font-semibold text-slate-950">Create a project</h2>
              <label className="block text-sm font-medium text-slate-800">
                Team
                <select className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm" {...register("teamId")}>
                  <option value="">Select a team</option>
                  {teams.filter((team) => team.status === "ACTIVE").map((team) => (
                    <option key={team.id} value={team.id}>{team.name}</option>
                  ))}
                </select>
                {errors.teamId ? <span className="mt-1 block text-xs text-red-600">{errors.teamId.message}</span> : null}
              </label>
              <label className="block text-sm font-medium text-slate-800">
                Project name
                <input className="mt-2 block w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" {...register("name")} />
                {errors.name ? <span className="mt-1 block text-xs text-red-600">{errors.name.message}</span> : null}
              </label>
              <label className="block text-sm font-medium text-slate-800">
                Description
                <textarea className="mt-2 block min-h-24 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" {...register("description")} />
              </label>
              <button className="w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60" disabled={isSubmitting || !teams.length} type="submit">
                {isSubmitting ? "Creating..." : "Create project"}
              </button>
              {!teams.length ? <p className="text-xs text-slate-500">Create an active team before creating a project.</p> : null}
            </form>
          ) : null}

          <section className="rounded-3xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-slate-950">Workspace projects</h2>
              <form className="flex gap-2" onSubmit={(event) => {
                event.preventDefault();
                setSubmittedSearch(search.trim());
              }}>
                <input aria-label="Search projects" className="min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" onChange={(event) => setSearch(event.target.value)} placeholder="Search projects" value={search} />
                <button className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold" type="submit">Search</button>
              </form>
            </div>
            {projectsQuery.isPending ? (
              <p className="py-10 text-center text-sm text-slate-500">Loading projects...</p>
            ) : projectsQuery.isError ? (
              <div className="py-8 text-center text-sm text-slate-600">
                Project data is unavailable.{" "}
                <button className="font-semibold underline" onClick={() => void projectsQuery.refetch()} type="button">Try again</button>
              </div>
            ) : projectsQuery.data?.data.projects.length ? (
              <div className="mt-5 divide-y divide-slate-100">
                {projectsQuery.data.data.projects.map((project) => (
                  <Link className="block py-4 hover:bg-slate-50" href={`/dashboard/projects/${project.id}`} key={project.id}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold text-slate-950">{project.name}</h3>
                      <span className="rounded-full bg-lime-100 px-3 py-1 text-xs font-semibold text-lime-900">{project.status.replaceAll("_", " ")}</span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">{project.description || "No description provided."}</p>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-slate-500">No projects match this search.</p>
            )}
          </section>
        </div>
      )}
    </OrganizationShell>
  );
}
