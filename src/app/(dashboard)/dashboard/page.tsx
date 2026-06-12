"use client";

import { useQuery } from "@tanstack/react-query";
import { Boxes, ClipboardCheck, Package, Users } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getDashboardSummary } from "@/lib/api/endpoints/dashboard";
import { queryKeys } from "@/lib/queries/keys";

const statConfig = [
  {
    label: "Users",
    key: "users" as const,
    detail: "Total platform accounts",
    icon: Users,
  },
  {
    label: "Products",
    key: "products" as const,
    detail: "Catalog products available to manage",
    icon: Package,
  },
  {
    label: "Commodities",
    key: "commodities" as const,
    detail: "Commodity master records",
    icon: Boxes,
  },
  {
    label: "Pending users",
    key: "pendingUsers" as const,
    detail: "Accounts waiting for admin review",
    icon: ClipboardCheck,
  },
];

export default function DashboardPage() {
  const { data, isError, isLoading, error } = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: getDashboardSummary,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-muted">Farmico Admin</p>
        <h1 className="text-2xl font-semibold tracking-normal text-foreground">
          Dashboard
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-muted">
          Monitor operational totals and move into the route-specific workflows.
        </p>
      </div>

      {isError ? (
        <div className="rounded-md border border-dashed border-danger bg-surface px-4 py-6 text-sm text-danger">
          {error instanceof Error ? error.message : "Unable to load dashboard summary."}
        </div>
      ) : null}

      <section
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Dashboard summary"
      >
        {statConfig.map((stat) => {
          const Icon = stat.icon;
          const value = isLoading ? "..." : String(data?.[stat.key] ?? 0);

          return (
            <Card key={stat.label} className="bg-surface">
              <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
                <div className="space-y-1">
                  <CardDescription>{stat.label}</CardDescription>
                  <CardTitle className="text-3xl">{value}</CardTitle>
                </div>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-muted text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted">{stat.detail}</p>
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
