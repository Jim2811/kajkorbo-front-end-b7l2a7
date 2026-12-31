"use client";

import { AdminShell } from "@/components/admin/admin-shell";
import { SuperAdminGuard } from "@/components/admin/super-admin-guard";
import { listAdminUsers, updateAdminUserStatus } from "@/app/(dashboardGroup)/_actions/complaint-actions";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<Array<Record<string, unknown>>>([]);
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  useEffect(() => { listAdminUsers().then((response) => setUsers(response.data.users)).catch((reason) => toast.error(reason instanceof Error ? reason.message : "Unable to load users.")); }, []);
  const changeStatus = async (userId: string, status: "ACTIVE" | "BANNED" | "DEACTIVATED") => {
    const bannedReason = status === "BANNED" ? window.prompt("Enter the reason for this ban")?.trim() : undefined;
    if (status === "BANNED" && !bannedReason) return;
    setSavingUserId(userId);
    try {
      const response = await updateAdminUserStatus(userId, { status, ...(bannedReason ? { bannedReason } : {}) });
      setUsers((current) => current.map((user) => user.id === userId ? { ...user, ...response.data.user } : user));
      toast.success("Account status updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update account status.");
    } finally {
      setSavingUserId(null);
    }
  };
  return <SuperAdminGuard><AdminShell description="Review account identity and status." title="Users"><div className="rounded-3xl border border-slate-200 bg-white p-6"><div className="divide-y divide-slate-100">{users.map((user) => <div className="flex flex-wrap items-center justify-between gap-3 py-4" key={String(user.id)}><div><p className="font-semibold">{String(user.name)}</p><p className="text-sm text-slate-500">{String(user.email)}</p></div><div className="flex items-center gap-3"><span className="text-xs font-semibold text-slate-500">{String(user.status)} · {String(user.role)}</span><select aria-label={`Set status for ${String(user.name)}`} className="rounded-lg border border-slate-200 px-2 py-2 text-xs" disabled={savingUserId === String(user.id)} onChange={(event) => void changeStatus(String(user.id), event.target.value as "ACTIVE" | "BANNED" | "DEACTIVATED")} value={String(user.status)}><option value="ACTIVE">Active</option><option value="BANNED">Banned</option><option value="DEACTIVATED">Deactivated</option></select></div></div>)}</div></div></AdminShell></SuperAdminGuard>;
}
