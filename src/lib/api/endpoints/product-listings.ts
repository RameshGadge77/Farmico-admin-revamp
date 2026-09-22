import { z } from "zod";

import { apiClient } from "@/lib/api/client";
import { mutationResponseSchema, parseApiList } from "@/lib/api/schemas";

type Reference = {
  _id?: unknown;
  id?: unknown;
  name?: unknown;
  email?: unknown;
  value?: unknown;
  commodity?: unknown;
  category?: unknown;
  qualityType?: unknown;
  packagingUnit?: unknown;
  address?: {
    line1?: unknown;
    city?: unknown;
    state?: unknown;
    country?: unknown;
  };
};

function normalizeMongoId(value: unknown) {
  if (value && typeof value === "object") {
    const record = value as { id?: unknown; _id?: unknown };
    return { ...record, id: record.id ?? record._id };
  }
  return value;
}

function getReference(value: unknown) {
  return value && typeof value === "object" ? (value as Reference) : undefined;
}

function getReferenceName(value: unknown) {
  const reference = getReference(value);
  return String(reference?.name ?? reference?.value ?? reference?.id ?? reference?._id ?? value ?? "");
}

function getPersonName(value: unknown) {
  const reference = getReference(value);
  return [reference?.name, reference?.email].filter(Boolean).join(" - ") || getReferenceName(value);
}

function getProductName(value: unknown) {
  const product = getReference(value);
  if (!product) {
    return String(value ?? "");
  }

  const attributes = [
    getReferenceName(product.commodity),
    getReferenceName(product.category),
    getReferenceName(product.packagingUnit),
    getReferenceName(product.qualityType),
  ].filter(Boolean);

  return [product.name, attributes.join(" / ")].filter(Boolean).join(" - ");
}

function getStorageName(value: unknown) {
  const storage = getReference(value);
  if (!storage) {
    return String(value ?? "");
  }

  const address = [storage.address?.line1, storage.address?.city].filter(Boolean).join(", ");
  return address || getReferenceName(value);
}

function dateOnly(value: unknown) {
  if (!value) {
    return "";
  }

  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().slice(0, 10);
}

