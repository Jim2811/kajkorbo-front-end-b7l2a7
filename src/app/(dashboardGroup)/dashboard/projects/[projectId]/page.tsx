"use client";

import {
  createSprint,
  deleteProject,
  getProject,
  listSprints,
  projectStatuses,
  sprintStatuses,
  updateProject,
  updateSprintStatus,
} from "@/app/(dashboardGroup)/_actions/project-actions";
import { OrganizationShell } from "@/components/organization/organization-shell";
import { useAuthStore } from "@/stores/auth-store";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const projectEditSchema = z.object({
  name: z.string().trim().min(1, "Project name is required"),
  description: z.string().trim().optional(),
  status: z.enum(projectStatuses),
});

const sprintSchema = z.object({
  name: z.string().trim().min(1, "Sprint name is required"),
  goal: z.string().trim().optional(),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
}).refine(
  (values) => new Date(values.endDate).getTime() > new Date(values.startDate).getTime(),
  { message: "Sprint end date must be after its start date", path: ["endDate"] },
);

type ProjectEditForm = z.infer<typeof projectEditSchema>;
type SprintForm = z.infer<typeof sprintSchema>;

export default function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const canManage = ["ORG_OWNER", "TEAM_LEADER", "ADMIN", "MANAGER"].includes(user?.role ?? "");
  const projectQuery = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => getProject(projectId),
    retry: false,
  });
  const sprintsQuery = useQuery({
    queryKey: ["project-sprints", projectId],
    queryFn: () => listSprints(projectId),
    retry: false,
  });
  const project = projectQuery.data?.data.project;
  const {
    register: registerProject,
    handleSubmit: handleProjectSubmit,
    formState: { errors: projectErrors, isSubmitting: isSavingProject },
  } = useForm<ProjectEditForm>({
    resolver: zodResolver(projectEditSchema),
    values: project
      ? {
          name: project.name,
          description: project.description ?? "",
          status: project.status,
        }
      : undefined,
  });
  const {
    register: registerSprint,
    handleSubmit: handleSprintSubmit,
    reset: resetSprint,
    formState: { errors: sprintErrors, isSubmitting: isCreatingSprint },
  } = useForm<SprintForm>({ resolver: zodResolver(sprintSchema) });

  useEffect(() => {
    if (projectQuery.error) {
      toast.error(projectQuery.error instanceof Error ? projectQuery.error.message : "Unable to load project.");
    }
  }, [projectQuery.error]);
  useEffect(() => {
    if (sprintsQuery.error) {
      toast.error(sprintsQuery.error instanceof Error ? sprintsQuery.error.message : "Unable to load sprints.");
    }
  }, [sprintsQuery.error]);

  const saveProject = async (values: ProjectEditForm) => {
    try {
      await updateProject(projectId, {
        ...values,
        description: values.description || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ["project", projectId] });
      toast.success("Project updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update project.");
    }
  };

  const onCreateSprint = async (values: SprintForm) => {
    try {
      await createSprint(projectId, {
        ...values,
        goal: values.goal || undefined,
        startDate: new Date(values.startDate).toISOString(),
        endDate: new Date(values.endDate).toISOString(),
      });
      await queryClient.invalidateQueries({ queryKey: ["project-sprints", projectId] });
      resetSprint();
      toast.success("Sprint created.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to create sprint.");
    }
  };

  const onSprintStatus = async (sprintId: string, status: (typeof sprintStatuses)[number]) => {
    try {
      await updateSprintStatus(sprintId, status);
      await queryClient.invalidateQueries({ queryKey: ["project-sprints", projectId] });
      toast.success("Sprint status updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update sprint status.");
    }
  };

  const onDeleteProject = async () => {
    if (!window.confirm("Delete this project and hide it from the workspace?")) return;
    try {
      await deleteProject(projectId);
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Project deleted.");
      router.replace("/dashboard/projects");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete project.");
    }
  };

  return (
    <OrganizationShell description="Update project details and manage delivery sprints." title={project?.name ?? "Project"}>
      <Link className="mb-6 inline-flex text-sm font-semibold text-slate-600 underline" href="/dashboard/projects">Back to projects</Link>
      {projectQuery.isPending ? (
        <p className="rounded-2xl bg-white p-6 text-sm text-slate-500">Loading project...</p>
      ) : projectQuery.isError ? (
        <div className="rounded-2xl bg-white p-6 text-sm text-slate-600">
          Project details are unavailable.{" "}
          <button className="font-semibold underline" onClick={() => void projectQuery.refetch()} type="button">Try again</button>
        </div>
      ) : project ? (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          {canManage ? (
            <section className="space-y-7">
              <form className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6" onSubmit={handleProjectSubmit(saveProject)}>
                <h2 className="text-lg font-semibold">Project details</h2>
                <label className="block text-sm font-medium">
                  Name
                  <input className="mt-2 block w-full rounded-xl border border-slate-200 px-3 py-3" {...registerProject("name")} />
                  {projectErrors.name ? <span className="mt-1 block text-xs text-red-600">{projectErrors.name.message}</span> : null}
                </label>
                <label className="block text-sm font-medium">
                  Description
                  <textarea className="mt-2 block min-h-24 w-full rounded-xl border border-slate-200 px-3 py-3" {...registerProject("description")} />
                </label>
                <label className="block text-sm font-medium">
                  Status
                  <select className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3" {...registerProject("status")}>
                    {projectStatuses.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}
                  </select>
                </label>
                <button className="w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60" disabled={isSavingProject} type="submit">
                  {isSavingProject ? "Saving..." : "Save project"}
                </button>
                <button className="w-full rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-700" onClick={onDeleteProject} type="button">Delete project</button>
              </form>

              <form className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6" onSubmit={handleSprintSubmit(onCreateSprint)}>
                <h2 className="text-lg font-semibold">Plan a sprint</h2>
                <label className="block text-sm font-medium">
                  Sprint name
                  <input className="mt-2 block w-full rounded-xl border border-slate-200 px-3 py-3" {...registerSprint("name")} />
                  {sprintErrors.name ? <span className="mt-1 block text-xs text-red-600">{sprintErrors.name.message}</span> : null}
                </label>
                <label className="block text-sm font-medium">
                  Goal (optional)
                  <textarea className="mt-2 block min-h-20 w-full rounded-xl border border-slate-200 px-3 py-3" {...registerSprint("goal")} />
                </label>
                <div className="grid gap-4">
                  <label className="block text-sm font-medium">
                    Starts
                    <input className="mt-2 block w-full rounded-xl border border-slate-200 px-3 py-3" type="datetime-local" {...registerSprint("startDate")} />
                    {sprintErrors.startDate ? <span className="mt-1 block text-xs text-red-600">{sprintErrors.startDate.message}</span> : null}
                  </label>
                  <label className="block text-sm font-medium">
                    Ends
                    <input className="mt-2 block w-full rounded-xl border border-slate-200 px-3 py-3" type="datetime-local" {...registerSprint("endDate")} />
                    {sprintErrors.endDate ? <span className="mt-1 block text-xs text-red-600">{sprintErrors.endDate.message}</span> : null}
                  </label>
                </div>
                <button className="w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60" disabled={isCreatingSprint} type="submit">
                  {isCreatingSprint ? "Creating..." : "Create sprint"}
                </button>
              </form>
            </section>
          ) : null}

          <section className="rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold">Sprints</h2>
            {sprintsQuery.isPending ? <p className="py-8 text-sm text-slate-500">Loading sprints...</p> : null}
            {sprintsQuery.data?.data.sprints.length ? (
              <div className="mt-4 divide-y divide-slate-100">
                {sprintsQuery.data.data.sprints.map((sprint) => (
                  <article className="py-5" key={sprint.id}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-slate-950">{sprint.name}</h3>
                        <p className="mt-1 text-xs text-slate-500">{new Date(sprint.startDate).toLocaleDateString()} – {new Date(sprint.endDate).toLocaleDateString()}</p>
                      </div>
                      {canManage ? (
                        <select aria-label={`Set ${sprint.name} status`} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs" onChange={(event) => void onSprintStatus(sprint.id, event.target.value as (typeof sprintStatuses)[number])} value={sprint.status}>
                          {sprintStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                        </select>
                      ) : <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{sprint.status}</span>}
                    </div>
                    {sprint.goal ? <p className="mt-3 text-sm leading-6 text-slate-600">{sprint.goal}</p> : null}
                  </article>
                ))}
              </div>
            ) : !sprintsQuery.isPending ? <p className="py-8 text-sm text-slate-500">No sprints planned yet.</p> : null}
          </section>
        </div>
      ) : null}
    </OrganizationShell>
  );
}
