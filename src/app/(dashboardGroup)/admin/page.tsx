"use client";

import { getAdminDashboard } from "@/app/(dashboardGroup)/_actions/complaint-actions";
import { AdminShell } from "@/components/admin/admin-shell";
import { SuperAdminGuard } from "@/components/admin/super-admin-guard";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState<Record<string, unknown> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    setIsLoading(true);
    setHasLoadError(false);
    getAdminDashboard()
      .then((response) => setDashboard(response.data.dashboard))
      .catch((reason: unknown) => {
        setHasLoadError(true);
        toast.error(reason instanceof Error ? reason.message : "Unable to load dashboard.");
      })
      .finally(() => setIsLoading(false));
  }, [retryKey]);

  const metrics = dashboard
    ? Object.entries(dashboard).filter((entry): entry is [string, number] => typeof entry[1] === "number").slice(0, 6)
    : [];

  return (
    <SuperAdminGuard>
      <AdminShell description="Monitor platform health and move quickly on moderation work." title="Admin dashboard">
        {hasLoadError ? (
          <div className="mb-5 rounded-xl bg-white p-4 text-sm text-slate-600">
            Dashboard data is unavailable.{" "}
            <button className="font-semibold underline" onClick={() => setRetryKey((value) => value + 1)} type="button">
              Try again
            </button>
          </div>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.length ? metrics.map(([label, value]) => (
            <div className="rounded-2xl border border-slate-200 bg-white p-5" key={label}>
              <p className="text-sm text-slate-500">{label.replaceAll(/([A-Z])/g, " $1")}</p>
              <p className="mt-2 text-3xl font-semibold text-slate-950">{value}</p>
            </div>
          )) : isLoading ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">Loading dashboard metrics...</div>
          ) : null}
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <Link className="rounded-2xl bg-slate-950 p-5 font-semibold text-white" href="/admin/complaints">Moderate complaints →</Link>
          <Link className="rounded-2xl border border-slate-200 bg-white p-5 font-semibold text-slate-950" href="/admin/users">Review users →</Link>
          <Link className="rounded-2xl border border-slate-200 bg-white p-5 font-semibold text-slate-950" href="/admin/organizations">Review organizations →</Link>
        </div>
      </AdminShell>
    </SuperAdminGuard>
  );
}
