"use client";

import Image from "next/image";
import Link from "next/link";
import { getNavigationForRole } from "@/app/(dashboardGroup)/_config/dashboard-navigation";
import { useAuthStore } from "@/stores/auth-store";
import { logout } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { LoaderCircle } from "lucide-react";

export default function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const links = getNavigationForRole(user?.role);
  const onLogout = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await logout();
      toast.success("You have signed out.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to sign out.");
    } finally {
      setUser(null);
      router.push("/");
      router.refresh();
      setIsSigningOut(false);
    }
  };
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-18 max-w-7xl items-center gap-8 px-5 sm:px-8">
          <Link className="flex shrink-0 items-center gap-2 text-xl font-bold tracking-[-0.04em] text-slate-950" href="/">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-950 text-xs font-black text-lime-300">K</span>
            kajkorbo<span className="text-lime-600">.</span>
          </Link>
          <nav className="hidden flex-1 items-center gap-1 overflow-x-auto md:flex" aria-label="Dashboard navigation">
            {links.map((item) => (
              <Link className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950" href={item.href} key={item.href}>
                {item.label}
              </Link>
            ))}
          </nav>
          {user ? (
            <div className="ml-auto flex min-w-0 items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="max-w-36 truncate text-sm font-semibold text-slate-950">{user.name}</p>
                <p className="text-xs text-slate-500">{user.role.replaceAll("_", " ")}</p>
              </div>
              <Link
                aria-label="View my profile"
                className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-lime-200 text-sm font-bold text-lime-950"
                href="/dashboard/profile"
              >
                {user.avatar ? (
                  <Image
                    alt=""
                    className="object-cover"
                    fill
                    sizes="36px"
                    src={user.avatar}
                    unoptimized
                  />
                ) : (
                  user.name.slice(0, 1).toUpperCase()
                )}
              </Link>
              <button
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-slate-400 hover:text-slate-950"
                disabled={isSigningOut}
                onClick={onLogout}
                type="button"
              >
                {isSigningOut ? (
                  <span className="inline-flex items-center gap-1.5">
                    <LoaderCircle aria-hidden="true" className="animate-spin" size={14} />
                    Signing out...
                  </span>
                ) : "Sign out"}
              </button>
            </div>
          ) : null}
        </div>
      </header>
      {children}
    </div>
  );
}
