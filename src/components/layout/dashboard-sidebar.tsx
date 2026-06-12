"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { dashboardNavGroups, type DashboardNavItem } from "./nav-items";

function isNavItemActive(pathname: string, item: DashboardNavItem) {
  if (item.href === "/dashboard") {
    return pathname === item.href;
  }

  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function DashboardSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 border-r border-border bg-surface lg:block">
      <div className="flex h-16 items-center border-b border-border px-5">
        <Link href="/dashboard" className="min-w-0">
          <span className="block text-sm font-semibold uppercase text-primary">
            Farmico
          </span>
          <span className="block truncate text-xs text-muted">Admin Console</span>
        </Link>
      </div>
      <nav className="flex flex-col gap-4 p-3" aria-label="Dashboard navigation">
        {dashboardNavGroups.map((group) => (
          <div key={group.label} className="space-y-1">
            <p className="px-3 py-1 text-xs font-semibold uppercase tracking-normal text-muted">
              {group.label}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = isNavItemActive(pathname, item);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-surface-muted hover:text-slate-950",
                    isActive &&
                      "bg-surface-muted text-slate-950",
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
