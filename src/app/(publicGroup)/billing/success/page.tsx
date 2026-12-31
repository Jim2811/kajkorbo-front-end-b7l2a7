import { CheckCircle2, ReceiptText } from "lucide-react";
import Link from "next/link";

export default function BillingSuccessPage() {
  return (
    <main className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-slate-50 px-5 py-16">
      <section className="w-full max-w-xl rounded-[2rem] border border-lime-200 bg-white p-8 text-center shadow-xl shadow-slate-200/50 sm:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-lime-100">
          <CheckCircle2 aria-hidden="true" className="text-lime-700" size={34} />
        </div>
        <p className="mt-7 text-xs font-bold uppercase tracking-[0.18em] text-lime-700">
          Payment complete
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
          Your capacity is on the way
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-slate-600">
          Stripe payment was successful. Your purchased team capacity will appear after the
          webhook confirms the checkout.
        </p>
        <div className="mt-7 grid grid-cols-2 gap-3">
          <Link
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            href="/dashboard/billing?checkout=success"
          >
            <ReceiptText aria-hidden="true" size={17} />
            View billing
          </Link>
          <Link
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400"
            href="/dashboard"
          >
            Dashboard
          </Link>
        </div>
      </section>
    </main>
  );
}
