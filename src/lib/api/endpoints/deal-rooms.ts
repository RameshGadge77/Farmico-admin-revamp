import { z } from "zod";

import { apiClient } from "@/lib/api/client";

const idSchema = z.union([z.string(), z.number()]).transform(String);

const userSummarySchema = z
  .object({
    _id: idSchema.optional(),
    id: idSchema.optional(),
    name: z.string().optional(),
    fullName: z.string().optional(),
    email: z.string().optional(),
    phone: z.string().optional(),
    companyName: z.string().optional(),
  })
  .passthrough();

const userReferenceSchema = z.union([z.string(), userSummarySchema]).nullable().optional();

const referenceSchema = z
  .union([
    z.string(),
    z
      .object({
        _id: idSchema.optional(),
        id: idSchema.optional(),
        name: z.string().optional(),
        value: z.string().optional(),
        symbol: z.string().optional(),
        skuId: z.string().optional(),
        status: z.string().optional(),
        category: z.unknown().optional(),
        qualityType: z.unknown().optional(),
        packagingUnit: z.unknown().optional(),
        lowestTradeableUnit: z.unknown().optional(),
      })
      .passthrough(),
  ])
  .nullable()
  .optional();

const commissionSchema = z
  .object({
    amount: z.number().optional(),
    ratePercent: z.number().optional(),
    currency: z.string().optional(),
    paymentStatus: z.string().optional(),
    trigger: z.string().optional(),
  })
  .passthrough()
  .nullable()
  .optional();

const checklistItemSchema = z
  .object({
    key: z.string().optional(),
    label: z.string().optional(),
    status: z.string().optional(),
    assigneeLabel: z.string().optional(),
  })
  .passthrough();

const participantSchema = z
  .object({
    userId: z.union([z.string(), userSummarySchema]).optional(),
    role: z.string().optional(),
    status: z.string().optional(),
  })
  .passthrough();

const completionSchema = z
  .object({
    completed: z.number().optional(),
    total: z.number().optional(),
    percent: z.number().optional(),
    status: z.string().optional(),
  })
  .passthrough()
  .optional();

export const dealRoomSchema = z
  .preprocess((value) => {
    if (value && typeof value === "object") {
      const record = value as { id?: unknown; _id?: unknown };
      return { ...record, id: record.id ?? record._id };
    }
    return value;
  }, z.object({
    id: idSchema,
    _id: idSchema.optional(),
    dealCode: z.string().optional(),
    title: z.string().optional(),
    symbol: z.string().optional(),
    skuId: z.string().optional(),
    status: z.string().catch("open"),
    assignmentMode: z.string().optional(),
    brokerCoordinationStatus: z.string().optional(),
    quantity: z.number().optional(),
    price: z.number().optional(),
    buyerId: userReferenceSchema,
    sellerId: userReferenceSchema,
    buyerBrokerId: userReferenceSchema,
    sellerBrokerId: userReferenceSchema,
    commonBrokerId: userReferenceSchema,
    invitedBuyerBrokerId: userReferenceSchema,
    invitedSellerBrokerId: userReferenceSchema,
    invitedCommonBrokerId: userReferenceSchema,
    productId: referenceSchema,
    buyOrderId: referenceSchema,
    sellOrderId: referenceSchema,
    tradeId: referenceSchema,
    participants: z.array(participantSchema).optional().catch([]),
    buyerBrokerCommission: commissionSchema,
    sellerBrokerCommission: commissionSchema,
    coordinationChecklist: z.array(checklistItemSchema).optional().catch([]),
    buyerSideCompletion: completionSchema,
    sellerSideCompletion: completionSchema,
    messages: z.array(z.unknown()).optional().catch([]),
    documents: z.array(z.unknown()).optional().catch([]),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
    closedAt: z.string().optional(),
  }).passthrough());

const dealRoomsResponseSchema = z.object({
  data: z.array(dealRoomSchema),
  pagination: z
    .object({
      page: z.number().catch(1),
      limit: z.number().catch(20),
      total: z.number().catch(0),
      totalPages: z.number().catch(1),
    })
    .catch({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 1,
    }),
});

export type DealRoom = z.infer<typeof dealRoomSchema>;

export const dealRoomsEndpoint = {
  async list({
    page = 1,
    limit = 20,
    search = "",
    status = "",
  }: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  }) {
    const response = await apiClient.get<unknown>("/deal-rooms-admin", {
      params: {
        page,
        limit,
        search: search.trim() || undefined,
        status: status || undefined,
      },
    });
    return dealRoomsResponseSchema.parse(response);
  },
};
