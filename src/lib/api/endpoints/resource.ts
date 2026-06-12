import { z } from "zod";

import { apiClient } from "@/lib/api/client";
import { mutationResponseSchema, parseApiList } from "@/lib/api/schemas";

export type ResourceEndpoint<TRecord, TCreate, TUpdate = Partial<TCreate>> = {
  list(): Promise<TRecord[]>;
  create(payload: TCreate): Promise<unknown>;
  update(id: string, payload: TUpdate): Promise<unknown>;
  remove(id: string): Promise<unknown>;
};

type ResourceEndpointOptions = {
  updateMethod?: "patch" | "put";
  listParams?: Record<string, string | number | boolean>;
};

export function createResourceEndpoint<TRecord, TCreate, TUpdate = Partial<TCreate>>(
  path: string,
  recordSchema: z.ZodType<TRecord>,
  options: ResourceEndpointOptions = {},
): ResourceEndpoint<TRecord, TCreate, TUpdate> {
  const updateMethod = options.updateMethod ?? "patch";

  return {
    async list() {
      const response = await apiClient.get<unknown>(path, {
        params: options.listParams,
      });
      return parseApiList(recordSchema, response);
    },
    async create(payload) {
      const response = await apiClient.post<unknown, TCreate>(path, payload);
      return mutationResponseSchema.passthrough().parse(response);
    },
    async update(id, payload) {
      const url = `${path}/${encodeURIComponent(id)}`;
      const response =
        updateMethod === "put"
          ? await apiClient.put<unknown, TUpdate>(url, payload)
          : await apiClient.patch<unknown, TUpdate>(url, payload);
      return mutationResponseSchema.passthrough().parse(response);
    },
    async remove(id) {
      const response = await apiClient.delete<unknown>(
        `${path}/${encodeURIComponent(id)}`,
      );
      return mutationResponseSchema.passthrough().parse(response);
    },
  };
}
