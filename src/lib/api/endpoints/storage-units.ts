import { z } from "zod";

import { apiClient } from "@/lib/api/client";
import {
  ADMIN_LIST_PARAMS,
  mutationResponseSchema,
  parseApiList,
} from "@/lib/api/schemas";

export const storageUnitSchema = z
  .preprocess((value) => {
    if (value && typeof value === "object") {
      const record = value as { id?: unknown; _id?: unknown };
      return { ...record, id: record.id ?? record._id };
    }
    return value;
  }, z.object({
    id: z.union([z.string(), z.number()]).transform(String),
    _id: z.union([z.string(), z.number()]).transform(String).optional(),
    storeId: z.string().optional().catch(undefined),
    type: z.enum(["warehouse", "cold_storage"]).catch("warehouse"),
    address: z
      .object({
        line1: z.string().optional(),
        line2: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        country: z.string().optional(),
        postalCode: z.string().optional(),
      })
      .passthrough()
      .catch({}),
    capacity: z
      .object({
        unit: z.enum(["kg", "liters", "cubic_meters", "units"]).optional(),
        total: z.number().optional(),
      })
      .passthrough()
      .catch({}),
  }).passthrough())
  .transform((value) => ({
    ...value,
    name: value.storeId ?? `${value.type} ${value.address.city ?? ""}`.trim(),
    location: [value.address.city, value.address.state, value.address.country]
      .filter(Boolean)
      .join(", "),
  }));

export const storageUnitInputSchema = z.object({
  storeId: z.string().optional(),
  type: z.enum(["warehouse", "cold_storage"]),
  line1: z.string().min(1, "Address line 1 is required."),
  line2: z.string().optional(),
  city: z.string().min(1, "City is required."),
  state: z.string().optional(),
  country: z.string().min(1, "Country is required."),
  postalCode: z.string().optional(),
  capacityUnit: z.enum(["kg", "liters", "cubic_meters", "units"]).default("units"),
  capacityTotal: z.coerce.number().positive("Capacity must be greater than zero."),
});

export type StorageUnit = z.infer<typeof storageUnitSchema>;
export type StorageUnitInput = z.infer<typeof storageUnitInputSchema>;

function toStorageUnitDto(payload: Partial<StorageUnitInput>) {
  const {
    line1,
    line2,
    city,
    state,
    country,
    postalCode,
    capacityUnit,
    capacityTotal,
    ...rest
  } = payload;

  return {
    ...rest,
    address: {
      line1,
      ...(line2 ? { line2 } : {}),
      city,
      ...(state ? { state } : {}),
      country,
      ...(postalCode ? { postalCode } : {}),
    },
    capacity: {
      unit: capacityUnit ?? "units",
      total: capacityTotal,
    },
  };
}

export const storageUnitsEndpoint = {
  async list() {
    const response = await apiClient.get<unknown>("/storage-units", {
      params: ADMIN_LIST_PARAMS,
    });
    return parseApiList(storageUnitSchema, response);
  },
  async create(payload: StorageUnitInput) {
    const response = await apiClient.post<unknown, ReturnType<typeof toStorageUnitDto>>(
      "/storage-units",
      toStorageUnitDto(payload),
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async update(id: string, payload: Partial<StorageUnitInput>) {
    const response = await apiClient.put<unknown, ReturnType<typeof toStorageUnitDto>>(
      `/storage-units/${encodeURIComponent(id)}`,
      toStorageUnitDto(payload),
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async remove(id: string) {
    const response = await apiClient.delete<unknown>(
      `/storage-units/${encodeURIComponent(id)}`,
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
};
