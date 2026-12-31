import { CircleX } from "lucide-react";
import Link from "next/link";

export default function BillingCancelPage() {
  return (
    <main className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-slate-50 px-5 py-16">
      <section className="w-full max-w-xl rounded-[2rem] border border-amber-200 bg-white p-8 text-center shadow-xl shadow-slate-200/50 sm:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
          <CircleX aria-hidden="true" className="text-amber-700" size={34} />
        </div>
        <p className="mt-7 text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
          Checkout cancelled
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
          No capacity was added
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-slate-600">
          The Stripe checkout was cancelled. You can return to billing whenever you are ready.
        </p>
        <Link
          className="mt-7 inline-flex rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white"
          href="/dashboard/billing?checkout=cancelled"
        >
          Return to billing
        </Link>
      </section>
    </main>
  );
}
