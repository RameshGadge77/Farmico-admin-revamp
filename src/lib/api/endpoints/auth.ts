import { z } from "zod";

import { apiClient } from "@/lib/api/client";

export const loginInputSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const adminUserSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform(String).optional(),
    _id: z.union([z.string(), z.number()]).transform(String).optional(),
    name: z.string().optional(),
    email: z.email().optional(),
    role: z.enum(["superadmin", "admin", "staff"]).catch("admin"),
  })
  .passthrough()
  .transform((value) => ({
    ...value,
    id: value.id ?? value._id ?? value.email ?? "admin",
  }));

export const loginResponseSchema = z
  .object({
    token: z.string().min(1).optional(),
    accessToken: z.string().min(1).optional(),
    payload: adminUserSchema.optional(),
    user: adminUserSchema.optional(),
  })
  .passthrough()
  .transform((value) => ({
    ...value,
    token: value.token ?? value.accessToken,
    user: value.user ?? value.payload,
  }))
  .refine((value) => Boolean(value.token), "Login response did not include a token.");

export type LoginInput = z.infer<typeof loginInputSchema>;
export type AdminUser = z.infer<typeof adminUserSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;

export async function loginAdmin(payload: LoginInput) {
  const response = await apiClient.post<unknown, LoginInput>("/auth/login", payload);
  return loginResponseSchema.parse(response);
}

export async function getCurrentAdmin() {
  const response = await apiClient.get<unknown>("/auth/me");
  return adminUserSchema.parse(response);
}
