import { z } from "zod";

import { apiClient } from "@/lib/api/client";
import { ADMIN_LIST_PARAMS, parseApiList } from "@/lib/api/schemas";

export const orderSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform(String),
    product: z.string().catch(""),
    side: z.enum(["buy", "sell"]).catch("buy"),
    price: z.number().catch(0),
    quantity: z.number().catch(0),
    status: z.string().catch("open"),
  })
  .passthrough();

export type OrderRecord = z.infer<typeof orderSchema>;

export async function listOrders() {
  const response = await apiClient.get<unknown>("/orders", {
    params: ADMIN_LIST_PARAMS,
  });
  return parseApiList(orderSchema, response);
}
