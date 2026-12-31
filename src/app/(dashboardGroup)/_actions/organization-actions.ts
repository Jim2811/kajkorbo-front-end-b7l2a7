import { apiClient, type ApiResponse } from "@/lib/api-client";

export type CreateOrganizationInput = {
  name: string;
  description?: string;
  email: string;
  phone?: string;
  address?: string;
  logo?: string;
};

export type Organization = {
  id: string;
  name: string;
  description: string | null;
  email: string;
  logo: string | null;
  phone: string | null;
  address: string | null;
  plan: "FREE" | "PREMIUM" | "ENTERPRISE";
  status: "ACTIVE" | "SUSPENDED" | "DEACTIVATED";
};

export async function createOrganization(input: CreateOrganizationInput) {
  return apiClient<ApiResponse<{ organization: Organization }>>("/organizations", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export type UpdateOrganizationInput = Omit<Partial<CreateOrganizationInput>, "phone" | "address"> & {
  phone?: string | null;
  address?: string | null;
  logo?: string | null;
};

export async function updateOrganization(
  organizationId: string,
  input: UpdateOrganizationInput,
) {
  return apiClient<ApiResponse<{ organization: Organization }>>(`/organizations/${organizationId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function uploadOrganizationLogo(
  organizationId: string,
  file: File,
) {
  const formData = new FormData();
  formData.set("logo", file);
  return apiClient<ApiResponse<{ organization: Organization }>>(
    `/organizations/${organizationId}/logo`,
    { method: "POST", body: formData },
  );
}

export type Team = {
  id: string;
  organizationId: string;
  name: string;
  description: string | null;
  leaderId: string | null;
  status: "ACTIVE" | "ARCHIVED" | "DELETED";
};

export type TeamRosterMember = {
  userId: string;
  role: "LEADER" | "MEMBER";
  user: {
    id: string;
    name: string;
    email: string;
    avatar: string | null;
  };
};

export async function getTeamDetail(teamId: string) {
  return apiClient<
    ApiResponse<{
      team: Team & { members: TeamRosterMember[] };
    }>
  >(`/teams/${teamId}`);
}

export type Invitation = {
  id: string;
  invitedEmail: string;
  status: string;
};

export async function getMyOrganizations() {
  return apiClient<ApiResponse<{ organizations: Organization[] }>>("/users/me/organizations");
}

export async function listTeams(organizationId: string) {
  const params = new URLSearchParams({ organizationId });
  return apiClient<ApiResponse<{ teams: Team[] }>>(`/teams?${params.toString()}`);
}

export type OrganizationMember = {
  id: string;
  role: string;
  status: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatar: string | null;
    role: string;
  };
};

export async function listOrganizationMembers(
  organizationId: string,
  search = "",
) {
  const params = new URLSearchParams({ page: "1", limit: "100" });
  if (search.trim()) params.set("search", search.trim());
  return apiClient<ApiResponse<{ members: OrganizationMember[] }>>(
    `/organizations/${organizationId}/members?${params.toString()}`,
  );
}

export async function inviteOrganizationMember(organizationId: string, email: string) {
  return apiClient<ApiResponse<{ invitation: Invitation }>>(
    `/organizations/${organizationId}/members`,
    { method: "POST", body: JSON.stringify({ email }) },
  );
}

export async function acceptOrganizationInvitation(token: string) {
  return apiClient<
    ApiResponse<{
      organization: Organization;
      membership: { id: string; organizationId: string; userId: string };
      user: import("@/lib/auth").AuthUser;
    }>
  >(`/organizations/invitations/${encodeURIComponent(token)}/accept`, {
    method: "POST",
  });
}

export async function createTeam(
  organizationId: string,
  input: { name: string; description?: string },
) {
  return apiClient<ApiResponse<{ team: Team }>>(`/organizations/${organizationId}/teams`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function deleteTeam(teamId: string) {
  return apiClient<ApiResponse<{ team: Team }>>(`/organizations/teams/${teamId}`, {
    method: "DELETE",
  });
}

export async function addTeamMember(teamId: string, userId: string) {
  return apiClient<ApiResponse<{ membership: { id: string; teamId: string; userId: string } }>>(
    `/organizations/teams/${teamId}/members`,
    { method: "POST", body: JSON.stringify({ userId }) },
  );
}

export async function removeTeamMember(teamId: string, userId: string) {
  return apiClient<ApiResponse<{ membership: { id: string; teamId: string; userId: string } }>>(
    `/organizations/teams/${teamId}/members/${userId}`,
    { method: "DELETE" },
  );
}

export async function assignTeamLeader(teamId: string, userId: string) {
  return apiClient<ApiResponse<{ team: Team }>>(`/organizations/teams/${teamId}/leader`, {
    method: "PATCH",
    body: JSON.stringify({ userId }),
  });
}
