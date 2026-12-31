import { apiClient, type ApiResponse } from "@/lib/api-client";

export const projectStatuses = ["PLANNED", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"] as const;
export type ProjectStatus = (typeof projectStatuses)[number];
export const sprintStatuses = ["PLANNED", "ACTIVE", "COMPLETED"] as const;
export type SprintStatus = (typeof sprintStatuses)[number];

export type Project = {
  id: string;
  organizationId: string;
  teamId: string | null;
  name: string;
  description: string | null;
  status: ProjectStatus;
  createdAt: string;
};

export type Sprint = {
  id: string;
  projectId: string;
  name: string;
  goal: string | null;
  startDate: string;
  endDate: string;
  status: SprintStatus;
};

export async function listProjects(organizationId: string) {
  const params = new URLSearchParams({ organizationId, page: "1", limit: "100" });
  return apiClient<ApiResponse<{ projects: Project[] }>>(`/projects?${params}`);
}

export async function searchProjects(organizationId: string, query: string) {
  const params = new URLSearchParams({ organizationId, q: query });
  return apiClient<ApiResponse<{ projects: Project[] }>>(`/projects/search?${params}`);
}

export async function getProject(projectId: string) {
  return apiClient<ApiResponse<{ project: Project }>>(`/projects/${projectId}`);
}

export async function createProject(input: {
  organizationId: string;
  teamId: string;
  name: string;
  description?: string;
}) {
  return apiClient<ApiResponse<{ project: Project }>>("/projects", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateProject(
  projectId: string,
  input: { name?: string; description?: string; status?: ProjectStatus },
) {
  return apiClient<ApiResponse<{ project: Project }>>(`/projects/${projectId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteProject(projectId: string) {
  return apiClient<ApiResponse<{ project: Project }>>(`/projects/${projectId}`, {
    method: "DELETE",
  });
}

export async function listSprints(projectId: string) {
  return apiClient<ApiResponse<{ sprints: Sprint[] }>>(`/projects/${projectId}/sprints`);
}

export async function createSprint(
  projectId: string,
  input: { name: string; goal?: string; startDate: string; endDate: string },
) {
  return apiClient<ApiResponse<{ sprint: Sprint }>>(`/projects/${projectId}/sprints`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateSprintStatus(sprintId: string, status: SprintStatus) {
  return apiClient<ApiResponse<{ sprint: Sprint }>>(`/projects/sprints/${sprintId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}
