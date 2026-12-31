import Link from "next/link";

export function AuthShell({
  title,
  description,
  children,
  footer,
}: Readonly<{
  title: string;
  description: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}>) {
  return (
    <main className="grid min-h-screen bg-slate-950 lg:grid-cols-[minmax(0,0.78fr)_minmax(480px,1.22fr)]">
      <aside className="hidden overflow-hidden bg-[radial-gradient(circle_at_25%_20%,#d9f99d,transparent_30%),linear-gradient(145deg,#ecfccb,#f8fafc)] p-12 lg:flex lg:flex-col lg:justify-between">
        <Link className="flex items-center gap-2.5 text-xl font-bold tracking-[-0.04em] text-slate-950" href="/">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 text-sm font-black text-lime-300">K</span>
          kajkorbo<span className="text-lime-600">.</span>
        </Link>
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-lime-800">One shared workspace</p>
          <h2 className="mt-5 max-w-md text-5xl font-semibold leading-[1.05] tracking-[-0.05em] text-slate-950">
            Clear ownership. Better delivery.
          </h2>
          <p className="mt-6 max-w-md text-base leading-7 text-slate-700">
            Organize people, teams, tasks, capacity, and progress in a focused workspace.
          </p>
        </div>
        <p className="text-sm text-slate-600">Built for modern organizations</p>
      </aside>
      <div className="flex items-center justify-center bg-slate-50 px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link className="mx-auto flex w-fit items-center gap-2.5 text-xl font-bold tracking-[-0.04em] text-slate-950 lg:hidden" href="/">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-sm font-black text-lime-300">K</span>
            kajkorbo<span className="text-lime-600">.</span>
          </Link>
          <section className="mt-8 rounded-[2rem] border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/50 sm:p-8 lg:mt-0">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950">{title}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
            <div className="mt-7">{children}</div>
          </section>
          <div className="mt-5 text-center text-sm text-slate-600">{footer}</div>
        </div>
      </div>
    </main>
  );
}
