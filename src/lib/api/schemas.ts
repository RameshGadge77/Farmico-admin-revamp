import { z } from "zod";

export const ADMIN_LIST_PARAMS = { page: 1, limit: 1000 } as const;

export const idSchema = z.union([z.string(), z.number()]).transform(String);

export const mongoIdSchema = z
  .object({
    id: idSchema.optional(),
    _id: idSchema.optional(),
  })
  .passthrough()
  .transform((value) => ({
    ...value,
    id: value.id ?? value._id,
  }))
  .refine((value) => Boolean(value.id), "Record did not include an id.");

export const apiListSchema = <T extends z.ZodType>(itemSchema: T) =>
  z.union([
    z.array(itemSchema),
    z.object({
      data: z.array(itemSchema),
      total: z.number().optional(),
      page: z.number().optional(),
      limit: z.number().optional(),
      totalPages: z.number().optional(),
    }),
    z.object({
      items: z.array(itemSchema),
      total: z.number().optional(),
      page: z.number().optional(),
      limit: z.number().optional(),
    }),
    z.object({
      requests: z.array(itemSchema),
      pagination: z.unknown().optional(),
      message: z.string().optional(),
    }),
    z.object({
      funds: z.array(itemSchema),
      message: z.string().optional(),
    }),
    z.object({
      listings: z.array(itemSchema),
      message: z.string().optional(),
    }),
  ]);

export const mutationResponseSchema = z
  .object({
    id: idSchema.optional(),
    message: z.string().optional(),
    success: z.boolean().optional(),
  })
  .passthrough();

export type MutationResponse = z.infer<typeof mutationResponseSchema>;

export function parseApiList<T>(schema: z.ZodType<T>, value: unknown): T[] {
  const parsed = apiListSchema(schema).parse(value);

  if (Array.isArray(parsed)) {
    return parsed;
  }

  if ("items" in parsed) {
    return parsed.items;
  }

  if ("requests" in parsed) {
    return parsed.requests;
  }

  if ("funds" in parsed) {
    return parsed.funds;
  }

  if ("listings" in parsed) {
    return parsed.listings;
  }

  return parsed.data;
}
