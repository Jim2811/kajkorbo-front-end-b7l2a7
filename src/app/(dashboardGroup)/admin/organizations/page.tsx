"use client";

import { AdminShell } from "@/components/admin/admin-shell";
import { SuperAdminGuard } from "@/components/admin/super-admin-guard";
import { listAdminOrganizations, updateAdminOrganizationStatus } from "@/app/(dashboardGroup)/_actions/complaint-actions";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function AdminOrganizationsPage() {
  const [organizations, setOrganizations] = useState<Array<Record<string, unknown>>>([]);
  const [savingOrganizationId, setSavingOrganizationId] = useState<string | null>(null);
  useEffect(() => { listAdminOrganizations().then((response) => setOrganizations(response.data.organizations)).catch((reason) => toast.error(reason instanceof Error ? reason.message : "Unable to load organizations.")); }, []);
  const changeStatus = async (organizationId: string, status: "ACTIVE" | "SUSPENDED" | "DEACTIVATED") => {
    setSavingOrganizationId(organizationId);
    try {
      const response = await updateAdminOrganizationStatus(organizationId, status);
      setOrganizations((current) => current.map((organization) => organization.id === organizationId ? { ...organization, ...response.data.organization } : organization));
      toast.success("Organization status updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update organization status.");
    } finally {
      setSavingOrganizationId(null);
    }
  };
  return <SuperAdminGuard><AdminShell description="Review organization health and status." title="Organizations"><div className="rounded-3xl border border-slate-200 bg-white p-6"><div className="divide-y divide-slate-100">{organizations.map((organization) => <div className="flex flex-wrap items-center justify-between gap-3 py-4" key={String(organization.id)}><div><p className="font-semibold">{String(organization.name)}</p><p className="text-sm text-slate-500">{String(organization.email)}</p></div><div className="flex items-center gap-3"><span className="text-xs font-semibold text-slate-500">{String(organization.status)} · {String(organization.plan)}</span><select aria-label={`Set status for ${String(organization.name)}`} className="rounded-lg border border-slate-200 px-2 py-2 text-xs" disabled={savingOrganizationId === String(organization.id)} onChange={(event) => void changeStatus(String(organization.id), event.target.value as "ACTIVE" | "SUSPENDED" | "DEACTIVATED")} value={String(organization.status)}><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option><option value="DEACTIVATED">Deactivated</option></select></div></div>)}</div></div></AdminShell></SuperAdminGuard>;
}
