"use client";

import Link from "next/link";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/AuthProvider";
import { DashboardMobileNav } from "./dashboard-mobile-nav";

export function DashboardTopbar() {
  const { signOut } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <DashboardMobileNav />
        <div className="min-w-0">
          <Link href="/dashboard" className="text-sm font-semibold text-primary lg:hidden">
            Farmico Admin
          </Link>
          <p className="hidden truncate text-sm text-muted lg:block">
            Operations dashboard
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="hidden rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted sm:block">
          Admin session
        </div>
        <Button variant="outline" size="sm" onClick={signOut}>
          <LogOut aria-hidden="true" />
          Sign out
        </Button>
      </div>
    </header>
  );
}
