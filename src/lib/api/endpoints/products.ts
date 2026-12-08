import { z } from "zod";

import { apiClient, axiosClient } from "@/lib/api/client";
import {
  ADMIN_LIST_PARAMS,
  mutationResponseSchema,
  parseApiList,
} from "@/lib/api/schemas";

export const productSchema = z
  .preprocess((value) => {
    if (value && typeof value === "object") {
      const record = value as { id?: unknown; _id?: unknown };
      return { ...record, id: record.id ?? record._id };
    }
    return value;
  }, z.object({
    id: z.union([z.string(), z.number()]).transform(String),
    _id: z.union([z.string(), z.number()]).transform(String).optional(),
    name: z.string().catch("Unnamed product"),
    description: z.string().optional().catch(undefined),
    origin: z.string().optional().catch(undefined),
    grossWeightPerUnit: z.number().optional().catch(undefined),
    apiPercent: z.number().optional().catch(undefined),
    commodity: z.unknown().optional(),
    packagingUnit: z.unknown().optional(),
    category: z.unknown().optional(),
    qualityType: z.unknown().optional(),
    lowestTradeableUnit: z.number().catch(1),
  }).passthrough());

export const productInputSchema = z.object({
  commodity: z.string().min(1, "Commodity ID is required."),
  packagingUnit: z.string().min(1, "Packaging unit attribute ID is required."),
  category: z.string().min(1, "Category attribute ID is required."),
  qualityType: z.string().min(1, "Quality type attribute ID is required."),
  lowestTradeableUnit: z.coerce.number().min(1, "Lowest tradeable unit is required."),
  description: z.string().optional(),
  origin: z
    .string()
    .trim()
    .min(1, "Origin is required."),
  grossWeightPerUnit: z.preprocess((value) => {
    if (value === "" || value === null || value === undefined) return undefined;
    const parsed = typeof value === "number" ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : value;
  }, z.number({
    error: "Gross weight per unit is required.",
  }).min(0, "Gross weight per unit must be 0 or greater.")),
  apiPercent: z.preprocess((value) => {
    if (value === "" || value === null || value === undefined) return undefined;
    const parsed = typeof value === "number" ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }, z.number().min(0).max(100).optional()),
});

export const skuSchema = z
  .preprocess((value) => {
    if (value && typeof value === "object") {
      const record = value as { id?: unknown; _id?: unknown };
      return { ...record, id: record.id ?? record._id };
    }
    return value;
  }, z.object({
    id: z.union([z.string(), z.number()]).transform(String),
    _id: z.union([z.string(), z.number()]).transform(String).optional(),
    skuId: z.string().catch(""),
    receiptId: z.string().catch(""),
    productId: z.unknown().optional(),
    storageUnit: z.unknown().optional(),
    brandName: z.string().optional().catch(undefined),
    partyName: z.string().optional().catch(undefined),
    bestBefore: z.string().optional().catch(undefined),
    status: z.string().catch("active"),
  }).passthrough())
  .transform((value) => ({
    ...value,
    sku: value.skuId,
    product: typeof value.productId === "object" && value.productId
      ? String((value.productId as { name?: unknown }).name ?? "")
      : String(value.productId ?? ""),
    unit: typeof value.storageUnit === "object" && value.storageUnit
      ? String(
          (value.storageUnit as { storeId?: unknown; name?: unknown }).name ??
            (value.storageUnit as { storeId?: unknown }).storeId ??
            (value.storageUnit as { address?: { city?: unknown } }).address?.city ??
            "",
        )
      : String(value.storageUnit ?? ""),
  }));

export const skuInputSchema = z.object({
  receiptId: z.string().min(1, "Lot No. is required."),
  productId: z.string().min(1, "Product ID is required."),
  storageUnit: z.string().min(1, "Storage unit ID is required."),
  bestBefore: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid expiry date.")
    .optional()
    .or(z.literal("")),
  brandName: z.string().optional(),
  partyName: z.string().optional(),
});

