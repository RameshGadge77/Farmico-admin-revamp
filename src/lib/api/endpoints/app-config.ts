import { z } from "zod";

import { apiClient } from "@/lib/api/client";

const semverSchema = z
  .string()
  .regex(/^\d+\.\d+\.\d+$/, "Use semver format, e.g. 1.0.7");

export const appVersionConfigSchema = z
  .object({
    iosMinVersion: semverSchema,
    iosLatestVersion: semverSchema,
    iosStoreUrl: z.string(),
    iosTestflightMinVersion: semverSchema,
    iosTestflightLatestVersion: semverSchema,
    iosTestflightUrl: z.string(),
    androidMinVersion: semverSchema,
    androidLatestVersion: semverSchema,
    androidStoreUrl: z.string(),
    androidInternalMinVersion: semverSchema,
    androidInternalLatestVersion: semverSchema,
    updatedAt: z.string().optional(),
    updatedBy: z.string().optional(),
  })
  .passthrough();

export const updateAppVersionConfigSchema = z.object({
  iosMinVersion: semverSchema.optional(),
  iosLatestVersion: semverSchema.optional(),
  iosStoreUrl: z.union([z.url(), z.literal("")]).optional(),
  iosTestflightMinVersion: semverSchema.optional(),
  iosTestflightLatestVersion: semverSchema.optional(),
  iosTestflightUrl: z.union([z.url(), z.literal("")]).optional(),
  androidMinVersion: semverSchema.optional(),
  androidLatestVersion: semverSchema.optional(),
  androidStoreUrl: z.union([z.url(), z.literal("")]).optional(),
  androidInternalMinVersion: semverSchema.optional(),
  androidInternalLatestVersion: semverSchema.optional(),
});

export type AppVersionConfig = z.infer<typeof appVersionConfigSchema>;
export type UpdateAppVersionConfigInput = z.infer<
  typeof updateAppVersionConfigSchema
>;

export async function getAppVersionConfig() {
  const response = await apiClient.get<unknown>("/app/admin/versions");
  return appVersionConfigSchema.parse(response);
}

export async function updateAppVersionConfig(payload: UpdateAppVersionConfigInput) {
  const body = updateAppVersionConfigSchema.parse(payload);
  const response = await apiClient.patch<unknown, UpdateAppVersionConfigInput>(
    "/app/admin/versions",
    body,
  );
  return appVersionConfigSchema.parse(response);
}
