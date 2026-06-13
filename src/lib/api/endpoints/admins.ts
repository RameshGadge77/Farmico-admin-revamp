import { z } from "zod";

import { apiClient } from "@/lib/api/client";
import {
  ADMIN_LIST_PARAMS,
  mutationResponseSchema,
  parseApiList,
} from "@/lib/api/schemas";

export const adminRecordSchema = z
  .preprocess((value) => {
    if (value && typeof value === "object") {
      const record = value as { id?: unknown; _id?: unknown };
      return { ...record, id: record.id ?? record._id };
    }
    return value;
  }, z.object({
    id: z.union([z.string(), z.number()]).transform(String),
    _id: z.union([z.string(), z.number()]).transform(String).optional(),
    name: z.string().catch("Unnamed admin"),
    email: z.string().catch(""),
    role: z.enum(["admin", "superadmin"]).catch("admin"),
    status: z.enum(["active", "inactive"]).catch("active"),
  }).passthrough());

export const adminInputSchema = z.object({
  name: z.string().min(2, "Name is required."),
  email: z.email("Enter a valid email."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .optional()
    .or(z.literal("")),
  role: z.enum(["admin", "superadmin"]).default("admin"),
  status: z.enum(["active", "inactive"]).default("active"),
});

export type AdminRecord = z.infer<typeof adminRecordSchema>;
export type AdminInput = z.infer<typeof adminInputSchema>;

export const adminsEndpoint = {
  async list() {
    const response = await apiClient.get<unknown>("/auth/admins", {
      params: ADMIN_LIST_PARAMS,
    });
    return parseApiList(adminRecordSchema, response);
  },
  async create(payload: AdminInput) {
    const response = await apiClient.post<unknown, AdminInput>("/auth/admin", payload);
    return mutationResponseSchema.passthrough().parse(response);
  },
  async update(id: string, payload: Partial<AdminInput>) {
    const { password, ...rest } = payload;
    const body = password ? payload : rest;
    const response = await apiClient.put<unknown, typeof body>(
      `/auth/admin/${encodeURIComponent(id)}`,
      body,
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async remove(id: string) {
    const response = await apiClient.delete<unknown>(
      `/auth/admin/${encodeURIComponent(id)}`,
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
};
