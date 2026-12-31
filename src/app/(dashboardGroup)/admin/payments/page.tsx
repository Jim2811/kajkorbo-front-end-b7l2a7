"use client";

import {
  listAdminPayments,
  updateAdminPaymentStatus,
} from "@/app/(dashboardGroup)/_actions/complaint-actions";
import { AdminShell } from "@/components/admin/admin-shell";
import { SuperAdminGuard } from "@/components/admin/super-admin-guard";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type AdminPayment = Awaited<ReturnType<typeof listAdminPayments>>["data"]["payments"][number];

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [updatingPaymentId, setUpdatingPaymentId] = useState<string | null>(null);

  async function verifyPayment(paymentId: string) {
    setUpdatingPaymentId(paymentId);
    try {
      const response = await updateAdminPaymentStatus(paymentId);
      setPayments((currentPayments) =>
        currentPayments.map((payment) =>
          payment.id === paymentId
            ? { ...payment, status: response.data.payment.status }
            : payment,
        ),
      );
      toast.success("Stripe confirmed the payment.");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Unable to verify payment.");
    } finally {
      setUpdatingPaymentId(null);
    }
  }

  useEffect(() => {
    listAdminPayments()
      .then((response) => setPayments(response.data.payments))
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : "Unable to load payments."),
      );
  }, []);

  return (
    <SuperAdminGuard>
      <AdminShell description="Review Stripe payment records from the platform." title="Payments">
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          {payments.length ? (
            <div className="divide-y divide-slate-100">
              {payments.map((payment) => (
                <article className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between" key={payment.id}>
                  <div>
                    <p className="font-semibold text-slate-950">{payment.organization?.name ?? payment.organization?.id ?? "Organization"}</p>
                    <p className="mt-1 text-xs text-slate-500">{payment.id} · {new Date(payment.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-slate-900">{(payment.amount / 100).toLocaleString(undefined, { style: "currency", currency: payment.currency })}</span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{payment.status}</span>
                    {payment.status === "PENDING" && (
                      <Button
                        disabled={updatingPaymentId !== null}
                        onClick={() => verifyPayment(payment.id)}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        {updatingPaymentId === payment.id ? "Verifying..." : "Verify payment"}
                      </Button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">No payment records found.</p>
          )}
        </section>
      </AdminShell>
    </SuperAdminGuard>
  );
}
