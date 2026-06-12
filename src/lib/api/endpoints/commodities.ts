import { z } from "zod";

import { createResourceEndpoint } from "./resource";

export const commoditySchema = z
  .preprocess((value) => {
    if (value && typeof value === "object") {
      const record = value as { id?: unknown; _id?: unknown };
      return { ...record, id: record.id ?? record._id };
    }
    return value;
  }, z.object({
    id: z.union([z.string(), z.number()]).transform(String),
    _id: z.union([z.string(), z.number()]).transform(String).optional(),
    name: z.string().catch("Unnamed commodity"),
    description: z.string().optional().catch(undefined),
    isActive: z.boolean().catch(true),
  }).passthrough());

export const commodityInputSchema = z.object({
  name: z.string().min(2, "Commodity name is required."),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

export type Commodity = z.infer<typeof commoditySchema>;
export type CommodityInput = z.infer<typeof commodityInputSchema>;

export const commoditiesEndpoint = createResourceEndpoint<Commodity, CommodityInput>(
  "/commodities",
  commoditySchema,
  { updateMethod: "put", listParams: { page: 1, limit: 1000 } },
);
