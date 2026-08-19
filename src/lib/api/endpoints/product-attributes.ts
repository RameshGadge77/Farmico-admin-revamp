import { z } from "zod";

import { apiClient } from "@/lib/api/client";
import { mutationResponseSchema, parseApiList } from "@/lib/api/schemas";

export const productAttributeSchema = z
  .preprocess((value) => {
    if (value && typeof value === "object") {
      const record = value as { id?: unknown; _id?: unknown };
      return { ...record, id: record.id ?? record._id };
    }
    return value;
  }, z.object({
    id: z.union([z.string(), z.number()]).transform(String),
    _id: z.union([z.string(), z.number()]).transform(String).optional(),
    name: z.string().catch("Unnamed attribute"),
    value: z.string().catch(""),
    type: z.enum(["packaging", "quality", "category"]).catch("packaging"),
    isActive: z.boolean().catch(true),
    defaultQuantity: z.number().nullable().optional().catch(undefined),
    image: z.string().nullable().optional().catch(undefined),
  }).passthrough());

export const productAttributeInputSchema = z.object({
  name: z.string().min(2, "Attribute name is required."),
  value: z.string().optional(),
  type: z.enum(["packaging", "quality", "category"]),
  isActive: z.boolean().default(true),
  defaultQuantity: z.coerce.number().min(0).optional().or(z.literal("")),
  image: z
    .union([
      z.string(),
      z.custom<File>((value) => typeof File !== "undefined" && value instanceof File),
    ])
    .optional()
    .or(z.literal("")),
});

export type ProductAttribute = z.infer<typeof productAttributeSchema>;
export type ProductAttributeInput = z.infer<typeof productAttributeInputSchema>;

function toAttributeDto(payload: Partial<ProductAttributeInput>) {
  const { defaultQuantity, name, value, type, image, ...rest } = payload;
  const shouldSendQuantity = type === "packaging";
  const generatedFromName = generateAttributeValue(
    shouldSendQuantity && defaultQuantity !== "" && defaultQuantity !== undefined
      ? `${name ?? ""}_${defaultQuantity}`
      : name,
  );
  const generatedValue =
    name !== undefined ? generatedFromName : value?.trim() || generatedFromName;
  const imageUrl =
    type === "category" && typeof image === "string" && image.trim()
      ? image.trim()
      : undefined;

  return {
    ...rest,
    ...(name === undefined ? {} : { name }),
    ...(generatedValue === undefined ? {} : { value: generatedValue }),
    ...(type === undefined ? {} : { type }),
    ...(type !== undefined && !shouldSendQuantity
      ? { defaultQuantity: null }
      : defaultQuantity === "" || defaultQuantity === undefined
      ? {}
      : { defaultQuantity }),
    ...(imageUrl === undefined ? {} : { image: imageUrl }),
  };
}

function toAttributeRequest(payload: Partial<ProductAttributeInput>) {
  const dto = toAttributeDto(payload);
  const imageFile = payload.image instanceof File ? payload.image : null;
  if (!imageFile) {
    return dto;
  }

  const formData = new FormData();
  for (const [key, value] of Object.entries(dto)) {
    if (value === undefined || value === null || key === "image") continue;
    formData.append(key, String(value));
  }
  formData.append("image", imageFile);
  return formData;
}

function generateAttributeValue(name?: string) {
  const value = name
    ?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return value || undefined;
}

export const productAttributesEndpoint = {
  async list() {
    const response = await apiClient.get<unknown>("/product-attributes");
    return parseApiList(productAttributeSchema, response);
  },
  async create(payload: ProductAttributeInput) {
    const body = toAttributeRequest(payload);
    const response = await apiClient.post<unknown, typeof body>(
      "/product-attributes",
      body,
      { timeout: 60_000 },
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async update(id: string, payload: Partial<ProductAttributeInput>) {
    const body = toAttributeRequest(payload);
    const response = await apiClient.put<unknown, typeof body>(
      `/product-attributes/${encodeURIComponent(id)}`,
      body,
      { timeout: 60_000 },
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async remove(id: string) {
    const response = await apiClient.delete<unknown>(
      `/product-attributes/${encodeURIComponent(id)}`,
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
};
