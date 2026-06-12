import { z } from "zod";

import { apiClient } from "@/lib/api/client";

export const dashboardSummarySchema = z
  .object({
    users: z.number().optional().catch(undefined),
    totalUsers: z.number().optional().catch(undefined),
    activeUsers: z.number().catch(0),
    pendingUsers: z.number().optional().catch(undefined),
    products: z.number().optional().catch(undefined),
    activeProducts: z.number().optional().catch(undefined),
    totalProducts: z.number().optional().catch(undefined),
    commodities: z.number().optional().catch(undefined),
    activeCommodities: z.number().optional().catch(undefined),
    totalCommodities: z.number().optional().catch(undefined),
    pendingApprovals: z.number().catch(0),
    pendingListings: z.number().optional().catch(undefined),
  })
  .partial()
  .transform((value) => ({
    users: value.users ?? value.totalUsers ?? 0,
    activeUsers: value.activeUsers ?? 0,
    pendingUsers: value.pendingUsers ?? value.pendingApprovals ?? 0,
    products: value.products ?? value.activeProducts ?? value.totalProducts ?? 0,
    commodities:
      value.commodities ?? value.activeCommodities ?? value.totalCommodities ?? 0,
    pendingApprovals: value.pendingApprovals ?? value.pendingListings ?? 0,
  }));

export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;

export async function getDashboardSummary() {
  const response = await apiClient.get<unknown>("/dashboard/summary");
  return dashboardSummarySchema.parse(response);
}
