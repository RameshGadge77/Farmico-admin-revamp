import { z } from "zod";

import { apiClient } from "@/lib/api/client";

const supportTicketStatusSchema = z.enum(["open", "pending", "closed"]);

const userSummarySchema = z
  .object({
    _id: z.string().optional(),
    name: z.string().optional(),
    email: z.string().optional(),
    phone: z.string().optional(),
  })
  .passthrough();

const supportTicketSchema = z
  .object({
    _id: z.union([z.string(), z.number()]).transform(String),
    ticketNumber: z.string().optional(),
    query: z.string().catch(""),
    imageUrls: z.array(z.string()).catch([]),
    status: supportTicketStatusSchema.catch("open"),
    rawStatus: z.string().optional(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
    user: z.union([z.string(), userSummarySchema]).optional(),
  })
  .passthrough();

const supportTicketsResponseSchema = z.object({
  data: z.array(supportTicketSchema),
  total: z.number().catch(0),
  page: z.number().catch(1),
  totalPages: z.number().catch(1),
});

export type SupportTicketStatus = z.infer<typeof supportTicketStatusSchema>;

export type SupportTicket = z.infer<typeof supportTicketSchema> & {
  id: string;
};

function normalizeTicket(
  record: z.infer<typeof supportTicketSchema>,
): SupportTicket {
  return {
    ...record,
    id: record._id,
  };
}

export const supportTicketsEndpoint = {
  async list(params: {
    page?: number;
    limit?: number;
    status?: SupportTicketStatus | "";
    search?: string;
  }) {
    const response = await apiClient.get<unknown>("/support/admin/tickets", {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        status: params.status || undefined,
        search: params.search?.trim() || undefined,
      },
    });

    const parsed = supportTicketsResponseSchema.parse(response);
    return {
      tickets: parsed.data.map(normalizeTicket),
      pagination: {
        page: parsed.page,
        limit: params.limit ?? 20,
        total: parsed.total,
        totalPages: parsed.totalPages,
      },
    };
  },

  async updateStatus(ticketId: string, status: SupportTicketStatus) {
    const response = await apiClient.patch<{
      success?: boolean;
      data?: unknown;
      message?: string;
    }>(`/support/admin/tickets/${ticketId}`, { status });

    const data = supportTicketSchema.safeParse(response?.data);
    return {
      success: response?.success ?? true,
      ticket: data.success ? normalizeTicket(data.data) : undefined,
      message: response?.message,
    };
  },
};