export const skuBulkUploadResponseSchema = z.object({
  totalProcessed: z.number().catch(0),
  successful: z.number().catch(0),
  failed: z.number().catch(0),
  skipped: z.number().catch(0),
  dryRun: z.boolean().optional().catch(undefined),
  errors: z
    .array(
      z.object({
        row: z.number().optional(),
        receiptId: z.string().optional(),
        productName: z.string().optional(),
        partyName: z.string().optional(),
        brandName: z.string().optional(),
        error: z.string().optional(),
      }),
    )
    .catch([]),
  unmatchedProducts: z
    .array(
      z.object({
        productName: z.string().catch(""),
        commodityHint: z.string().optional(),
        packQty: z.number().optional(),
        packType: z.string().optional(),
        qualityHint: z.string().optional(),
        skuRowCount: z.number().catch(0),
        error: z.string().catch(""),
        sampleReceiptIds: z.array(z.string()).catch([]),
      }),
    )
    .catch([]),
  notCreatedSKUs: z
    .array(
      z.object({
        row: z.number().optional(),
        receiptId: z.string().optional(),
        partyName: z.string().optional(),
        brandName: z.string().optional(),
        productName: z.string().optional(),
        reason: z.string().catch(""),
      }),
    )
    .catch([]),
  skippedSKUs: z
    .array(
      z.object({
        row: z.number().optional(),
        receiptId: z.string().optional(),
        partyName: z.string().optional(),
        brandName: z.string().optional(),
        productName: z.string().optional(),
        reason: z.string().catch(""),
      }),
    )
    .catch([]),
  createdSKUs: z
    .array(
      z
        .object({
          skuId: z.string().optional(),
          receiptId: z.string().optional(),
          productId: z.string().optional(),
          storageUnit: z.string().optional(),
          partyName: z.string().optional(),
          brandName: z.string().optional(),
        })
        .passthrough(),
    )
    .catch([]),
});

export type SkuBulkUploadResponse = z.infer<typeof skuBulkUploadResponseSchema>;

export type Product = z.infer<typeof productSchema>;
export type ProductInput = z.infer<typeof productInputSchema>;
export type Sku = z.infer<typeof skuSchema>;
export type SkuInput = z.infer<typeof skuInputSchema>;

function toProductDto(payload: Partial<ProductInput>) {
  const {
    origin,
    grossWeightPerUnit,
    apiPercent,
    description,
    ...rest
  } = payload;

  return {
    ...rest,
    ...(description === "" || description == null
      ? {}
      : { description }),
    ...(origin !== undefined ? { origin } : {}),
    ...(grossWeightPerUnit !== undefined ? { grossWeightPerUnit } : {}),
    ...(apiPercent != null ? { apiPercent } : {}),
  };
}

function toSkuDto(payload: Partial<SkuInput>) {
  const { bestBefore, ...rest } = payload;

  return {
    ...rest,
    ...(bestBefore === ""
      ? { bestBefore: undefined }
      : bestBefore
        ? { bestBefore }
        : {}),
  };
}

export const productsEndpoint = {
  async list() {
    const response = await apiClient.get<unknown>("/products", {
      params: ADMIN_LIST_PARAMS,
    });
    return parseApiList(productSchema, response);
  },
  async create(payload: ProductInput) {
    const response = await apiClient.post<unknown, ReturnType<typeof toProductDto>>(
      "/products",
      toProductDto(payload),
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async update(id: string, payload: Partial<ProductInput>) {
    const response = await apiClient.put<unknown, ReturnType<typeof toProductDto>>(
      `/products/${encodeURIComponent(id)}`,
      toProductDto(payload),
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async remove(id: string) {
    const response = await apiClient.delete<unknown>(`/products/${encodeURIComponent(id)}`);
    return mutationResponseSchema.passthrough().parse(response);
  },
};

export const skusEndpoint = {
  async list() {
    const response = await apiClient.get<unknown>("/products/admin/skus", {
      params: ADMIN_LIST_PARAMS,
    });
    return parseApiList(skuSchema, response);
  },
  async create(payload: SkuInput) {
    const response = await apiClient.post<unknown, ReturnType<typeof toSkuDto>>(
      "/products/admin/create-sku",
      toSkuDto(payload),
    );
    return mutationResponseSchema.parse(response);
  },
  async update(id: string, payload: Partial<SkuInput>) {
    const response = await apiClient.put<unknown, ReturnType<typeof toSkuDto>>(
      `/products/admin/skus/${encodeURIComponent(id)}`,
      toSkuDto(payload),
    );
    return mutationResponseSchema.parse(response);
  },
  async remove(id: string) {
    const response = await apiClient.delete<unknown>(
      `/products/admin/skus/${encodeURIComponent(id)}`,
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async bulkUpload(file: File, options?: { dryRun?: boolean }) {
    const formData = new FormData();
    formData.append("csvFile", file);
    const response = await axiosClient.post<unknown>(
      "/products/admin/skus/bulk-upload",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 5 * 60 * 1000,
        params: options?.dryRun ? { dryRun: true } : undefined,
      },
    );
    return skuBulkUploadResponseSchema.parse(response.data);
  },
};
