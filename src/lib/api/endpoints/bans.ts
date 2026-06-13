import { z } from "zod";

import { apiClient } from "@/lib/api/client";
import {
  ADMIN_LIST_PARAMS,
  mutationResponseSchema,
  parseApiList,
} from "@/lib/api/schemas";

import { userSchema } from "./users";

export const banSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform(String),
    targetType: z.enum(["user", "listing", "broker"]).catch("user"),
    target: z.string().catch(""),
    reason: z.string().catch(""),
    status: z.enum(["active", "expired"]).catch("active"),
  })
  .passthrough();

export const banInputSchema = z.object({
  targetType: z.enum(["user", "listing", "broker"]),
  target: z.string().min(1, "Target ID is required."),
  reason: z.string().min(3, "Reason is required."),
  status: z.enum(["active", "expired"]).default("active"),
});

export type BanRecord = z.infer<typeof banSchema>;
export type BanInput = z.infer<typeof banInputSchema>;

function banPath(targetType: BanInput["targetType"], target: string, action: "ban" | "unban") {
  const encodedTarget = encodeURIComponent(target);

  if (targetType === "listing") {
    return `/product-listings/${encodedTarget}/${action}`;
  }

  if (targetType === "broker") {
    return `/broker/admin/${encodedTarget}/${action}`;
  }

  return `/users/${encodedTarget}/${action}`;
}

export const bansEndpoint = {
  async list() {
    const response = await apiClient.get<unknown>("/users", {
      params: { ...ADMIN_LIST_PARAMS, status: "inactive" },
    });
    const bannedUsers = parseApiList(userSchema, response);

    return bannedUsers.map((user) =>
      banSchema.parse({
        id: user.id,
        targetType: "user",
        target: user.email || user.name || user.id,
        reason: user.rejectionReason ?? "User is inactive",
        status: "active",
      }),
    );
  },
  async create(payload: BanInput) {
    const response = await apiClient.post<unknown, { reason: string }>(
      banPath(payload.targetType, payload.target, "ban"),
      { reason: payload.reason },
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async update(id: string, payload: Partial<BanInput>) {
    const targetType = payload.targetType ?? "user";
    const target = payload.target ?? id;
    const action = payload.status === "expired" ? "unban" : "ban";
    const response = await apiClient.post<unknown, { reason?: string }>(
      banPath(targetType, target, action),
      action === "ban" ? { reason: payload.reason } : {},
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async remove(id: string) {
    const response = await apiClient.post<unknown>(banPath("user", id, "unban"));
    return mutationResponseSchema.passthrough().parse(response);
  },
};