function formatDate(value: unknown) {
  const dateValue = dateOnly(value);
  if (!dateValue) {
    return "";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${dateValue}T00:00:00`));
}

export const productListingSchema = z
  .preprocess(
    normalizeMongoId,
    z
      .object({
        id: z.union([z.string(), z.number()]).transform(String),
        _id: z.union([z.string(), z.number()]).transform(String).optional(),
        productId: z.unknown().optional(),
        seller: z.unknown().optional(),
        receiptId: z.unknown().optional(),
        skuId: z.string().catch(""),
        storageUnit: z.unknown().optional(),
        originalQuantity: z.number().catch(0),
        availableUnits: z.number().catch(0),
        listedQuantity: z.number().catch(0),
        soldQuantity: z.number().catch(0),
        description: z.string().optional().catch(undefined),
        status: z.string().catch("inactive"),
        approvalStage: z.string().catch("pending_stage1"),
        approvalStatus: z.string().optional().catch(undefined),
        bestBefore: z.string().optional().catch(undefined),
        images: z.array(z.string()).optional().catch([]),
        videos: z.array(z.string()).optional().catch([]),
        documents: z.array(z.string()).optional().catch([]),
        media: z
          .object({
            images: z.array(z.string()).optional().catch([]),
            videos: z.array(z.string()).optional().catch([]),
            documents: z.array(z.string()).optional().catch([]),
          })
          .optional()
          .catch(undefined),
        stage1RejectionReason: z.string().optional().catch(undefined),
        stage2RejectionReason: z.string().optional().catch(undefined),
        qualityScore: z.number().optional().catch(undefined),
        qualityGrade: z.string().optional().catch(undefined),
        qualityPass: z.boolean().optional().catch(undefined),
        benchmarkConfidence: z.number().optional().catch(undefined),
        lastQualityTestedAt: z.string().optional().catch(undefined),
        origin: z.string().optional().catch(undefined),
        grossWeightPerUnit: z.number().optional().catch(undefined),
        storageType: z.enum(["farmico_partner", "external"]).optional().catch(undefined),
        externalStorage: z
          .object({
            name: z.string().optional().catch(undefined),
            address: z.string().optional().catch(undefined),
            contact: z.string().optional().catch(undefined),
            receiptImageUrl: z.string().optional().catch(undefined),
            brandName: z.string().optional().catch(undefined),
          })
          .optional()
          .catch(undefined),
        cropSeason: z.any().optional().catch(undefined),
        moisturePercentage: z.any().optional().catch(undefined),
        brokenDamagedPercentage: z.any().optional().catch(undefined),
        kernelInShell: z.any().optional().catch(undefined),
        sizeCount: z.any().optional().catch(undefined),
        foreignMaterialPercentage: z.any().optional().catch(undefined),
        applicableLotAttributes: z.array(z.any()).optional().catch(undefined),
        createdAt: z.string().optional().catch(undefined),
      })
      .passthrough(),
  )
  .transform((listing) => ({
    ...listing,
    productName: getProductName(listing.productId),
    sellerName: getPersonName(listing.seller),
    storageName: getStorageName(listing.storageUnit),
    receiptLabel: getReferenceName(listing.receiptId),
    bestBeforeInput: dateOnly(listing.bestBefore),
    bestBeforeLabel: formatDate(listing.bestBefore),
    createdAtLabel: formatDate(listing.createdAt),
    images: listing.media?.images ?? listing.images ?? [],
    videos: listing.media?.videos ?? listing.videos ?? [],
    documents: (() => {
      const docs = listing.media?.documents ?? listing.documents ?? [];
      const receiptUrl = listing.externalStorage?.receiptImageUrl;
      if (!receiptUrl) return docs;
      return docs.filter((url) => url !== receiptUrl);
    })(),
  }));

export const listingUpdateSchema = z.object({
  availableUnits: z.coerce.number().min(0).optional(),
  listedQuantity: z.coerce.number().min(0).optional(),
  description: z.string().optional(),
  status: z.enum(["active", "inactive", "fully_listed"]).optional(),
  bestBefore: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid expiry date.")
    .optional()
    .or(z.literal("")),
});

export const verifyLotAttributesSchema = z.object({
  attributes: z
    .array(
      z.object({
        key: z.enum([
          "cropSeason",
          "moisturePercentage",
          "brokenDamagedPercentage",
          "kernelInShell",
          "sizeCount",
          "foreignMaterialPercentage",
        ]),
        value: z.union([z.string(), z.number()]),
        status: z
          .enum(["FARMICO_VERIFIED", "AI_QUALITY_VERIFIED"])
          .optional(),
        note: z.string().optional(),
      }),
    )
    .min(1),
});

export const updateLotAttributesSchema = z.object({
  cropSeason: z.string().optional(),
  moisturePercentage: z.number().optional(),
  brokenDamagedPercentage: z.number().optional(),
  kernelInShell: z.enum(["KERNEL", "IN_SHELL"]).optional(),
  sizeCount: z.string().optional(),
  foreignMaterialPercentage: z.number().optional(),
});

export type ProductListing = z.infer<typeof productListingSchema>;
export type ListingUpdateInput = z.infer<typeof listingUpdateSchema>;
export type VerifyLotAttributesInput = z.infer<typeof verifyLotAttributesSchema>;
export type UpdateLotAttributesInput = z.infer<typeof updateLotAttributesSchema>;
export type PendingListingStage = "pending_stage1" | "pending_stage2";

function toListingUpdateDto(payload: Partial<ListingUpdateInput>) {
  const { bestBefore, ...rest } = payload;
  return {
    ...rest,
    ...(bestBefore ? { bestBefore } : {}),
  };
}

export const productListingsEndpoint = {
  async listV2(params?: { limit?: number }) {
    const response = await apiClient.get<unknown>("/product-listings/v2", {
      params,
    });
    return parseApiList(productListingSchema, response);
  },
  async listByProduct(productId: string) {
    const response = await apiClient.get<unknown>(
      `/product-listings/product/${encodeURIComponent(productId)}`,
    );
    return parseApiList(productListingSchema, response);
  },
  async listPending(stage: PendingListingStage) {
    const response = await apiClient.get<unknown>("/product-listings/admin/pending", {
      params: { stage },
    });
    return parseApiList(productListingSchema, response);
  },
  async update(id: string, payload: Partial<ListingUpdateInput>) {
    const response = await apiClient.patch<unknown, ReturnType<typeof toListingUpdateDto>>(
      `/product-listings/${encodeURIComponent(id)}`,
      toListingUpdateDto(payload),
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async updateLotAttributes(id: string, payload: UpdateLotAttributesInput) {
    const response = await apiClient.patch<unknown, UpdateLotAttributesInput>(
      `/product-listings/${encodeURIComponent(id)}/lot-attributes`,
      payload,
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async verifyLotAttributes(id: string, payload: VerifyLotAttributesInput) {
    const response = await apiClient.post<unknown, VerifyLotAttributesInput>(
      `/product-listings/${encodeURIComponent(id)}/lot-attributes/verify`,
      payload,
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async remove(id: string) {
    const response = await apiClient.delete<unknown>(
      `/product-listings/${encodeURIComponent(id)}`,
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async approveStage1(id: string) {
    const response = await apiClient.post<unknown>(
      `/product-listings/stage1/${encodeURIComponent(id)}/approve`,
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async rejectStage1(id: string, rejectionReason: string) {
    const response = await apiClient.post<unknown, { rejectionReason: string }>(
      `/product-listings/stage1/${encodeURIComponent(id)}/reject`,
      { rejectionReason },
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async approveStage2(
    id: string,
    payload?: { productId?: string; quantity?: number },
  ) {
    const response = await apiClient.post<
      unknown,
      { productId?: string; quantity?: number } | undefined
    >(
      `/product-listings/stage2-admin/${encodeURIComponent(id)}/approve`,
      payload,
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async rejectStage2(id: string, rejectionReason: string) {
    const response = await apiClient.post<unknown, { rejectionReason: string }>(
      `/product-listings/stage2-admin/${encodeURIComponent(id)}/reject`,
      { rejectionReason },
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
};
