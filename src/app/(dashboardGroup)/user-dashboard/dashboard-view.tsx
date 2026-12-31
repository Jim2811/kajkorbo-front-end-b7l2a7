import { RoleDashboardView } from "../_components/role-dashboard-view";

export function UserDashboardView({
  firstName,
  canCreateOrganization,
}: Readonly<{ firstName: string; canCreateOrganization: boolean }>) {
  return (
    <RoleDashboardView
      cards={
        canCreateOrganization
          ? [
              {
                title: "Organization onboarding",
                description: "Create your organization and become its owner.",
                href: "/onboarding/organization",
                action: "Start onboarding",
                tone: "lime",
              },
            ]
          : []
      }
      description={
        canCreateOrganization
          ? "Set up your organization to become its owner and manage teams."
          : "Your account is ready to join an organization when its owner invites you."
      }
      eyebrow={canCreateOrganization ? "Getting started" : "Team member account"}
      title={canCreateOrganization ? `Create your organization, ${firstName}` : `Welcome, ${firstName}`}
    />
  );
}
