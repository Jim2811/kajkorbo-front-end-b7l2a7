import { ProtectedWorkspace } from "@/components/auth/protected-workspace";

export default function OrganizationOnboardingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <ProtectedWorkspace>{children}</ProtectedWorkspace>;
}
